import fs from "node:fs";
import path from "node:path";

const MAX_LOG_BYTES = 2 * 1024 * 1024; // 2 MB cap before simple single-file rotation

function redactLogText(text: string): string {
  return text
    .replace(/Bearer\s+[A-Za-z0-9._~+/=-]+/gi, "Bearer [REDACTED]")
    .replace(
      /\b(sessionid|session_id|session|ttwid|msToken|api_key|apikey|apiKey|access_token|oauth_token|token|cookie|authorization|secret|password)\s*([=:])\s*([^\s&;,)'"]+)/gi,
      "$1$2[REDACTED]"
    );
}

export class OmsFileLogger {
  private logFilePath: string;
  private stream: fs.WriteStream | null = null;
  private initialized = false;

  constructor(appRoot: string) {
    this.logFilePath = path.join(appRoot, "logs", "oms.log");
  }

  init(): void {
    if (this.initialized) return;
    this.initialized = true;

    try {
      const dir = path.dirname(this.logFilePath);
      fs.mkdirSync(dir, { recursive: true });

      if (fs.existsSync(this.logFilePath)) {
        const stat = fs.statSync(this.logFilePath);
        if (stat.size > MAX_LOG_BYTES) {
          const rotated = `${this.logFilePath}.1`;
          if (fs.existsSync(rotated)) {
            fs.unlinkSync(rotated);
          }
          fs.renameSync(this.logFilePath, rotated);
        }
      }

      this.stream = fs.createWriteStream(this.logFilePath, { flags: "a" });
    } catch {
      this.stream = null;
    }
  }

  getLogPath(): string {
    return this.logFilePath;
  }

  write(level: "INFO" | "WARN" | "ERROR", message: string): void {
    const safeMsg = redactLogText(message);
    const line = `[${new Date().toISOString()}] [${level}] ${safeMsg}`;

    if (level === "ERROR") {
      console.error(safeMsg);
    } else if (level === "WARN") {
      console.warn(safeMsg);
    } else {
      console.log(safeMsg);
    }

    if (!this.initialized) {
      this.init();
    }
    if (this.stream && !this.stream.destroyed) {
      this.stream.write(`${line}\n`);
    }
  }

  info(message: string): void {
    this.write("INFO", message);
  }

  warn(message: string): void {
    this.write("WARN", message);
  }

  error(message: string): void {
    this.write("ERROR", message);
  }

  close(): Promise<void> {
    return new Promise((resolve) => {
      if (!this.stream || this.stream.destroyed) {
        resolve();
        return;
      }
      this.stream.end(() => {
        this.stream = null;
        resolve();
      });
    });
  }
}
