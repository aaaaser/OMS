import http from "node:http";
import net from "node:net";
import { isAllowedLocalOrigin } from "../realtimeServer.ts";

export interface VirtualHostStartOptions {
  hostname: string;
  listenPort: number;
  targetPort: number;
  extraAllowedOrigins?: string[];
  onLog?: (level: "INFO" | "WARN" | "ERROR", msg: string) => void;
}

export interface VirtualHostHandle {
  url: string;
  hostname: string;
  port: number;
  boundHosts: string[];
  close: () => Promise<void>;
}

function extractHostWithoutPort(rawHostHeader: string | undefined): string {
  if (!rawHostHeader) return "";
  const trimmed = rawHostHeader.trim().toLowerCase();
  if (trimmed.startsWith("[")) {
    const end = trimmed.indexOf("]");
    return end !== -1 ? trimmed.slice(0, end + 1) : trimmed;
  }
  const colonIdx = trimmed.indexOf(":");
  return colonIdx !== -1 ? trimmed.slice(0, colonIdx) : trimmed;
}

function isAllowedVhostHostHeader(
  rawHostHeader: string | undefined,
  expectedHostname: string
): boolean {
  const hostOnly = extractHostWithoutPort(rawHostHeader);
  return hostOnly === expectedHostname.toLowerCase();
}

function createVhostProxyServer(options: VirtualHostStartOptions): {
  server: http.Server;
  destroySockets: () => void;
} {
  const activeSockets = new Set<net.Socket>();
  const extraOrigins = options.extraAllowedOrigins ?? [];

  const server = http.createServer((clientReq, clientRes) => {
    if (!isAllowedVhostHostHeader(clientReq.headers.host, options.hostname)) {
      clientRes.statusCode = 421;
      clientRes.setHeader("Content-Type", "text/plain; charset=utf-8");
      clientRes.end(
        `Misdirected Request. Oh My Stream virtual host expects Host: ${options.hostname}`
      );
      return;
    }

    const forwardHeaders: http.IncomingHttpHeaders = {
      ...clientReq.headers,
      "x-forwarded-host": clientReq.headers.host || options.hostname,
      "x-forwarded-proto": "http",
    };

    const proxyReq = http.request(
      {
        hostname: "127.0.0.1",
        port: options.targetPort,
        path: clientReq.url || "/",
        method: clientReq.method || "GET",
        headers: forwardHeaders,
      },
      (proxyRes) => {
        clientRes.writeHead(proxyRes.statusCode || 502, proxyRes.headers);
        proxyRes.pipe(clientRes);
      }
    );

    proxyReq.on("error", () => {
      if (!clientRes.headersSent) {
        clientRes.statusCode = 502;
        clientRes.setHeader("Content-Type", "text/plain; charset=utf-8");
        clientRes.end("Oh My Stream local backend is unavailable.");
      } else {
        clientRes.destroy();
      }
    });

    clientReq.pipe(proxyReq);
  });

  server.on("connection", (socket) => {
    activeSockets.add(socket);
    socket.on("close", () => {
      activeSockets.delete(socket);
    });
  });

  server.on("upgrade", (req, socket, head) => {
    if (!isAllowedVhostHostHeader(req.headers.host, options.hostname)) {
      socket.write("HTTP/1.1 421 Misdirected Request\r\n\r\n");
      socket.destroy();
      return;
    }

    if (!isAllowedLocalOrigin(req.headers.origin, extraOrigins)) {
      socket.write("HTTP/1.1 403 Forbidden\r\n\r\n");
      socket.destroy();
      return;
    }

    const upstreamSocket = net.connect(options.targetPort, "127.0.0.1", () => {
      const headerLines: string[] = [
        `${req.method || "GET"} ${req.url || "/ws"} HTTP/${req.httpVersion || "1.1"}`,
      ];
      for (let i = 0; i < req.rawHeaders.length; i += 2) {
        const key = req.rawHeaders[i];
        const val = req.rawHeaders[i + 1];
        if (key && val !== undefined) {
          headerLines.push(`${key}: ${val}`);
        }
      }
      headerLines.push("X-Forwarded-Proto: http", "", "");
      upstreamSocket.write(headerLines.join("\r\n"));
      if (head && head.length > 0) {
        upstreamSocket.write(head);
      }

      upstreamSocket.pipe(socket);
      socket.pipe(upstreamSocket);
    });

    const closeBoth = () => {
      if (!socket.destroyed) socket.destroy();
      if (!upstreamSocket.destroyed) upstreamSocket.destroy();
    };

    upstreamSocket.on("error", closeBoth);
    socket.on("error", closeBoth);
  });

  return {
    server,
    destroySockets: () => {
      for (const s of activeSockets) {
        s.destroy();
      }
      activeSockets.clear();
    },
  };
}

function listenSingleLoopback(
  server: http.Server,
  bindHost: string,
  port: number
): Promise<void> {
  return new Promise((resolve, reject) => {
    const onError = (err: NodeJS.ErrnoException) => {
      server.off("listening", onListening);
      reject(err);
    };
    const onListening = () => {
      server.off("error", onError);
      resolve();
    };
    server.once("error", onError);
    server.once("listening", onListening);
    server.listen(port, bindHost);
  });
}

/**
 * Starts loopback-only local virtual host listener (e.g. http://oms.localhost/ on 127.0.0.1:80
 * and optional ::1:80 for Chromium/Edge native .localhost IPv6 resolution).
 */
export async function startVirtualHostProxy(
  options: VirtualHostStartOptions
): Promise<VirtualHostHandle> {
  const ipv4Proxy = createVhostProxyServer(options);
  const boundHosts: string[] = [];
  const servers: Array<{
    server: http.Server;
    destroySockets: () => void;
  }> = [];

  try {
    await listenSingleLoopback(ipv4Proxy.server, "127.0.0.1", options.listenPort);
    boundHosts.push("127.0.0.1");
    servers.push(ipv4Proxy);
  } catch (err) {
    ipv4Proxy.destroySockets();
    const errno = err as NodeJS.ErrnoException;
    const reason =
      errno.code === "EADDRINUSE"
        ? `Port ${options.listenPort} on 127.0.0.1 is already in use by another application (such as IIS, XAMPP, Nginx, or another OMS instance).`
        : errno.code === "EACCES"
          ? `Permission denied binding port ${options.listenPort} on 127.0.0.1.`
          : errno.message;
    throw new Error(reason);
  }

  // Also attempt IPv6 loopback ::1 so browsers preferring IPv6 for *.localhost connect immediately
  const ipv6Proxy = createVhostProxyServer(options);
  try {
    await listenSingleLoopback(ipv6Proxy.server, "::1", options.listenPort);
    boundHosts.push("::1");
    servers.push(ipv6Proxy);
  } catch {
    ipv6Proxy.destroySockets();
    options.onLog?.(
      "WARN",
      `[VirtualHost] Optional IPv6 loopback ::1:${options.listenPort} skipped; IPv4 127.0.0.1:${options.listenPort} active.`
    );
  }

  const formattedUrl =
    options.listenPort === 80
      ? `http://${options.hostname}/`
      : `http://${options.hostname}:${options.listenPort}/`;

  return {
    url: formattedUrl,
    hostname: options.hostname,
    port: options.listenPort,
    boundHosts,
    close: async () => {
      for (const entry of servers) {
        entry.destroySockets();
        await new Promise<void>((resolve) => {
          entry.server.close(() => resolve());
        });
      }
    },
  };
}
