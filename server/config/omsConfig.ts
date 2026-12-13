import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { resolveOmsUserDataPaths } from "../storage/userDataDir.ts";

export interface OmsVirtualHostConfig {
  enabled: boolean;
  hostname: string;
  port: number;
}

export interface OmsFileConfig {
  host: string;
  port: number;
  autoOpenBrowser: boolean;
  allowLan: boolean;
  virtualHost?: Partial<OmsVirtualHostConfig>;
}

export interface ResolvedOmsRuntimeConfig {
  appRoot: string;
  configPath: string;
  mode: "development" | "production";
  isCloudRuntime: boolean;
  host: string;
  port: number;
  autoOpenBrowser: boolean;
  allowLan: boolean;
  wsPort: number;
  wsHost: string;
  virtualHost: OmsVirtualHostConfig;
}

const DEFAULT_VIRTUAL_HOST: OmsVirtualHostConfig = {
  enabled: false,
  hostname: "oms.local",
  port: 80,
};

const DEFAULT_FILE_CONFIG: OmsFileConfig = {
  host: "127.0.0.1",
  port: 3000,
  autoOpenBrowser: true,
  allowLan: false,
  virtualHost: DEFAULT_VIRTUAL_HOST,
};

export function resolveAppRoot(fromUrl = import.meta.url): string {
  let current = path.dirname(fileURLToPath(fromUrl));
  for (let i = 0; i < 5; i += 1) {
    if (
      fs.existsSync(path.join(current, "package.json")) ||
      fs.existsSync(path.join(current, "config", "oms.config.json"))
    ) {
      return current;
    }
    const parent = path.dirname(current);
    if (parent === current) break;
    current = parent;
  }
  return process.cwd();
}

function isValidPort(port: unknown): port is number {
  return (
    typeof port === "number" &&
    Number.isInteger(port) &&
    port >= 1024 &&
    port <= 65535
  );
}

function isValidVirtualHostPort(port: unknown): port is number {
  return (
    typeof port === "number" &&
    Number.isInteger(port) &&
    port >= 1 &&
    port <= 65535
  );
}

function sanitizeVirtualHostname(raw: unknown): string {
  if (typeof raw !== "string") return DEFAULT_VIRTUAL_HOST.hostname;
  const cleaned = raw.trim().toLowerCase();
  if (
    cleaned === "oms.local" ||
    cleaned === "oms.localhost" ||
    /^[a-z0-9-]+\.(local|localhost)$/.test(cleaned)
  ) {
    return cleaned;
  }
  return DEFAULT_VIRTUAL_HOST.hostname;
}

function sanitizeHost(rawHost: unknown, allowLan: boolean): string {
  if (typeof rawHost !== "string") return "127.0.0.1";
  const trimmed = rawHost.trim();
  if (!trimmed) return "127.0.0.1";
  if (trimmed === "localhost" || trimmed === "127.0.0.1" || trimmed === "::1") {
    return trimmed === "localhost" ? "127.0.0.1" : trimmed;
  }
  if (allowLan && (trimmed === "0.0.0.0" || /^[a-zA-Z0-9.:-]+$/.test(trimmed))) {
    return trimmed;
  }
  return "127.0.0.1";
}

