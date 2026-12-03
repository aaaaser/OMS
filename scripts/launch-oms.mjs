import { spawn } from "node:child_process";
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
      };
    }
  } catch {
    // Use defaults
  }
  return { port: 8765, autoOpenBrowser: true };
}

function checkHealth(port) {
  return new Promise((resolve) => {
    const req = http.get(
      {
        hostname: "127.0.0.1",
        port,
        path: "/health",
        timeout: 1200,
        agent: false,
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
  if (!/^http:\/\/localhost:\d{4,5}\/?$/.test(url)) {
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
    // Ignore browser launcher errors so local server stays accessible manually
  }
}

async function main() {
  if (!fs.existsSync(serverEntry) || !fs.existsSync(distIndex)) {
    console.error("[OMS Error] Build produksi belum ditemukan.");
    console.error("Silakan jalankan terlebih dahulu: npm run build:prod");
    process.exit(1);
  }

  const cfg = readConfiguredDefaults();
  console.log("[OMS Server Starting...]");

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
  let browserOpened = false;

  child.stdout.setEncoding("utf8");
  child.stdout.on("data", (chunk) => {
    const text = String(chunk);
    for (const line of text.split(/\r?\n/)) {
      if (!line.trim()) continue;
      const readyMatch = line.match(/OMS_SERVER_READY\s+url=\S+\s+port=(\d+)/);
      if (readyMatch) {
        hintedPort = Number(readyMatch[1]);
      } else {
        console.log(line);
      }
    }
  });

  child.stderr.setEncoding("utf8");
  child.stderr.on("data", (chunk) => {
    process.stderr.write(chunk);
  });

  child.on("exit", (code) => {
    serverExited = true;
    childExitCode = code;
    if (!browserOpened) {
      console.error(
        `[OMS Error] Server gagal dijalankan atau berhenti mendadak (kode ${code ?? 1}).`
      );
      console.error(`Periksa file log untuk detail: ${logPath}`);
      process.exit(code ?? 1);
    }
    process.exit(code ?? 0);
  });

  let shuttingDown = false;
  const forwardShutdown = () => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log("\n[OMS] Menghentikan server Oh My Stream dengan aman...");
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

  console.log("[Checking Server...]");

  const startedAt = Date.now();
  const timeoutMs = 20000;
  let activePort = null;

  while (Date.now() - startedAt < timeoutMs) {
    if (serverExited) break;

    let candidatePort = hintedPort ?? cfg.port;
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
      // Ignore partial file read race
    }

    const healthy = await checkHealth(candidatePort);
    if (healthy) {
      activePort = candidatePort;
      break;
    }

    await new Promise((r) => setTimeout(r, 250));
  }

  if (!activePort) {
    console.error("[OMS Error] Server tidak merespons pada batas waktu 20 detik.");
    console.error(`Periksa file log untuk detail: ${logPath}`);
    child.kill("SIGTERM");
    process.exit(1);
  }

  const dashboardUrl = `http://localhost:${activePort}/`;
  console.log(`[Server Ready] ${dashboardUrl}`);

  if (cfg.autoOpenBrowser) {
    console.log("Opening Browser...");
    openDefaultBrowser(dashboardUrl);
  }
  browserOpened = true;

  console.log(
    "Oh My Stream sedang berjalan. Tekan Ctrl+C atau tutup jendela ini untuk menghentikan server."
  );
}

main().catch((err) => {
  console.error("[OMS Error] Terjadi kesalahan saat memulai OMS:", err);
  console.error(`Periksa file log untuk detail: ${logPath}`);
  process.exit(1);
});
