import { spawn } from "node:child_process";
import dns from "node:dns/promises";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const appRoot = path.resolve(__dirname, "..");

const serverEntry = path.join(appRoot, "dist-server", "server.mjs");
const distIndex = path.join(appRoot, "dist", "index.html");
const configPath = path.join(appRoot, "config", "oms.config.json");
const runtimePath = path.join(appRoot, "logs", "oms.runtime.json");
const logPath = path.join(appRoot, "logs", "oms.log");

function readConfiguredDefaults() {
  try {
    if (fs.existsSync(configPath)) {
      const parsed = JSON.parse(fs.readFileSync(configPath, "utf8"));
      const vhost =
        parsed.virtualHost && typeof parsed.virtualHost === "object"
          ? parsed.virtualHost
          : {};
      const envVhostPort = Number(process.env.OMS_VHOST_PORT);
      const vhostPort =
        Number.isInteger(envVhostPort) &&
        envVhostPort >= 1 &&
        envVhostPort <= 65535
          ? envVhostPort
          : typeof vhost.port === "number" &&
              vhost.port >= 1 &&
              vhost.port <= 65535
            ? vhost.port
            : 80;

      const hostname =
        typeof vhost.hostname === "string" &&
        /^[a-z0-9-]+\.localhost$/i.test(vhost.hostname.trim())
          ? vhost.hostname.trim().toLowerCase()
          : "oms.localhost";

      return {
        port:
          typeof parsed.port === "number" &&
          parsed.port >= 1024 &&
          parsed.port <= 65535
            ? parsed.port
            : 8765,
        autoOpenBrowser:
          typeof parsed.autoOpenBrowser === "boolean"
            ? parsed.autoOpenBrowser
            : true,
        virtualHost: {
          enabled:
            typeof vhost.enabled === "boolean" ? vhost.enabled : true,
          hostname,
          port: vhostPort,
        },
      };
    }
  } catch {
    // Use defaults
  }
  return {
    port: 8765,
    autoOpenBrowser: true,
    virtualHost: {
      enabled: true,
      hostname: "oms.localhost",
      port: 80,
    },
  };
}

function isLoopbackAddress(address) {
  return (
    address === "127.0.0.1" ||
    address === "::1" ||
    address === "::ffff:127.0.0.1"
  );
}

async function verifyVirtualHostDns(hostname) {
  try {
    const records = await dns.lookup(hostname, { all: true });
    if (records.some((r) => isLoopbackAddress(r.address))) {
      return true;
    }
  } catch {
    // Some isolated Linux environments don't resolve *.localhost via getaddrinfo without systemd-resolved
  }
  return false;
}

function checkVirtualHostHealth(hostname, port, connectHost) {
  return new Promise((resolve) => {
    const hostHeader = port === 80 ? hostname : `${hostname}:${port}`;
    const req = http.get(
      {
        hostname: connectHost,
        port,
        path: "/health",
        timeout: 1200,
        agent: false,
        headers: {
          Host: hostHeader,
        },
      },
      (res) => {
        if (res.statusCode !== 200) {
          res.resume();
          resolve(false);
          return;
        }
        let body = "";
        res.setEncoding("utf8");
        res.on("data", (chunk) => {
          body += chunk;
        });
        res.on("end", () => {
          try {
            const parsed = JSON.parse(body);
            resolve(
              parsed?.status === "ok" && parsed?.virtualHost?.active === true
            );
          } catch {
            resolve(false);
          }
        });
      }
    );
    req.on("error", () => resolve(false));
    req.on("timeout", () => {
      req.destroy();
      resolve(false);
    });
  });
}

function openDefaultBrowser(url) {
  if (!/^http:\/\/[a-z0-9-]+\.localhost(:\d{1,5})?\/?$/i.test(url)) {
    return;
  }
  if (process.env.OMS_SKIP_BROWSER_EXEC === "1") {
    return;
  }

  try {
    if (process.platform === "win32") {
      const proc = spawn("cmd.exe", ["/c", "start", "", url], {
        detached: true,
        stdio: "ignore",
        windowsHide: true,
      });
      proc.unref();
      return;
    }

    if (process.platform === "darwin") {
      const proc = spawn("open", [url], { detached: true, stdio: "ignore" });
      proc.unref();
      return;
    }

    const proc = spawn("xdg-open", [url], {
      detached: true,
      stdio: "ignore",
    });
    proc.on("error", () => {});
    proc.unref();
  } catch {
    // Ignore browser launcher errors so OMS stays running cleanly
  }
}

function printFriendlyVirtualHostFailure(vhostUrl) {
  console.error("");
  console.error("Oh My Stream gagal dijalankan.");
  console.error("");
  console.error("OMS tidak dapat membuka local virtual host:");
  console.error("");
  console.error(vhostUrl);
  console.error("");
  console.error(`Silakan periksa ${path.relative(appRoot, logPath)} untuk detail.`);
  console.error("");
}

