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

const TARGET_HOSTNAME = "oms.local";

function readConfiguredDefaults() {
  try {
    if (fs.existsSync(configPath)) {
      const parsed = JSON.parse(fs.readFileSync(configPath, "utf8"));
      return {
        port:
          typeof parsed.port === "number" &&
          parsed.port >= 1024 &&
          parsed.port <= 65535
            ? parsed.port
            : 3000,
        autoOpenBrowser:
          typeof parsed.autoOpenBrowser === "boolean"
            ? parsed.autoOpenBrowser
            : true,
      };
    }
  } catch {
    // Use defaults
  }
  return { port: 3000, autoOpenBrowser: true };
}

function isLoopbackAddress(address) {
  return (
    address === "127.0.0.1" ||
    address === "::1" ||
    address === "::ffff:127.0.0.1"
  );
}

async function checkHostnameResolvesLoopback(hostname) {
  try {
    const records = await dns.lookup(hostname, { all: true });
    return records.some((r) => isLoopbackAddress(r.address));
  } catch {
    return false;
  }
}

function checkHealth(connectHost, port, hostHeader) {
  return new Promise((resolve) => {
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
            resolve(parsed?.status === "ok");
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
  if (
    !/^http:\/\/(oms\.local|oms\.localhost|localhost|127\.0\.0\.1)(:\d{1,5})?\/?$/i.test(
      url
    )
  ) {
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

function printFriendlyStartupFailure(targetUrl) {
  console.error("");
  console.error("Oh My Stream gagal dijalankan.");
  console.error("");
  console.error("OMS tidak dapat menjalankan server pada:");
  console.error("");
  console.error(targetUrl);
  console.error("");
  console.error(
    `Silakan periksa ${path.relative(appRoot, logPath)} untuk detail.`
  );
  console.error("");
}

async function main() {
  if (!fs.existsSync(serverEntry) || !fs.existsSync(distIndex)) {
    console.error("[OMS Error] Build produksi belum ditemukan.");
    console.error("Silakan jalankan terlebih dahulu: npm run build:prod");
    process.exit(1);
  }

  const cfg = readConfiguredDefaults();
  const initialExpectedUrl = `http://${TARGET_HOSTNAME}:${cfg.port}/`;

  console.log("[Starting Oh My Stream...]");
  console.log("");
  console.log(`[Starting Local Server on port ${cfg.port}...]`);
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

  let hintedPort = null;
  let serverExited = false;
  let childExitCode = null;
  let isReady = false;

  child.stdout.setEncoding("utf8");
  child.stdout.on("data", (chunk) => {
    const text = String(chunk);
    for (const line of text.split(/\r?\n/)) {
      if (!line.trim()) continue;
      const readyMatch = line.match(/OMS_SERVER_READY\s+url=\S+\s+port=(\d+)/);
      if (readyMatch) {
        hintedPort = Number(readyMatch[1]);
        continue;
      }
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
      printFriendlyStartupFailure(initialExpectedUrl);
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

  console.log(`[Checking ${TARGET_HOSTNAME}:${cfg.port}...]`);
  console.log("");

  const omsLocalResolved = await checkHostnameResolvesLoopback(TARGET_HOSTNAME);
  const connectHost = omsLocalResolved ? TARGET_HOSTNAME : "127.0.0.1";

  const startedAt = Date.now();
  const timeoutMs = 20000;
  let activePort = null;

  while (Date.now() - startedAt < timeoutMs) {
    if (serverExited) break;

    let candidatePort = hintedPort;
    try {
      if (fs.existsSync(runtimePath)) {
        const runtimeInfo = JSON.parse(fs.readFileSync(runtimePath, "utf8"));
        if (
          runtimeInfo?.pid === child.pid &&
          typeof runtimeInfo.port === "number"
        ) {
          candidatePort = runtimeInfo.port;
        }
      }
    } catch {
      // Ignore partial read race
    }

    if (candidatePort !== null) {
      const ok = await checkHealth(
        connectHost,
        candidatePort,
        `${TARGET_HOSTNAME}:${candidatePort}`
      );
      if (ok) {
        activePort = candidatePort;
        break;
      }
    }

    await new Promise((r) => setTimeout(r, 200));
  }

  if (!activePort) {
    try {
      fs.mkdirSync(path.dirname(logPath), { recursive: true });
      fs.appendFileSync(
        logPath,
        `[${new Date().toISOString()}] [ERROR] OMS server did not respond to /health within 20s.\n`,
        "utf8"
      );
    } catch {
      // Ignore log error
    }
    printFriendlyStartupFailure(initialExpectedUrl);
    child.kill("SIGTERM");
    process.exit(1);
  }

  isReady = true;

  const omsLocalDashboardUrl = `http://${TARGET_HOSTNAME}:${activePort}/`;
  const omsLocalOverlayUrl = `http://${TARGET_HOSTNAME}:${activePort}/overlay`;
  const browserOpenUrl = omsLocalResolved
    ? omsLocalDashboardUrl
    : `http://localhost:${activePort}/`;

  console.log("[OMS Ready]");
  console.log("");
  console.log("Dashboard:");
  console.log(omsLocalDashboardUrl);
  console.log("");
  console.log("Overlay:");
  console.log(omsLocalOverlayUrl);
  console.log("");

  if (!omsLocalResolved) {
    console.warn(
      `[Catatan] Hostname "${TARGET_HOSTNAME}" belum terpetakan ke 127.0.0.1 di sistem ini.`
    );
    console.warn(
      `Jalankan "npm run setup:host" sebagai Administrator sekali agar ${omsLocalDashboardUrl} bisa dibuka langsung di browser & TikTok LIVE Studio.`
    );
    console.log("");
  }

  if (cfg.autoOpenBrowser) {
    console.log(`Opening: ${browserOpenUrl}`);
    openDefaultBrowser(browserOpenUrl);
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
  printFriendlyStartupFailure("http://oms.local:3000/");
  process.exit(1);
});