export function loadOmsConfig(
  appRoot = resolveAppRoot()
): ResolvedOmsRuntimeConfig {
  const appConfigDir = path.join(appRoot, "config");
  const appConfigPath = path.join(appConfigDir, "oms.config.json");
  const externalConfigDir = resolveOmsUserDataPaths(appRoot).configDir;
  const externalConfigPath = path.join(externalConfigDir, "oms.config.json");
  const configPath = fs.existsSync(externalConfigPath)
    ? externalConfigPath
    : appConfigPath;

  let fileCfg: Partial<OmsFileConfig> = {};
  try {
    if (fs.existsSync(configPath)) {
      const raw = fs.readFileSync(configPath, "utf8");
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        fileCfg = parsed as Partial<OmsFileConfig>;
      }
      if (!fs.existsSync(externalConfigPath)) {
        try {
          fs.mkdirSync(externalConfigDir, { recursive: true });
          fs.writeFileSync(
            externalConfigPath,
            JSON.stringify(parsed, null, 2) + "\n",
            "utf8"
          );
        } catch {
          // Non-fatal if external sync fails
        }
      }
    } else {
      fs.mkdirSync(externalConfigDir, { recursive: true });
      fs.writeFileSync(
        externalConfigPath,
        JSON.stringify(DEFAULT_FILE_CONFIG, null, 2) + "\n",
        "utf8"
      );
      try {
        fs.mkdirSync(appConfigDir, { recursive: true });
        fs.writeFileSync(
          appConfigPath,
          JSON.stringify(DEFAULT_FILE_CONFIG, null, 2) + "\n",
          "utf8"
        );
      } catch {
        // App folder may be read-only
      }
    }
  } catch {
    fileCfg = {};
  }

  const isCloudRuntime = Boolean(
    process.env.K_SERVICE || process.env.CLOUD_RUN_JOB
  );
  const mode: "development" | "production" =
    process.env.NODE_ENV === "production" ? "production" : "development";

  let cliPort: number | undefined;
  let cliHost: string | undefined;
  for (let i = 2; i < process.argv.length; i += 1) {
    const arg = process.argv[i];
    if (arg === "--port" && i + 1 < process.argv.length) {
      const parsed = Number(process.argv[i + 1]);
      if (Number.isInteger(parsed) && parsed >= 1024 && parsed <= 65535) {
        cliPort = parsed;
      }
      i += 1;
    } else if (arg.startsWith("--port=")) {
      const parsed = Number(arg.slice("--port=".length));
      if (Number.isInteger(parsed) && parsed >= 1024 && parsed <= 65535) {
        cliPort = parsed;
      }
    } else if (arg === "--host" && i + 1 < process.argv.length) {
      cliHost = process.argv[i + 1];
      i += 1;
    } else if (arg.startsWith("--host=")) {
      cliHost = arg.slice("--host=".length);
    }
  }

  const allowLan =
    process.env.ALLOW_LAN === "true" || fileCfg.allowLan === true;

  const configuredPort = isValidPort(fileCfg.port)
    ? fileCfg.port
    : DEFAULT_FILE_CONFIG.port;

  const envPort = Number(process.env.PORT);
  const useEnvPort =
    Number.isInteger(envPort) &&
    envPort >= 1024 &&
    envPort <= 65535 &&
    !(isCloudRuntime && mode === "development" && envPort === 8080);

  let resolvedPort: number;
  if (cliPort !== undefined) {
    resolvedPort = cliPort;
  } else if (useEnvPort) {
    resolvedPort = envPort;
  } else if (mode === "development") {
    resolvedPort = 3000;
  } else {
    resolvedPort = configuredPort;
  }

  let resolvedHost: string;
  if (cliHost && cliHost.trim()) {
    resolvedHost = cliHost.trim();
  } else if (process.env.HOST && process.env.HOST.trim()) {
    resolvedHost = process.env.HOST.trim();
  } else if (isCloudRuntime) {
    resolvedHost = "0.0.0.0";
  } else if (allowLan) {
    resolvedHost = sanitizeHost(fileCfg.host, true);
  } else {
    resolvedHost = "127.0.0.1";
  }

  const autoOpenBrowser =
    process.env.AUTO_OPEN_BROWSER !== undefined
      ? process.env.AUTO_OPEN_BROWSER === "true"
      : typeof fileCfg.autoOpenBrowser === "boolean"
        ? fileCfg.autoOpenBrowser
        : DEFAULT_FILE_CONFIG.autoOpenBrowser;

  const rawVhost =
    fileCfg.virtualHost && typeof fileCfg.virtualHost === "object"
      ? fileCfg.virtualHost
      : {};
  const envVhostPort = Number(process.env.OMS_VHOST_PORT);
  const vhostEnabled =
    process.env.OMS_VHOST_ENABLED !== undefined
      ? process.env.OMS_VHOST_ENABLED === "true"
      : typeof rawVhost.enabled === "boolean"
        ? rawVhost.enabled
        : DEFAULT_VIRTUAL_HOST.enabled;

  const vhostPort = isValidVirtualHostPort(envVhostPort)
    ? envVhostPort
    : isValidVirtualHostPort(rawVhost.port)
      ? rawVhost.port
      : DEFAULT_VIRTUAL_HOST.port;

  const wsPort = Number(process.env.VITE_WS_PORT) || 3001;
  const wsHost = process.env.WS_HOST || "127.0.0.1";

  return {
    appRoot,
    configPath,
    mode,
    isCloudRuntime,
    host: resolvedHost,
    port: resolvedPort,
    autoOpenBrowser,
    allowLan,
    wsPort,
    wsHost,
    virtualHost: {
      enabled: vhostEnabled && !isCloudRuntime && mode === "production",
      hostname: sanitizeVirtualHostname(rawVhost.hostname),
      port: vhostPort,
    },
  };
}