async function main() {
  if (!fs.existsSync(serverEntry) || !fs.existsSync(distIndex)) {
    console.error("[OMS Error] Build produksi belum ditemukan.");
    console.error("Silakan jalankan terlebih dahulu: npm run build:prod");
    process.exit(1);
  }

  const cfg = readConfiguredDefaults();
  const vhostHostname = cfg.virtualHost.hostname;
  const vhostPort = cfg.virtualHost.port;
  const vhostUrl =
    vhostPort === 80
      ? `http://${vhostHostname}/`
      : `http://${vhostHostname}:${vhostPort}/`;

  console.log("[Starting Oh My Stream...]");
  console.log("");
  console.log("[Starting Local Server...]");
  console.log("");

  try {
    if (fs.existsSync(runtimePath)) {
      fs.unlinkSync(runtimePath);
    }
  } catch {
    // Ignore stale cleanup issues
  }

  const child = spawn(process.execPath, [serverEntry], {
    cwd: appRoot,
    env: {
      ...process.env,
      NODE_ENV: "production",
    },
    stdio: ["ignore", "pipe", "pipe"],
  });

  let serverExited = false;
  let childExitCode = null;
  let isReady = false;

  child.stdout.setEncoding("utf8");
  child.stdout.on("data", (chunk) => {
    const text = String(chunk);
    for (const line of text.split(/\r?\n/)) {
      if (!line.trim()) continue;
      if (line.includes("OMS_SERVER_READY")) continue;
      if (line.includes("App server listening")) continue;
      console.log(line);
    }
  });

  child.stderr.setEncoding("utf8");
  child.stderr.on("data", (chunk) => {
    const text = String(chunk);
    try {
      fs.mkdirSync(path.dirname(logPath), { recursive: true });
      fs.appendFileSync(
        logPath,
        `[${new Date().toISOString()}] [LAUNCHER] ${text}`,
        "utf8"
      );
    } catch {
      // Ignore write error
    }
  });

  child.on("exit", (code) => {
    serverExited = true;
    childExitCode = code;
    if (!isReady) {
      printFriendlyVirtualHostFailure(vhostUrl);
      process.exit(code ?? 1);
    }
    process.exit(code ?? 0);
  });

  let shuttingDown = false;
  const forwardShutdown = () => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log("\n[OMS] Menghentikan Oh My Stream dengan aman...");
    if (!serverExited) {
      child.kill("SIGTERM");
      setTimeout(() => {
        if (!serverExited) {
          child.kill("SIGKILL");
        }
        process.exit(0);
      }, 3000).unref();
    } else {
      process.exit(childExitCode ?? 0);
    }
  };

  process.on("SIGINT", forwardShutdown);
  process.on("SIGTERM", forwardShutdown);
  process.on("SIGHUP", forwardShutdown);
  process.on("SIGBREAK", forwardShutdown);

  console.log("[Checking OMS...]");
  console.log("");

  const dnsReady = await verifyVirtualHostDns(vhostHostname);
  const probeConnectHost = dnsReady ? vhostHostname : "127.0.0.1";

  const startedAt = Date.now();
  const timeoutMs = 20000;
  let vhostVerified = false;

  while (Date.now() - startedAt < timeoutMs) {
    if (serverExited) break;

    let runtimeMatches = false;
    try {
      if (fs.existsSync(runtimePath)) {
        const runtimeInfo = JSON.parse(fs.readFileSync(runtimePath, "utf8"));
        if (runtimeInfo?.pid === child.pid && runtimeInfo?.virtualHost?.url) {
          runtimeMatches = true;
        }
      }
    } catch {
      // Ignore partial read race
    }

    if (runtimeMatches || Date.now() - startedAt > 500) {
      const ok = await checkVirtualHostHealth(
        vhostHostname,
        vhostPort,
        probeConnectHost
      );
      if (ok) {
        vhostVerified = true;
        break;
      }
    }

    await new Promise((r) => setTimeout(r, 250));
  }

  if (!vhostVerified) {
    try {
      fs.mkdirSync(path.dirname(logPath), { recursive: true });
      fs.appendFileSync(
        logPath,
        `[${new Date().toISOString()}] [ERROR] Virtual host ${vhostUrl} failed health check within 20s (dnsReady=${dnsReady}).\n`,
        "utf8"
      );
    } catch {
      // Ignore log error
    }
    printFriendlyVirtualHostFailure(vhostUrl);
    child.kill("SIGTERM");
    process.exit(1);
  }

  isReady = true;

  console.log("[OMS Ready]");
  console.log("");
  console.log("Opening:");
  console.log(vhostUrl);
  console.log("");

  if (cfg.autoOpenBrowser) {
    openDefaultBrowser(vhostUrl);
  }

  console.log(
    "Oh My Stream sedang berjalan. Tekan Ctrl+C atau tutup jendela ini untuk menghentikan server."
  );
}

main().catch((err) => {
  try {
    fs.mkdirSync(path.dirname(logPath), { recursive: true });
    fs.appendFileSync(
      logPath,
      `[${new Date().toISOString()}] [ERROR] Launcher error: ${err instanceof Error ? err.stack || err.message : String(err)}\n`,
      "utf8"
    );
  } catch {
    // Ignore log error
  }
  printFriendlyVirtualHostFailure("http://oms.localhost/");
  process.exit(1);
});