export function saveOmsConfigPatch(
  appRoot: string,
  patch: Partial<OmsFileConfig>
): OmsFileConfig {
  const externalConfigDir = resolveOmsUserDataPaths(appRoot).configDir;
  const externalConfigPath = path.join(externalConfigDir, "oms.config.json");
  const appConfigDir = path.join(appRoot, "config");
  const appConfigPath = path.join(appConfigDir, "oms.config.json");
  const readSource = fs.existsSync(externalConfigPath)
    ? externalConfigPath
    : appConfigPath;
  const current = loadOmsConfig(appRoot);

  let rawExisting: Record<string, unknown> = {};
  try {
    if (fs.existsSync(readSource)) {
      rawExisting = JSON.parse(fs.readFileSync(readSource, "utf8")) as Record<
        string,
        unknown
      >;
    }
  } catch {
    rawExisting = {};
  }

  const nextAllowLan =
    typeof patch.allowLan === "boolean" ? patch.allowLan : current.allowLan;
  const nextPort = isValidPort(patch.port) ? patch.port : current.port;
  const nextHost =
    typeof patch.host === "string"
      ? sanitizeHost(patch.host, nextAllowLan)
      : sanitizeHost(current.host, nextAllowLan);
  const nextAutoOpen =
    typeof patch.autoOpenBrowser === "boolean"
      ? patch.autoOpenBrowser
      : current.autoOpenBrowser;

  const existingVhost =
    rawExisting.virtualHost && typeof rawExisting.virtualHost === "object"
      ? (rawExisting.virtualHost as Partial<OmsVirtualHostConfig>)
      : DEFAULT_VIRTUAL_HOST;

  const nextVhost: OmsVirtualHostConfig = {
    enabled:
      typeof patch.virtualHost?.enabled === "boolean"
        ? patch.virtualHost.enabled
        : typeof existingVhost.enabled === "boolean"
          ? existingVhost.enabled
          : DEFAULT_VIRTUAL_HOST.enabled,
    hostname:
      patch.virtualHost?.hostname !== undefined
        ? sanitizeVirtualHostname(patch.virtualHost.hostname)
        : sanitizeVirtualHostname(existingVhost.hostname),
    port: isValidVirtualHostPort(patch.virtualHost?.port)
      ? patch.virtualHost.port
      : isValidVirtualHostPort(existingVhost.port)
        ? existingVhost.port
        : DEFAULT_VIRTUAL_HOST.port,
  };

  const nextConfig: OmsFileConfig = {
    host: nextHost,
    port: nextPort,
    autoOpenBrowser: nextAutoOpen,
    allowLan: nextAllowLan,
    virtualHost: nextVhost,
  };

  const encoded = JSON.stringify(nextConfig, null, 2) + "\n";
  fs.mkdirSync(externalConfigDir, { recursive: true });
  fs.writeFileSync(externalConfigPath, encoded, "utf8");

  try {
    fs.mkdirSync(appConfigDir, { recursive: true });
    fs.writeFileSync(appConfigPath, encoded, "utf8");
  } catch {
    // Non-fatal if install folder is read-only
  }

  return nextConfig;
}
