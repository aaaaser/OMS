// server.ts
import dotenv from "dotenv";
import express from "express";
import fs6 from "node:fs";
import http2 from "node:http";
import path6 from "node:path";

// server/config/omsConfig.ts
import fs2 from "node:fs";
import path2 from "node:path";
import { fileURLToPath } from "node:url";

// server/storage/userDataDir.ts
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
function canWriteDirectory(targetDir) {
  try {
    fs.mkdirSync(targetDir, { recursive: true });
    const probeFile = path.join(targetDir, `.oms-write-test-${process.pid}`);
    fs.writeFileSync(probeFile, "ok", "utf8");
    fs.unlinkSync(probeFile);
    return true;
  } catch {
    return false;
  }
}
function resolveOmsUserDataDir(appRoot2) {
  const candidates = [];
  const envOverride = process.env.OMS_DATA_DIR?.trim();
  if (envOverride) {
    candidates.push(path.resolve(envOverride));
  }
  if (process.platform === "win32") {
    const appData = process.env.APPDATA?.trim() || path.join(os.homedir(), "AppData", "Roaming");
    candidates.push(path.join(appData, "OhMyStream"));
    if (process.env.LOCALAPPDATA?.trim()) {
      candidates.push(path.join(process.env.LOCALAPPDATA.trim(), "OhMyStream"));
    }
  } else if (process.platform === "darwin") {
    candidates.push(
      path.join(os.homedir(), "Library", "Application Support", "OhMyStream")
    );
  } else {
    const xdgDataHome = process.env.XDG_DATA_HOME?.trim();
    if (xdgDataHome) {
      candidates.push(path.join(xdgDataHome, "OhMyStream"));
    }
    candidates.push(path.join(os.homedir(), ".local", "share", "OhMyStream"));
  }
  candidates.push(path.join(os.tmpdir(), "OhMyStream"));
  for (const candidate of candidates) {
    if (canWriteDirectory(candidate)) {
      return candidate;
    }
  }
  const fallback = path.join(appRoot2, ".oms-user-data");
  fs.mkdirSync(fallback, { recursive: true });
  return fallback;
}
function resolveOmsUserDataPaths(appRoot2) {
  const userDataDir = resolveOmsUserDataDir(appRoot2);
  const workspaceDir = path.join(userDataDir, "workspace");
  const draftsDir = path.join(workspaceDir, "drafts");
  const backupsDir = path.join(workspaceDir, "backups");
  const stylesDir = path.join(userDataDir, "styles");
  const configDir = path.join(userDataDir, "config");
  for (const dir of [
    userDataDir,
    workspaceDir,
    draftsDir,
    backupsDir,
    stylesDir,
    configDir
  ]) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const resolvedAppRoot = path.resolve(appRoot2);
  const resolvedUserDir = path.resolve(userDataDir);
  const isExternalToAppRoot = resolvedUserDir !== resolvedAppRoot && !resolvedUserDir.startsWith(resolvedAppRoot + path.sep);
  return {
    userDataDir: resolvedUserDir,
    workspaceDir,
    draftsDir,
    backupsDir,
    stylesDir,
    configDir,
    isExternalToAppRoot
  };
}

// server/config/omsConfig.ts
var DEFAULT_VIRTUAL_HOST = {
  enabled: false,
  hostname: "oms.local",
  port: 80
};
var DEFAULT_FILE_CONFIG = {
  host: "127.0.0.1",
  port: 3e3,
  autoOpenBrowser: true,
  allowLan: false,
  virtualHost: DEFAULT_VIRTUAL_HOST
};
function resolveAppRoot(fromUrl = import.meta.url) {
  let current = path2.dirname(fileURLToPath(fromUrl));
  for (let i = 0; i < 5; i += 1) {
    if (fs2.existsSync(path2.join(current, "package.json")) || fs2.existsSync(path2.join(current, "config", "oms.config.json"))) {
      return current;
    }
    const parent = path2.dirname(current);
    if (parent === current) break;
    current = parent;
  }
  return process.cwd();
}
function isValidPort(port) {
  return typeof port === "number" && Number.isInteger(port) && port >= 1024 && port <= 65535;
}
function isValidVirtualHostPort(port) {
  return typeof port === "number" && Number.isInteger(port) && port >= 1 && port <= 65535;
}
function sanitizeVirtualHostname(raw) {
  if (typeof raw !== "string") return DEFAULT_VIRTUAL_HOST.hostname;
  const cleaned = raw.trim().toLowerCase();
  if (cleaned === "oms.local" || cleaned === "oms.localhost" || /^[a-z0-9-]+\.(local|localhost)$/.test(cleaned)) {
    return cleaned;
  }
  return DEFAULT_VIRTUAL_HOST.hostname;
}
function sanitizeHost(rawHost, allowLan) {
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
function loadOmsConfig(appRoot2 = resolveAppRoot()) {
  const appConfigDir = path2.join(appRoot2, "config");
  const appConfigPath = path2.join(appConfigDir, "oms.config.json");
  const externalConfigDir = resolveOmsUserDataPaths(appRoot2).configDir;
  const externalConfigPath = path2.join(externalConfigDir, "oms.config.json");
  const configPath = fs2.existsSync(externalConfigPath) ? externalConfigPath : appConfigPath;
  let fileCfg = {};
  try {
    if (fs2.existsSync(configPath)) {
      const raw = fs2.readFileSync(configPath, "utf8");
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        fileCfg = parsed;
      }
      if (!fs2.existsSync(externalConfigPath)) {
        try {
          fs2.mkdirSync(externalConfigDir, { recursive: true });
          fs2.writeFileSync(
            externalConfigPath,
            JSON.stringify(parsed, null, 2) + "\n",
            "utf8"
          );
        } catch {
        }
      }
    } else {
      fs2.mkdirSync(externalConfigDir, { recursive: true });
      fs2.writeFileSync(
        externalConfigPath,
        JSON.stringify(DEFAULT_FILE_CONFIG, null, 2) + "\n",
        "utf8"
      );
      try {
        fs2.mkdirSync(appConfigDir, { recursive: true });
        fs2.writeFileSync(
          appConfigPath,
          JSON.stringify(DEFAULT_FILE_CONFIG, null, 2) + "\n",
          "utf8"
        );
      } catch {
      }
    }
  } catch {
    fileCfg = {};
  }
  const isCloudRuntime = Boolean(process.env.K_SERVICE);
  const mode = process.env.NODE_ENV === "production" ? "production" : "development";
  const allowLan = process.env.ALLOW_LAN === "true" || fileCfg.allowLan === true;
  const configuredPort = isValidPort(fileCfg.port) ? fileCfg.port : DEFAULT_FILE_CONFIG.port;
  const envPort = Number(process.env.PORT);
  let resolvedPort;
  if (Number.isInteger(envPort) && envPort >= 1024 && envPort <= 65535) {
    resolvedPort = envPort;
  } else if (mode === "development") {
    resolvedPort = 3e3;
  } else {
    resolvedPort = configuredPort;
  }
  let resolvedHost;
  if (process.env.HOST && process.env.HOST.trim()) {
    resolvedHost = process.env.HOST.trim();
  } else if (isCloudRuntime) {
    resolvedHost = "0.0.0.0";
  } else if (allowLan) {
    resolvedHost = sanitizeHost(fileCfg.host, true);
  } else {
    resolvedHost = "127.0.0.1";
  }
  const autoOpenBrowser = process.env.AUTO_OPEN_BROWSER !== void 0 ? process.env.AUTO_OPEN_BROWSER === "true" : typeof fileCfg.autoOpenBrowser === "boolean" ? fileCfg.autoOpenBrowser : DEFAULT_FILE_CONFIG.autoOpenBrowser;
  const rawVhost = fileCfg.virtualHost && typeof fileCfg.virtualHost === "object" ? fileCfg.virtualHost : {};
  const envVhostPort = Number(process.env.OMS_VHOST_PORT);
  const vhostEnabled = process.env.OMS_VHOST_ENABLED !== void 0 ? process.env.OMS_VHOST_ENABLED === "true" : typeof rawVhost.enabled === "boolean" ? rawVhost.enabled : DEFAULT_VIRTUAL_HOST.enabled;
  const vhostPort = isValidVirtualHostPort(envVhostPort) ? envVhostPort : isValidVirtualHostPort(rawVhost.port) ? rawVhost.port : DEFAULT_VIRTUAL_HOST.port;
  const wsPort = Number(process.env.VITE_WS_PORT) || 3001;
  const wsHost = process.env.WS_HOST || "127.0.0.1";
  return {
    appRoot: appRoot2,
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
      port: vhostPort
    }
  };
}
function saveOmsConfigPatch(appRoot2, patch) {
  const externalConfigDir = resolveOmsUserDataPaths(appRoot2).configDir;
  const externalConfigPath = path2.join(externalConfigDir, "oms.config.json");
  const appConfigDir = path2.join(appRoot2, "config");
  const appConfigPath = path2.join(appConfigDir, "oms.config.json");
  const readSource = fs2.existsSync(externalConfigPath) ? externalConfigPath : appConfigPath;
  const current = loadOmsConfig(appRoot2);
  let rawExisting = {};
  try {
    if (fs2.existsSync(readSource)) {
      rawExisting = JSON.parse(fs2.readFileSync(readSource, "utf8"));
    }
  } catch {
    rawExisting = {};
  }
  const nextAllowLan = typeof patch.allowLan === "boolean" ? patch.allowLan : current.allowLan;
  const nextPort = isValidPort(patch.port) ? patch.port : current.port;
  const nextHost = typeof patch.host === "string" ? sanitizeHost(patch.host, nextAllowLan) : sanitizeHost(current.host, nextAllowLan);
  const nextAutoOpen = typeof patch.autoOpenBrowser === "boolean" ? patch.autoOpenBrowser : current.autoOpenBrowser;
  const existingVhost = rawExisting.virtualHost && typeof rawExisting.virtualHost === "object" ? rawExisting.virtualHost : DEFAULT_VIRTUAL_HOST;
  const nextVhost = {
    enabled: typeof patch.virtualHost?.enabled === "boolean" ? patch.virtualHost.enabled : typeof existingVhost.enabled === "boolean" ? existingVhost.enabled : DEFAULT_VIRTUAL_HOST.enabled,
    hostname: patch.virtualHost?.hostname !== void 0 ? sanitizeVirtualHostname(patch.virtualHost.hostname) : sanitizeVirtualHostname(existingVhost.hostname),
    port: isValidVirtualHostPort(patch.virtualHost?.port) ? patch.virtualHost.port : isValidVirtualHostPort(existingVhost.port) ? existingVhost.port : DEFAULT_VIRTUAL_HOST.port
  };
  const nextConfig = {
    host: nextHost,
    port: nextPort,
    autoOpenBrowser: nextAutoOpen,
    allowLan: nextAllowLan,
    virtualHost: nextVhost
  };
  const encoded = JSON.stringify(nextConfig, null, 2) + "\n";
  fs2.mkdirSync(externalConfigDir, { recursive: true });
  fs2.writeFileSync(externalConfigPath, encoded, "utf8");
  try {
    fs2.mkdirSync(appConfigDir, { recursive: true });
    fs2.writeFileSync(appConfigPath, encoded, "utf8");
  } catch {
  }
  return nextConfig;
}

// server/events/AlertEngine.ts
var ALERT_EVENT_TYPES = [
  "gift",
  "comment",
  "follow",
  "like",
  "share",
  "subscribe"
];
function registerAlertEngine(eventBus, broker) {
  const unsubscribers = [];
  for (const eventType of ALERT_EVENT_TYPES) {
    const unsub = eventBus.on(eventType, (event) => {
      console.log(
        `[EVENT BUS] Received ${event.type} (${event.id}, source=${event.source})`
      );
      const delivered = broker.broadcastOverlayAlert(
        event,
        event.targetOverlayId
      );
      const targetLabel = event.targetOverlayId ? `overlay:${event.targetOverlayId}` : `all '${event.type}' overlays`;
      console.log(
        `[ALERT ENGINE] Dispatched ${event.type} -> ${targetLabel} (${delivered} client${delivered === 1 ? "" : "s"})`
      );
    });
    unsubscribers.push(unsub);
  }
  return () => {
    for (const unsub of unsubscribers) {
      unsub();
    }
  };
}

// server/events/OMSEventBus.ts
var MAX_SEEN_EVENT_IDS = 500;
var OMSEventBus = class {
  constructor() {
    this.handlers = /* @__PURE__ */ new Map();
    this.seenIds = /* @__PURE__ */ new Set();
    this.seenQueue = [];
  }
  on(type, handler) {
    let set2 = this.handlers.get(type);
    if (!set2) {
      set2 = /* @__PURE__ */ new Set();
      this.handlers.set(type, set2);
    }
    set2.add(handler);
    return () => this.off(type, handler);
  }
  off(type, handler) {
    const set2 = this.handlers.get(type);
    if (!set2) return;
    set2.delete(handler);
    if (set2.size === 0) {
      this.handlers.delete(type);
    }
  }
  emit(event) {
    if (!event || !event.id) {
      return false;
    }
    if (this.seenIds.has(event.id)) {
      return false;
    }
    this.seenIds.add(event.id);
    this.seenQueue.push(event.id);
    if (this.seenQueue.length > MAX_SEEN_EVENT_IDS) {
      const oldest = this.seenQueue.shift();
      if (oldest) {
        this.seenIds.delete(oldest);
      }
    }
    const listeners = this.handlers.get(event.type);
    if (listeners) {
      for (const handler of listeners) {
        try {
          handler(event);
        } catch (err) {
          console.error(
            "[OMS EventBus] Handler error:",
            err instanceof Error ? err.message : "Unknown error"
          );
        }
      }
    }
    return true;
  }
};
var omsEventBus = new OMSEventBus();

// server/realtimeServer.ts
import { WebSocket, WebSocketServer } from "ws";
function toChannelName(overlayId) {
  return `overlay:${overlayId}`;
}
var RealtimeBroker = class {
  constructor() {
    this.channels = /* @__PURE__ */ new Map();
    this.clientChannels = /* @__PURE__ */ new Map();
    this.clientOverlayTypes = /* @__PURE__ */ new Map();
    this.dashboardClients = /* @__PURE__ */ new Set();
    this.latestConfigs = /* @__PURE__ */ new Map();
    this.latestTikTokState = null;
  }
  handleConnection(ws) {
    this.clientChannels.set(ws, /* @__PURE__ */ new Set());
    this.clientOverlayTypes.set(ws, /* @__PURE__ */ new Map());
    ws.on("message", (raw) => {
      this.handleMessage(ws, raw.toString());
    });
    ws.on("close", () => {
      this.cleanupClient(ws);
    });
    ws.on("error", () => {
      this.cleanupClient(ws);
    });
  }
  handleMessage(ws, rawText) {
    let parsed;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      return;
    }
    if (!parsed || typeof parsed !== "object" || !("type" in parsed)) {
      return;
    }
    switch (parsed.type) {
      case "subscribe": {
        const overlayId = typeof parsed.overlayId === "string" ? parsed.overlayId.trim() : "";
        if (!overlayId) return;
        const overlayType = typeof parsed.overlayType === "string" ? parsed.overlayType.trim() : void 0;
        this.subscribe(ws, overlayId, overlayType);
        break;
      }
      case "unsubscribe": {
        const overlayId = typeof parsed.overlayId === "string" ? parsed.overlayId.trim() : "";
        if (!overlayId) return;
        this.unsubscribe(ws, overlayId);
        break;
      }
      case "subscribe-dashboard": {
        this.dashboardClients.add(ws);
        if (this.latestTikTokState) {
          this.sendJson(ws, {
            type: "tiktok-status",
            state: this.latestTikTokState
          });
        }
        break;
      }
      case "unsubscribe-dashboard": {
        this.dashboardClients.delete(ws);
        break;
      }
      case "overlay-config-update": {
        const overlayId = typeof parsed.overlayId === "string" ? parsed.overlayId.trim() : "";
        if (!overlayId || !parsed.config || typeof parsed.config !== "object") {
          return;
        }
        const message = {
          type: "overlay-config-update",
          overlayId,
          config: parsed.config,
          enabled: parsed.enabled,
          updatedAt: parsed.updatedAt ?? (/* @__PURE__ */ new Date()).toISOString()
        };
        this.latestConfigs.set(overlayId, message);
        this.broadcastToChannel(overlayId, message, ws);
        break;
      }
      case "event": {
        if (typeof parsed.overlayId === "string" && parsed.overlayId.trim()) {
          this.broadcastToChannel(parsed.overlayId.trim(), parsed, ws);
        }
        break;
      }
    }
  }
  seedOverlayConfig(message, broadcast = false) {
    const overlayId = typeof message.overlayId === "string" ? message.overlayId.trim() : "";
    if (!overlayId || !message.config || typeof message.config !== "object") {
      return;
    }
    const normalized = {
      type: "overlay-config-update",
      overlayId,
      config: message.config,
      enabled: message.enabled,
      updatedAt: message.updatedAt ?? (/* @__PURE__ */ new Date()).toISOString()
    };
    this.latestConfigs.set(overlayId, normalized);
    if (broadcast) {
      this.broadcastToChannel(overlayId, normalized);
    }
  }
  seedOverlayConfigs(messages, broadcast = false) {
    for (const msg of messages) {
      this.seedOverlayConfig(msg, broadcast);
    }
  }
  broadcastOverlayAlert(event, targetOverlayId) {
    let delivered = 0;
    if (targetOverlayId) {
      const channel = toChannelName(targetOverlayId);
      const members = this.channels.get(channel);
      if (!members || members.size === 0) return 0;
      for (const client of members) {
        if (client.readyState !== WebSocket.OPEN) continue;
        const registeredType = this.clientOverlayTypes.get(client)?.get(targetOverlayId);
        if (registeredType && registeredType !== event.type) continue;
        const payload = {
          type: "overlay-alert-event",
          overlayId: targetOverlayId,
          overlayType: event.type,
          event
        };
        client.send(JSON.stringify(payload));
        delivered += 1;
      }
      if (delivered > 0) {
        console.log(
          `[WEBSOCKET] Sent ${event.type} alert to overlay:${targetOverlayId} (${delivered} socket${delivered === 1 ? "" : "s"})`
        );
      }
      return delivered;
    }
    for (const [client, typeMap] of this.clientOverlayTypes.entries()) {
      if (client.readyState !== WebSocket.OPEN) continue;
      for (const [overlayId, overlayType] of typeMap.entries()) {
        if (overlayType !== event.type) continue;
        const payload = {
          type: "overlay-alert-event",
          overlayId,
          overlayType: event.type,
          event
        };
        client.send(JSON.stringify(payload));
        delivered += 1;
      }
    }
    if (delivered > 0) {
      console.log(
        `[WEBSOCKET] Broadcast ${event.type} alert to ${delivered} matching overlay channel(s)`
      );
    }
    return delivered;
  }
  broadcastDashboardEvent(event) {
    if (this.dashboardClients.size === 0) return;
    const encoded = JSON.stringify({
      type: "oms-event",
      event
    });
    for (const client of this.dashboardClients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(encoded);
      }
    }
  }
  broadcastTikTokStatus(state) {
    this.latestTikTokState = state;
    if (this.dashboardClients.size === 0) return;
    const encoded = JSON.stringify({
      type: "tiktok-status",
      state
    });
    for (const client of this.dashboardClients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(encoded);
      }
    }
  }
  subscribe(ws, overlayId, overlayType) {
    const channel = toChannelName(overlayId);
    let members = this.channels.get(channel);
    if (!members) {
      members = /* @__PURE__ */ new Set();
      this.channels.set(channel, members);
    }
    members.add(ws);
    const subs = this.clientChannels.get(ws);
    subs?.add(channel);
    if (overlayType) {
      this.clientOverlayTypes.get(ws)?.set(overlayId, overlayType);
    }
    console.log(
      `[WEBSOCKET] Subscribed overlay:${overlayId}${overlayType ? ` (type=${overlayType})` : ""}`
    );
    this.sendJson(ws, {
      type: "subscribed",
      overlayId,
      channel
    });
    const cached = this.latestConfigs.get(overlayId);
    if (cached) {
      this.sendJson(ws, cached);
    }
  }
  unsubscribe(ws, overlayId) {
    const channel = toChannelName(overlayId);
    const members = this.channels.get(channel);
    if (members) {
      members.delete(ws);
      if (members.size === 0) {
        this.channels.delete(channel);
      }
    }
    this.clientChannels.get(ws)?.delete(channel);
    this.clientOverlayTypes.get(ws)?.delete(overlayId);
  }
  cleanupClient(ws) {
    this.dashboardClients.delete(ws);
    const subs = this.clientChannels.get(ws);
    if (subs) {
      for (const channel of subs) {
        const members = this.channels.get(channel);
        if (members) {
          members.delete(ws);
          if (members.size === 0) {
            this.channels.delete(channel);
          }
        }
      }
    }
    this.clientChannels.delete(ws);
    this.clientOverlayTypes.delete(ws);
  }
  broadcastToChannel(overlayId, payload, excludeSender) {
    const channel = toChannelName(overlayId);
    const members = this.channels.get(channel);
    if (!members || members.size === 0) return;
    const encoded = JSON.stringify(payload);
    for (const client of members) {
      if (client === excludeSender) continue;
      if (client.readyState === WebSocket.OPEN) {
        client.send(encoded);
      }
    }
  }
  sendJson(ws, payload) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  }
  closeAllClients() {
    for (const client of this.clientChannels.keys()) {
      try {
        client.close(1001, "OMS server shutting down");
      } catch {
      }
    }
    this.channels.clear();
    this.clientChannels.clear();
    this.clientOverlayTypes.clear();
    this.dashboardClients.clear();
  }
};
function isAllowedLocalOrigin(originHeader, extraAllowedOrigins = []) {
  if (!originHeader || originHeader === "null") {
    return true;
  }
  try {
    const parsed = new URL(originHeader);
    const hostname = parsed.hostname.toLowerCase();
    if (hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1" || hostname === "[::1]" || hostname === "oms.local" || hostname === "oms.localhost" || hostname.endsWith(".localhost")) {
      return parsed.protocol === "http:" || parsed.protocol === "https:";
    }
    for (const allowed of extraAllowedOrigins) {
      if (!allowed) continue;
      try {
        const allowedUrl = new URL(allowed);
        if (parsed.origin === allowedUrl.origin) {
          return true;
        }
      } catch {
      }
    }
  } catch {
    return false;
  }
  return false;
}
function attachBrokerToHttpServer(broker, httpServer, path7 = "/ws", extraAllowedOrigins = []) {
  const wss = new WebSocketServer({ noServer: true });
  wss.on("connection", (ws) => {
    broker.handleConnection(ws);
  });
  httpServer.on("upgrade", (req, socket, head) => {
    const requestPath = (req.url || "").split("?")[0];
    if (requestPath !== path7) {
      return;
    }
    if (!isAllowedLocalOrigin(req.headers.origin, extraAllowedOrigins)) {
      socket.write("HTTP/1.1 403 Forbidden\r\n\r\n");
      socket.destroy();
      return;
    }
    wss.handleUpgrade(req, socket, head, (ws) => {
      wss.emit("connection", ws, req);
    });
  });
  return wss;
}
function createStandaloneWsServer(broker, port, host = "127.0.0.1", extraAllowedOrigins = []) {
  const wss = new WebSocketServer({
    port,
    host,
    verifyClient: ({ origin }, done) => {
      done(isAllowedLocalOrigin(origin, extraAllowedOrigins), 403, "Forbidden");
    }
  });
  wss.on("connection", (ws) => {
    broker.handleConnection(ws);
  });
  wss.on("listening", () => {
    console.log(
      `[Oh My Stream] WebSocket server listening on ws://${host}:${port} (oms.local:${port})`
    );
  });
  wss.on("error", (err) => {
    if (err.code === "EADDRINUSE") {
      console.warn(
        `[Oh My Stream] Port ${port} already in use; using HTTP /ws endpoint.`
      );
      return;
    }
    console.error(`[Oh My Stream] WebSocket server error: ${err.message}`);
  });
  return wss;
}

// server/storage/workspaceStore.ts
import crypto from "node:crypto";
import fs3 from "node:fs";
import path3 from "node:path";

// src/data/mockData.ts
var INITIAL_OVERLAYS = [
  {
    id: "ovl-main-stream",
    name: "Main Stream",
    type: "custom",
    template: "Broadcast",
    active: true,
    resolution: "1920\xD71080",
    updatedAt: "Updated 12m ago",
    description: "Primary broadcast scene with corner alert feed and subtle HUD frame."
  },
  {
    id: "ovl-follow-alert",
    name: "Follow Alert",
    type: "follow",
    template: "Default",
    active: true,
    resolution: "1920\xD71080",
    updatedAt: "Updated 1h ago",
    description: "Clean notification toast triggered when a viewer follows the channel."
  },
  {
    id: "ovl-gift-alert",
    name: "Gift Alert",
    type: "gift",
    template: "Broadcast",
    active: true,
    resolution: "1920\xD71080",
    updatedAt: "Updated 2h ago",
    description: "Highlighted gift animation card displaying sender handle and item count."
  },
  {
    id: "ovl-comment-alert",
    name: "Comment Alert",
    type: "comment",
    template: "Compact",
    active: true,
    resolution: "1920\xD71080",
    updatedAt: "Updated 3h ago",
    description: "Pinned live chat bubble overlay for featured viewer messages."
  },
  {
    id: "ovl-starting-soon",
    name: "Starting Soon",
    type: "custom",
    template: "Minimal",
    active: true,
    resolution: "1920\xD71080",
    updatedAt: "Updated yesterday",
    description: "Pre-stream countdown and studio slate before going live."
  },
  {
    id: "ovl-brb-screen",
    name: "BRB Screen",
    type: "custom",
    template: "Minimal",
    active: false,
    resolution: "1920\xD71080",
    updatedAt: "Updated 2d ago",
    description: "Intermission standby screen for short breaks during broadcast."
  }
];
var INITIAL_SETTINGS = {
  appName: "Oh My Stream",
  theme: "Dark",
  localServerStatus: "offline",
  localServerPort: 3e3
};

// src/data/overlayMockData.ts
var DEFAULT_OVERLAY_CONFIGS = {
  follow: {
    id: "cfg-follow",
    eventType: "follow",
    styleId: "follow-neon",
    enabled: true,
    text: {
      title: "JUST FOLLOWED!",
      username: "@Khwari"
    },
    typography: {
      fontFamily: "Plus Jakarta Sans",
      fontSize: 28,
      fontWeight: "Bold",
      color: "#FFFFFF"
    },
    background: {
      enabled: true,
      color: "#101223",
      opacity: 92
    },
    position: "Bottom Center",
    animation: {
      entrance: "Slide Up",
      exit: "Fade",
      duration: 5
    },
    sound: {
      enabled: true,
      volume: 75,
      file: "Default Chime.wav"
    }
  },
  comment: {
    id: "cfg-comment",
    eventType: "comment",
    styleId: "comment-chat-bubble",
    enabled: true,
    text: {
      title: "Mantap stream-nya!",
      username: "@viewer01"
    },
    typography: {
      fontFamily: "DM Sans",
      fontSize: 22,
      fontWeight: "SemiBold",
      color: "#F8FAFC"
    },
    background: {
      enabled: true,
      color: "#0F172A",
      opacity: 90
    },
    position: "Bottom Left",
    animation: {
      entrance: "Slide Left",
      exit: "Fade",
      duration: 6
    },
    sound: {
      enabled: false,
      volume: 55,
      file: "Soft Pop.wav"
    },
    maxComments: 5,
    showTimestamp: true
  },
  gift: {
    id: "cfg-gift",
    eventType: "gift",
    styleId: "gift-celebration",
    enabled: true,
    text: {
      title: "sent Rose \xD7 5",
      username: "@viewer123"
    },
    typography: {
      fontFamily: "Plus Jakarta Sans",
      fontSize: 30,
      fontWeight: "Bold",
      color: "#FEF3C7"
    },
    background: {
      enabled: true,
      color: "#1A140B",
      opacity: 94
    },
    position: "Top Center",
    animation: {
      entrance: "Pop",
      exit: "Zoom",
      duration: 6
    },
    sound: {
      enabled: true,
      volume: 85,
      file: "Arcade Coin.wav"
    }
  },
  like: {
    id: "cfg-like",
    eventType: "like",
    styleId: "like-floating-hearts",
    enabled: true,
    text: {
      title: "\u2764\uFE0F +25 Likes",
      username: "@viewer01"
    },
    typography: {
      fontFamily: "DM Sans",
      fontSize: 24,
      fontWeight: "Bold",
      color: "#FFE4E6"
    },
    background: {
      enabled: true,
      color: "#1C1016",
      opacity: 88
    },
    position: "Bottom Right",
    animation: {
      entrance: "Bounce",
      exit: "Fade",
      duration: 4
    },
    sound: {
      enabled: true,
      volume: 60,
      file: "Soft Pop.wav"
    }
  },
  share: {
    id: "cfg-share",
    eventType: "share",
    styleId: "share-social-pop",
    enabled: true,
    text: {
      title: "shared your LIVE",
      username: "@viewer02"
    },
    typography: {
      fontFamily: "Plus Jakarta Sans",
      fontSize: 24,
      fontWeight: "SemiBold",
      color: "#ECFDF5"
    },
    background: {
      enabled: true,
      color: "#0D1A16",
      opacity: 90
    },
    position: "Top Right",
    animation: {
      entrance: "Slide Down",
      exit: "Fade",
      duration: 5
    },
    sound: {
      enabled: true,
      volume: 70,
      file: "Crystal Bell.wav"
    }
  },
  subscribe: {
    id: "cfg-subscribe",
    eventType: "subscribe",
    styleId: "subscribe-premium",
    enabled: true,
    text: {
      title: "SUBSCRIBED!",
      username: "@viewer02"
    },
    typography: {
      fontFamily: "Plus Jakarta Sans",
      fontSize: 32,
      fontWeight: "Bold",
      color: "#FFFFFF"
    },
    background: {
      enabled: true,
      color: "#151125",
      opacity: 95
    },
    position: "Center",
    animation: {
      entrance: "Zoom",
      exit: "Fade",
      duration: 7
    },
    sound: {
      enabled: true,
      volume: 90,
      file: "Broadcast Sting.wav"
    }
  }
};

// src/types/overlay.ts
var DEFAULT_CAROUSEL_ITEMS = [
  "RVTIK STREAM",
  "TECH REVIEWS",
  "TUTORIALS",
  "PODCASTING",
  "STREAMING"
];
var DEFAULT_VERTICAL_CAROUSEL_CONFIG = {
  id: "vtc-main",
  type: "vertical-text-carousel",
  items: [...DEFAULT_CAROUSEL_ITEMS],
  animation: {
    interval: 3,
    transitionDuration: 0.6,
    direction: "up",
    infiniteLoop: true,
    pauseOnHover: false
  },
  typography: {
    fontFamily: "Inter",
    fontSize: 52,
    fontWeight: 700,
    alignment: "center"
  },
  colors: {
    active: "#FFFFFF",
    inactive: "#FFFFFF",
    activeOpacity: 100,
    inactiveOpacity: 50
  },
  effects: {
    blur: 2,
    spacing: 20,
    glowEnabled: false,
    glowColor: "#7C5CFF",
    glowIntensity: 40
  },
  background: {
    type: "transparent",
    color: "#090A0F",
    color2: "#1B1638",
    opacity: 85
  }
};
var DEFAULT_RUNNING_TEXT_ITEMS = [
  "RVTIK STREAM",
  "TECH REVIEWS",
  "TUTORIALS",
  "PODCASTING",
  "STREAMING"
];
var DEFAULT_RUNNING_TEXT_CONFIG = {
  id: "rt-main",
  type: "running-text",
  items: [...DEFAULT_RUNNING_TEXT_ITEMS],
  separator: {
    value: "\u2605",
    color: "#FFFFFF",
    size: 24,
    spacing: 20,
    animation: "static"
  },
  animation: {
    speed: 40,
    direction: "left",
    infiniteLoop: true
  },
  typography: {
    fontFamily: "Inter",
    fontSize: 32,
    fontWeight: 700,
    letterSpacing: 0,
    color: "#FFFFFF",
    opacity: 100
  },
  effects: {
    shadowEnabled: false,
    shadowColor: "#000000",
    shadowBlur: 6,
    shadowOffsetX: 0,
    shadowOffsetY: 2,
    glowEnabled: false,
    glowColor: "#7C5CFF",
    glowIntensity: 40
  },
  background: {
    type: "transparent",
    color: "#090A0F",
    color2: "#1B1638",
    opacity: 85
  },
  layout: {
    position: "bottom",
    customY: 80,
    width: 100,
    verticalPadding: 14,
    horizontalPadding: 24
  }
};

// src/types/workspace.ts
var WORKSPACE_SCHEMA_VERSION = 1;
var WORKSPACE_SECTION_KEYS = [
  "app-settings",
  "overlay-settings",
  "alert-settings",
  "text-elements",
  "style-settings",
  "event-settings",
  "connection-settings",
  "editor-state"
];

// server/storage/workspaceStore.ts
var EVENT_TYPES = [
  "follow",
  "comment",
  "gift",
  "like",
  "share",
  "subscribe"
];
var VALID_INSTANCE_TYPES = /* @__PURE__ */ new Set([
  "follow",
  "comment",
  "gift",
  "like",
  "share",
  "subscribe",
  "running-text",
  "vertical-text-carousel"
]);
var SECTION_FILES = {
  "app-settings": "app-settings.json",
  "overlay-settings": "overlay-settings.json",
  "alert-settings": "alert-settings.json",
  "text-elements": "text-elements.json",
  "style-settings": "style-settings.json",
  "event-settings": "event-settings.json",
  "connection-settings": "connection-settings.json",
  "editor-state": "editor-state.json"
};
var SAFE_KEY_REGEX = /^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,80}$/;
var SAFE_BACKUP_ID_REGEX = /^[a-zA-Z0-9][a-zA-Z0-9._-]{1,100}$/;
var MAX_BACKUPS = 15;
var AUTO_BACKUP_MIN_INTERVAL_MS = 5 * 60 * 1e3;
var APP_VERSION = "0.1.0";
function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}
function cleanString(value, fallback, maxLen = 500) {
  if (typeof value !== "string") return fallback;
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").slice(0, maxLen);
}
function clampNumber(value, fallback, min, max) {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, value));
}
function buildTextItemsFromStrings(items, existing) {
  const now = (/* @__PURE__ */ new Date()).toISOString();
  return items.map((text, idx) => {
    const prev = existing?.[idx];
    return {
      id: prev && typeof prev.id === "string" && prev.id.trim() ? prev.id : `txt-${crypto.randomUUID().slice(0, 8)}`,
      text,
      ...prev?.fontFamily ? { fontFamily: prev.fontFamily } : {},
      ...typeof prev?.fontSize === "number" ? { fontSize: prev.fontSize } : {},
      ...typeof prev?.fontWeight === "number" ? { fontWeight: prev.fontWeight } : {},
      ...prev?.color ? { color: prev.color } : {},
      ...typeof prev?.opacity === "number" ? { opacity: prev.opacity } : {},
      ...typeof prev?.positionX === "number" ? { positionX: prev.positionX } : {},
      ...typeof prev?.positionY === "number" ? { positionY: prev.positionY } : {},
      ...typeof prev?.shadowEnabled === "boolean" ? { shadowEnabled: prev.shadowEnabled } : {},
      ...typeof prev?.glowEnabled === "boolean" ? { glowEnabled: prev.glowEnabled } : {},
      ...prev?.glowColor ? { glowColor: prev.glowColor } : {},
      updatedAt: prev?.updatedAt ?? now
    };
  });
}
function normalizeTextItemsList(rawTextItems, rawStrings, fallbackStrings) {
  const now = (/* @__PURE__ */ new Date()).toISOString();
  if (Array.isArray(rawTextItems) && rawTextItems.length >= 1) {
    const normalized = [];
    const seenIds = /* @__PURE__ */ new Set();
    for (const entry of rawTextItems.slice(0, 10)) {
      if (!isPlainObject(entry)) continue;
      const rawId = typeof entry.id === "string" && entry.id.trim() ? entry.id.trim().slice(0, 64) : `txt-${crypto.randomUUID().slice(0, 8)}`;
      const id = seenIds.has(rawId) ? `txt-${crypto.randomUUID().slice(0, 8)}` : rawId;
      seenIds.add(id);
      const text = cleanString(entry.text, "", 200);
      normalized.push({
        id,
        text,
        ...typeof entry.fontFamily === "string" && entry.fontFamily.trim() ? { fontFamily: entry.fontFamily.trim().slice(0, 48) } : {},
        ...typeof entry.fontSize === "number" && Number.isFinite(entry.fontSize) ? { fontSize: Math.max(12, Math.min(160, Math.round(entry.fontSize))) } : {},
        ...typeof entry.fontWeight === "number" && Number.isFinite(entry.fontWeight) ? { fontWeight: Math.max(100, Math.min(900, Math.round(entry.fontWeight))) } : {},
        ...typeof entry.color === "string" && /^#[0-9a-fA-F]{6}$/.test(entry.color) ? { color: entry.color } : {},
        ...typeof entry.opacity === "number" && Number.isFinite(entry.opacity) ? { opacity: Math.max(0, Math.min(100, Math.round(entry.opacity))) } : {},
        ...typeof entry.positionX === "number" && Number.isFinite(entry.positionX) ? { positionX: Math.max(-200, Math.min(200, Math.round(entry.positionX))) } : {},
        ...typeof entry.positionY === "number" && Number.isFinite(entry.positionY) ? { positionY: Math.max(-200, Math.min(200, Math.round(entry.positionY))) } : {},
        ...typeof entry.shadowEnabled === "boolean" ? { shadowEnabled: entry.shadowEnabled } : {},
        ...typeof entry.glowEnabled === "boolean" ? { glowEnabled: entry.glowEnabled } : {},
        ...typeof entry.glowColor === "string" && /^#[0-9a-fA-F]{6}$/.test(entry.glowColor) ? { glowColor: entry.glowColor } : {},
        updatedAt: typeof entry.updatedAt === "string" ? entry.updatedAt : now
      });
    }
    if (normalized.length >= 3) {
      return {
        items: normalized.map((t) => t.text),
        textItems: normalized
      };
    }
  }
  const strings = Array.isArray(rawStrings) && rawStrings.length >= 3 ? rawStrings.slice(0, 10).map((item) => cleanString(item, "", 200)) : [...fallbackStrings];
  return {
    items: strings,
    textItems: buildTextItemsFromStrings(strings)
  };
}
function normalizeAlertOverlayConfig(eventType, rawInput) {
  const base = structuredClone(DEFAULT_OVERLAY_CONFIGS[eventType]);
  const raw = isPlainObject(rawInput) ? rawInput : {};
  const rawText = isPlainObject(raw.text) ? raw.text : {};
  const rawTypo = isPlainObject(raw.typography) ? raw.typography : {};
  const rawBg = isPlainObject(raw.background) ? raw.background : {};
  const rawAnim = isPlainObject(raw.animation) ? raw.animation : {};
  const rawSound = isPlainObject(raw.sound) ? raw.sound : {};
  return {
    id: cleanString(raw.id, base.id, 80),
    eventType,
    styleId: cleanString(raw.styleId, base.styleId, 80),
    enabled: typeof raw.enabled === "boolean" ? raw.enabled : base.enabled,
    text: {
      title: cleanString(rawText.title, base.text.title, 240),
      username: cleanString(rawText.username, base.text.username, 80)
    },
    typography: {
      fontFamily: cleanString(
        rawTypo.fontFamily,
        base.typography.fontFamily,
        60
      ),
      fontSize: clampNumber(rawTypo.fontSize, base.typography.fontSize, 12, 120),
      fontWeight: cleanString(
        rawTypo.fontWeight,
        base.typography.fontWeight,
        30
      ),
      color: cleanString(rawTypo.color, base.typography.color, 20)
    },
    background: {
      enabled: typeof rawBg.enabled === "boolean" ? rawBg.enabled : base.background.enabled,
      color: cleanString(rawBg.color, base.background.color, 20),
      opacity: clampNumber(rawBg.opacity, base.background.opacity, 0, 100)
    },
    position: cleanString(
      raw.position,
      base.position,
      40
    ),
    animation: {
      entrance: cleanString(
        rawAnim.entrance,
        base.animation.entrance,
        30
      ),
      exit: cleanString(
        rawAnim.exit,
        base.animation.exit,
        30
      ),
      duration: clampNumber(rawAnim.duration, base.animation.duration, 1, 15)
    },
    sound: {
      enabled: typeof rawSound.enabled === "boolean" ? rawSound.enabled : base.sound.enabled,
      volume: clampNumber(rawSound.volume, base.sound.volume, 0, 100),
      file: cleanString(
        rawSound.file,
        base.sound.file ?? "Default Chime.wav",
        100
      )
    },
    ...eventType === "comment" ? {
      maxComments: raw.maxComments === 10 ? 10 : 5,
      showTimestamp: typeof raw.showTimestamp === "boolean" ? raw.showTimestamp : true
    } : {}
  };
}
function normalizeRunningTextConfig(rawInput, idOverride) {
  const base = structuredClone(DEFAULT_RUNNING_TEXT_CONFIG);
  const raw = isPlainObject(rawInput) ? rawInput : {};
  const rawSep = isPlainObject(raw.separator) ? raw.separator : {};
  const rawAnim = isPlainObject(raw.animation) ? raw.animation : {};
  const rawTypo = isPlainObject(raw.typography) ? raw.typography : {};
  const rawFx = isPlainObject(raw.effects) ? raw.effects : {};
  const rawBg = isPlainObject(raw.background) ? raw.background : {};
  const rawLayout = isPlainObject(raw.layout) ? raw.layout : {};
  const { items, textItems } = normalizeTextItemsList(
    raw.textItems,
    raw.items,
    base.items
  );
  return {
    id: idOverride || cleanString(raw.id, base.id, 80),
    type: "running-text",
    items,
    textItems,
    separator: {
      value: cleanString(rawSep.value, base.separator.value, 16),
      color: cleanString(rawSep.color, base.separator.color, 20),
      size: clampNumber(rawSep.size, base.separator.size, 8, 80),
      spacing: clampNumber(rawSep.spacing, base.separator.spacing, 0, 120),
      animation: rawSep.animation === "pulse" || rawSep.animation === "glow" ? rawSep.animation : "static"
    },
    animation: {
      speed: clampNumber(rawAnim.speed, base.animation.speed, 10, 120),
      direction: rawAnim.direction === "right" ? "right" : "left",
      infiniteLoop: typeof rawAnim.infiniteLoop === "boolean" ? rawAnim.infiniteLoop : base.animation.infiniteLoop
    },
    typography: {
      fontFamily: cleanString(
        rawTypo.fontFamily,
        base.typography.fontFamily,
        40
      ),
      fontSize: clampNumber(rawTypo.fontSize, base.typography.fontSize, 12, 140),
      fontWeight: clampNumber(
        rawTypo.fontWeight,
        base.typography.fontWeight,
        100,
        900
      ),
      letterSpacing: clampNumber(
        rawTypo.letterSpacing,
        base.typography.letterSpacing,
        -4,
        20
      ),
      color: cleanString(rawTypo.color, base.typography.color, 20),
      opacity: clampNumber(rawTypo.opacity, base.typography.opacity, 0, 100)
    },
    effects: {
      shadowEnabled: typeof rawFx.shadowEnabled === "boolean" ? rawFx.shadowEnabled : base.effects.shadowEnabled,
      shadowColor: cleanString(
        rawFx.shadowColor,
        base.effects.shadowColor,
        20
      ),
      shadowBlur: clampNumber(rawFx.shadowBlur, base.effects.shadowBlur, 0, 30),
      shadowOffsetX: clampNumber(
        rawFx.shadowOffsetX,
        base.effects.shadowOffsetX,
        -30,
        30
      ),
      shadowOffsetY: clampNumber(
        rawFx.shadowOffsetY,
        base.effects.shadowOffsetY,
        -30,
        30
      ),
      glowEnabled: typeof rawFx.glowEnabled === "boolean" ? rawFx.glowEnabled : base.effects.glowEnabled,
      glowColor: cleanString(rawFx.glowColor, base.effects.glowColor, 20),
      glowIntensity: clampNumber(
        rawFx.glowIntensity,
        base.effects.glowIntensity,
        0,
        100
      )
    },
    background: {
      type: rawBg.type === "solid" || rawBg.type === "gradient" ? rawBg.type : "transparent",
      color: cleanString(
        rawBg.color,
        base.background.color ?? "#090A0F",
        20
      ),
      color2: cleanString(
        rawBg.color2,
        base.background.color2 ?? "#1B1638",
        20
      ),
      opacity: clampNumber(rawBg.opacity, base.background.opacity, 0, 100)
    },
    layout: {
      position: rawLayout.position === "top" || rawLayout.position === "center" || rawLayout.position === "bottom" || rawLayout.position === "custom" ? rawLayout.position : base.layout.position,
      customY: clampNumber(
        rawLayout.customY,
        base.layout.customY ?? 80,
        0,
        100
      ),
      width: clampNumber(rawLayout.width, base.layout.width, 10, 100),
      verticalPadding: clampNumber(
        rawLayout.verticalPadding,
        base.layout.verticalPadding,
        0,
        80
      ),
      horizontalPadding: clampNumber(
        rawLayout.horizontalPadding,
        base.layout.horizontalPadding,
        0,
        120
      )
    }
  };
}
function normalizeVerticalCarouselConfig(rawInput, idOverride) {
  const base = structuredClone(DEFAULT_VERTICAL_CAROUSEL_CONFIG);
  const raw = isPlainObject(rawInput) ? rawInput : {};
  const rawAnim = isPlainObject(raw.animation) ? raw.animation : {};
  const rawTypo = isPlainObject(raw.typography) ? raw.typography : {};
  const rawColors = isPlainObject(raw.colors) ? raw.colors : {};
  const rawFx = isPlainObject(raw.effects) ? raw.effects : {};
  const rawBg = isPlainObject(raw.background) ? raw.background : {};
  const { items, textItems } = normalizeTextItemsList(
    raw.textItems,
    raw.items,
    base.items
  );
  return {
    id: idOverride || cleanString(raw.id, base.id, 80),
    type: "vertical-text-carousel",
    items,
    textItems,
    animation: {
      interval: clampNumber(rawAnim.interval, base.animation.interval, 1, 10),
      transitionDuration: clampNumber(
        rawAnim.transitionDuration,
        base.animation.transitionDuration,
        0.1,
        2
      ),
      direction: rawAnim.direction === "down" || rawAnim.direction === "alternate" ? rawAnim.direction : "up",
      infiniteLoop: typeof rawAnim.infiniteLoop === "boolean" ? rawAnim.infiniteLoop : base.animation.infiniteLoop,
      pauseOnHover: typeof rawAnim.pauseOnHover === "boolean" ? rawAnim.pauseOnHover : base.animation.pauseOnHover
    },
    typography: {
      fontFamily: cleanString(
        rawTypo.fontFamily,
        base.typography.fontFamily,
        40
      ),
      fontSize: clampNumber(rawTypo.fontSize, base.typography.fontSize, 16, 140),
      fontWeight: clampNumber(
        rawTypo.fontWeight,
        base.typography.fontWeight,
        100,
        900
      ),
      alignment: rawTypo.alignment === "left" || rawTypo.alignment === "right" ? rawTypo.alignment : "center"
    },
    colors: {
      active: cleanString(rawColors.active, base.colors.active, 20),
      inactive: cleanString(rawColors.inactive, base.colors.inactive, 20),
      activeOpacity: clampNumber(
        rawColors.activeOpacity,
        base.colors.activeOpacity,
        0,
        100
      ),
      inactiveOpacity: clampNumber(
        rawColors.inactiveOpacity,
        base.colors.inactiveOpacity,
        0,
        100
      )
    },
    effects: {
      blur: clampNumber(rawFx.blur, base.effects.blur, 0, 12),
      spacing: clampNumber(rawFx.spacing, base.effects.spacing, 0, 120),
      glowEnabled: typeof rawFx.glowEnabled === "boolean" ? rawFx.glowEnabled : base.effects.glowEnabled,
      glowColor: cleanString(rawFx.glowColor, base.effects.glowColor, 20),
      glowIntensity: clampNumber(
        rawFx.glowIntensity,
        base.effects.glowIntensity,
        0,
        100
      )
    },
    background: {
      type: rawBg.type === "solid" || rawBg.type === "gradient" ? rawBg.type : "transparent",
      color: cleanString(
        rawBg.color,
        base.background.color ?? "#090A0F",
        20
      ),
      color2: cleanString(
        rawBg.color2,
        base.background.color2 ?? "#1B1638",
        20
      ),
      opacity: clampNumber(rawBg.opacity, base.background.opacity, 0, 100)
    }
  };
}
function createStarterInstances() {
  const now = (/* @__PURE__ */ new Date()).toISOString();
  return [
    {
      id: "gift-8f31a2",
      type: "gift",
      name: "Gift Alert \u2014 Celebration",
      config: normalizeAlertOverlayConfig("gift", DEFAULT_OVERLAY_CONFIGS.gift),
      enabled: true,
      createdAt: now,
      updatedAt: now
    },
    {
      id: "follow-4c92e1",
      type: "follow",
      name: "Follow Alert \u2014 Neon",
      config: normalizeAlertOverlayConfig("follow", DEFAULT_OVERLAY_CONFIGS.follow),
      enabled: true,
      createdAt: now,
      updatedAt: now
    },
    {
      id: "rt-901a4b",
      type: "running-text",
      name: "Main Stream Ticker",
      config: normalizeRunningTextConfig(DEFAULT_RUNNING_TEXT_CONFIG, "rt-901a4b"),
      enabled: true,
      createdAt: now,
      updatedAt: now
    },
    {
      id: "vtc-234d7e",
      type: "vertical-text-carousel",
      name: "Topic Rotation Carousel",
      config: normalizeVerticalCarouselConfig(DEFAULT_VERTICAL_CAROUSEL_CONFIG, "vtc-234d7e"),
      enabled: true,
      createdAt: now,
      updatedAt: now
    }
  ];
}
function normalizeInstance(raw) {
  if (!isPlainObject(raw)) return null;
  const type = raw.type;
  if (typeof type !== "string" || !VALID_INSTANCE_TYPES.has(type)) {
    return null;
  }
  const typed = type;
  const id = cleanString(raw.id, "", 80).trim();
  if (!id) return null;
  const now = (/* @__PURE__ */ new Date()).toISOString();
  let normalizedConfig;
  if (typed === "running-text") {
    normalizedConfig = normalizeRunningTextConfig(raw.config, id);
  } else if (typed === "vertical-text-carousel") {
    normalizedConfig = normalizeVerticalCarouselConfig(
      raw.config,
      id
    );
  } else {
    normalizedConfig = normalizeAlertOverlayConfig(
      typed,
      raw.config
    );
  }
  return {
    id,
    type: typed,
    name: cleanString(raw.name, `${typed} Overlay`, 120),
    config: normalizedConfig,
    enabled: typeof raw.enabled === "boolean" ? raw.enabled : true,
    createdAt: typeof raw.createdAt === "string" ? raw.createdAt : now,
    updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : now
  };
}
function createDefaultWorkspaceSnapshot() {
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const alertSettings = {
    follow: normalizeAlertOverlayConfig("follow", DEFAULT_OVERLAY_CONFIGS.follow),
    comment: normalizeAlertOverlayConfig("comment", DEFAULT_OVERLAY_CONFIGS.comment),
    gift: normalizeAlertOverlayConfig("gift", DEFAULT_OVERLAY_CONFIGS.gift),
    like: normalizeAlertOverlayConfig("like", DEFAULT_OVERLAY_CONFIGS.like),
    share: normalizeAlertOverlayConfig("share", DEFAULT_OVERLAY_CONFIGS.share),
    subscribe: normalizeAlertOverlayConfig(
      "subscribe",
      DEFAULT_OVERLAY_CONFIGS.subscribe
    )
  };
  const styleSettings = {
    selectedByEvent: {
      follow: alertSettings.follow.styleId,
      comment: alertSettings.comment.styleId,
      gift: alertSettings.gift.styleId,
      like: alertSettings.like.styleId,
      share: alertSettings.share.styleId,
      subscribe: alertSettings.subscribe.styleId
    }
  };
  const instances = createStarterInstances();
  const runningText = normalizeRunningTextConfig(DEFAULT_RUNNING_TEXT_CONFIG);
  const verticalCarousel = normalizeVerticalCarouselConfig(
    DEFAULT_VERTICAL_CAROUSEL_CONFIG
  );
  const textElements = deriveTextElementsFromOverlays(
    instances,
    alertSettings,
    {}
  );
  return {
    schemaVersion: WORKSPACE_SCHEMA_VERSION,
    manifest: {
      schemaVersion: WORKSPACE_SCHEMA_VERSION,
      appVersion: APP_VERSION,
      createdAt: now,
      lastSavedAt: now,
      lastBackupAt: null,
      activeSessionDirty: false
    },
    appSettings: {
      appName: INITIAL_SETTINGS.appName,
      theme: "Dark",
      localServerStatus: "online",
      localServerPort: INITIAL_SETTINGS.localServerPort,
      autoOpenBrowser: true,
      selectedPreviewOverlayId: "ovl-main-stream",
      lastVisitedRoute: "/"
    },
    overlaySettings: {
      instances,
      runningText,
      verticalCarousel,
      scenes: structuredClone(INITIAL_OVERLAYS)
    },
    alertSettings,
    textElements,
    styleSettings,
    eventSettings: {
      commentMaxCount: 5,
      commentShowTimestamp: true,
      defaultDurationSec: 5,
      defaultSoundVolume: 75
    },
    connectionSettings: {
      lastTikTokUsername: null,
      autoReconnect: true
    },
    editorState: {}
  };
}
function deriveTextElementsFromOverlays(instances, alertSettings, existingMap) {
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const next = { ...existingMap };
  for (const inst of instances) {
    if (inst.type === "running-text" || inst.type === "vertical-text-carousel") {
      const cfg = inst.config;
      const textItems = Array.isArray(cfg.textItems) ? cfg.textItems : buildTextItemsFromStrings(
        Array.isArray(cfg.items) ? cfg.items : [],
        void 0
      );
      next[inst.id] = textItems.map((item, idx) => ({
        id: item.id,
        scopeId: inst.id,
        scopeType: inst.type,
        order: idx,
        text: item.text,
        format: {
          fontFamily: item.fontFamily ?? cfg.typography?.fontFamily,
          fontSize: item.fontSize ?? cfg.typography?.fontSize,
          fontWeight: item.fontWeight ?? cfg.typography?.fontWeight,
          color: item.color,
          opacity: item.opacity,
          shadowEnabled: item.shadowEnabled,
          glowEnabled: item.glowEnabled,
          glowColor: item.glowColor
        },
        position: {
          x: item.positionX ?? 0,
          y: item.positionY ?? 0
        },
        createdAt: existingMap[inst.id]?.find((e) => e.id === item.id)?.createdAt ?? now,
        updatedAt: item.updatedAt ?? now
      }));
    } else {
      const alertCfg = normalizeAlertOverlayConfig(inst.type, inst.config);
      next[inst.id] = [
        {
          id: `${inst.id}:title`,
          scopeId: inst.id,
          scopeType: inst.type,
          order: 0,
          text: alertCfg.text.title,
          format: {
            fontFamily: alertCfg.typography.fontFamily,
            fontSize: alertCfg.typography.fontSize,
            fontWeight: alertCfg.typography.fontWeight,
            color: alertCfg.typography.color
          },
          position: { anchor: alertCfg.position },
          createdAt: existingMap[inst.id]?.find((e) => e.id === `${inst.id}:title`)?.createdAt ?? now,
          updatedAt: inst.updatedAt || now
        },
        {
          id: `${inst.id}:username`,
          scopeId: inst.id,
          scopeType: inst.type,
          order: 1,
          text: alertCfg.text.username,
          format: {
            fontFamily: alertCfg.typography.fontFamily,
            fontSize: alertCfg.typography.fontSize,
            fontWeight: alertCfg.typography.fontWeight,
            color: alertCfg.typography.color
          },
          position: { anchor: alertCfg.position },
          createdAt: existingMap[inst.id]?.find((e) => e.id === `${inst.id}:username`)?.createdAt ?? now,
          updatedAt: inst.updatedAt || now
        }
      ];
    }
  }
  for (const eventType of EVENT_TYPES) {
    const scopeKey = `alert:${eventType}`;
    const cfg = alertSettings[eventType];
    next[scopeKey] = [
      {
        id: `${scopeKey}:title`,
        scopeId: scopeKey,
        scopeType: eventType,
        order: 0,
        text: cfg.text.title,
        format: {
          fontFamily: cfg.typography.fontFamily,
          fontSize: cfg.typography.fontSize,
          fontWeight: cfg.typography.fontWeight,
          color: cfg.typography.color
        },
        position: { anchor: cfg.position },
        createdAt: existingMap[scopeKey]?.find((e) => e.id === `${scopeKey}:title`)?.createdAt ?? now,
        updatedAt: now
      },
      {
        id: `${scopeKey}:username`,
        scopeId: scopeKey,
        scopeType: eventType,
        order: 1,
        text: cfg.text.username,
        format: {
          fontFamily: cfg.typography.fontFamily,
          fontSize: cfg.typography.fontSize,
          fontWeight: cfg.typography.fontWeight,
          color: cfg.typography.color
        },
        position: { anchor: cfg.position },
        createdAt: existingMap[scopeKey]?.find((e) => e.id === `${scopeKey}:username`)?.createdAt ?? now,
        updatedAt: now
      }
    ];
  }
  return next;
}
var OmsWorkspaceStore = class {
  constructor(appRoot2) {
    this.recoveredFromBackup = false;
    this.lastAutoBackupAtMs = 0;
    this.paths = resolveOmsUserDataPaths(appRoot2);
    this.snapshot = this.loadOrRecoverWorkspace();
  }
  atomicWriteJson(targetPath, data) {
    const resolvedBase = path3.resolve(this.paths.workspaceDir);
    const resolvedTarget = path3.resolve(targetPath);
    if (!resolvedTarget.startsWith(resolvedBase + path3.sep)) {
      throw new Error("Refusing to write outside workspace directory.");
    }
    fs3.mkdirSync(path3.dirname(resolvedTarget), { recursive: true });
    if (fs3.existsSync(resolvedTarget)) {
      try {
        const existingRaw = fs3.readFileSync(resolvedTarget, "utf8");
        JSON.parse(existingRaw);
        const bakPath = `${resolvedTarget}.bak`;
        const bakTmp = `${bakPath}.tmp.${process.pid}.${crypto.randomUUID().slice(0, 6)}`;
        fs3.writeFileSync(bakTmp, existingRaw, "utf8");
        fs3.renameSync(bakTmp, bakPath);
      } catch {
      }
    }
    const encoded = JSON.stringify(data, null, 2) + "\n";
    const tmpPath = `${resolvedTarget}.tmp.${process.pid}.${crypto.randomUUID().slice(0, 6)}`;
    fs3.writeFileSync(tmpPath, encoded, "utf8");
    fs3.renameSync(tmpPath, resolvedTarget);
  }
  readJsonWithFallback(filePath, validator) {
    for (const candidate of [filePath, `${filePath}.bak`]) {
      try {
        if (!fs3.existsSync(candidate)) continue;
        const rawText = fs3.readFileSync(candidate, "utf8");
        if (!rawText.trim()) continue;
        const parsed = JSON.parse(rawText);
        const validated = validator(parsed);
        if (validated !== null) {
          return {
            value: validated,
            usedFallback: candidate !== filePath
          };
        }
      } catch {
      }
    }
    return { value: null, usedFallback: false };
  }
  validateSection(section, raw) {
    const defaults = createDefaultWorkspaceSnapshot();
    switch (section) {
      case "app-settings": {
        if (!isPlainObject(raw)) return null;
        const def = defaults.appSettings;
        const port = typeof raw.localServerPort === "number" && Number.isInteger(raw.localServerPort) && raw.localServerPort >= 1024 && raw.localServerPort <= 65535 ? raw.localServerPort : def.localServerPort;
        return {
          appName: cleanString(raw.appName, def.appName, 80) || def.appName,
          theme: "Dark",
          localServerStatus: raw.localServerStatus === "offline" ? "offline" : "online",
          localServerPort: port,
          autoOpenBrowser: typeof raw.autoOpenBrowser === "boolean" ? raw.autoOpenBrowser : def.autoOpenBrowser,
          selectedPreviewOverlayId: cleanString(
            raw.selectedPreviewOverlayId,
            def.selectedPreviewOverlayId,
            80
          ),
          lastVisitedRoute: cleanString(raw.lastVisitedRoute, "/", 160) || "/"
        };
      }
      case "overlay-settings": {
        if (!isPlainObject(raw)) return null;
        if (!Array.isArray(raw.instances)) return null;
        const instances = [];
        const seenIds = /* @__PURE__ */ new Set();
        for (const item of raw.instances) {
          const normalized = normalizeInstance(item);
          if (normalized && !seenIds.has(normalized.id)) {
            seenIds.add(normalized.id);
            instances.push(normalized);
          }
        }
        if (raw.instances.length > 0 && instances.length === 0) {
          return null;
        }
        const scenes = Array.isArray(raw.scenes) ? raw.scenes.filter(
          (s) => isPlainObject(s) && typeof s.id === "string" && typeof s.name === "string"
        ).slice(0, 100) : defaults.overlaySettings.scenes;
        return {
          instances,
          runningText: normalizeRunningTextConfig(raw.runningText),
          verticalCarousel: normalizeVerticalCarouselConfig(
            raw.verticalCarousel
          ),
          scenes
        };
      }
      case "alert-settings": {
        if (!isPlainObject(raw)) return null;
        const result2 = {};
        let matchedCount = 0;
        for (const evType of EVENT_TYPES) {
          if (isPlainObject(raw[evType])) {
            matchedCount += 1;
          }
          result2[evType] = normalizeAlertOverlayConfig(evType, raw[evType]);
        }
        if (matchedCount === 0 && Object.keys(raw).length > 0) {
          return null;
        }
        return result2;
      }
      case "text-elements": {
        if (!isPlainObject(raw)) return null;
        const cleaned = {};
        for (const [scopeId, entries] of Object.entries(raw)) {
          if (!scopeId.trim() || !Array.isArray(entries)) continue;
          const validEntries = [];
          for (let idx = 0; idx < entries.length; idx += 1) {
            const e = entries[idx];
            if (!isPlainObject(e) || typeof e.id !== "string" || !e.id.trim()) {
              continue;
            }
            const fmt = isPlainObject(e.format) ? e.format : {};
            const pos = isPlainObject(e.position) ? e.position : {};
            validEntries.push({
              id: e.id.trim().slice(0, 80),
              scopeId: cleanString(e.scopeId, scopeId, 80),
              scopeType: cleanString(
                e.scopeType,
                "running-text",
                40
              ),
              order: typeof e.order === "number" && Number.isFinite(e.order) ? e.order : idx,
              text: cleanString(e.text, "", 300),
              format: {
                ...typeof fmt.fontFamily === "string" ? { fontFamily: cleanString(fmt.fontFamily, "Inter", 48) } : {},
                ...typeof fmt.fontSize === "number" ? { fontSize: clampNumber(fmt.fontSize, 28, 12, 160) } : {},
                ...fmt.fontWeight !== void 0 ? {
                  fontWeight: typeof fmt.fontWeight === "number" ? clampNumber(fmt.fontWeight, 700, 100, 900) : cleanString(fmt.fontWeight, "Bold", 30)
                } : {},
                ...typeof fmt.color === "string" ? { color: cleanString(fmt.color, "#FFFFFF", 20) } : {},
                ...typeof fmt.opacity === "number" ? { opacity: clampNumber(fmt.opacity, 100, 0, 100) } : {},
                ...fmt.alignment === "left" || fmt.alignment === "center" || fmt.alignment === "right" ? { alignment: fmt.alignment } : {},
                ...typeof fmt.shadowEnabled === "boolean" ? { shadowEnabled: fmt.shadowEnabled } : {},
                ...typeof fmt.glowEnabled === "boolean" ? { glowEnabled: fmt.glowEnabled } : {},
                ...typeof fmt.glowColor === "string" ? { glowColor: cleanString(fmt.glowColor, "#7C5CFF", 20) } : {}
              },
              position: {
                ...typeof pos.x === "number" ? { x: clampNumber(pos.x, 0, -500, 500) } : {},
                ...typeof pos.y === "number" ? { y: clampNumber(pos.y, 0, -500, 500) } : {},
                ...typeof pos.anchor === "string" ? { anchor: cleanString(pos.anchor, "Bottom Center", 40) } : {}
              },
              createdAt: typeof e.createdAt === "string" ? e.createdAt : (/* @__PURE__ */ new Date()).toISOString(),
              updatedAt: typeof e.updatedAt === "string" ? e.updatedAt : (/* @__PURE__ */ new Date()).toISOString()
            });
          }
          cleaned[scopeId] = validEntries;
        }
        return cleaned;
      }
      case "style-settings": {
        if (!isPlainObject(raw)) return null;
        const selected = isPlainObject(raw.selectedByEvent) ? raw.selectedByEvent : {};
        const result2 = {
          selectedByEvent: { ...defaults.styleSettings.selectedByEvent }
        };
        for (const evType of EVENT_TYPES) {
          if (typeof selected[evType] === "string" && selected[evType].trim()) {
            result2.selectedByEvent[evType] = cleanString(
              selected[evType],
              result2.selectedByEvent[evType],
              80
            );
          }
        }
        return result2;
      }
      case "event-settings": {
        if (!isPlainObject(raw)) return null;
        return {
          commentMaxCount: raw.commentMaxCount === 10 ? 10 : 5,
          commentShowTimestamp: typeof raw.commentShowTimestamp === "boolean" ? raw.commentShowTimestamp : true,
          defaultDurationSec: clampNumber(raw.defaultDurationSec, 5, 1, 15),
          defaultSoundVolume: clampNumber(raw.defaultSoundVolume, 75, 0, 100)
        };
      }
      case "connection-settings": {
        if (!isPlainObject(raw)) return null;
        const rawUser = typeof raw.lastTikTokUsername === "string" ? raw.lastTikTokUsername.trim().replace(/^@+/, "").slice(0, 64) : null;
        return {
          lastTikTokUsername: rawUser || null,
          autoReconnect: typeof raw.autoReconnect === "boolean" ? raw.autoReconnect : true
        };
      }
      case "editor-state": {
        if (!isPlainObject(raw)) return null;
        const out = {};
        for (const [key, val] of Object.entries(raw)) {
          if (!SAFE_KEY_REGEX.test(key) || !isPlainObject(val)) continue;
          out[key] = {
            editorKey: key,
            ...typeof val.activeInstanceId === "string" && val.activeInstanceId.trim() ? { activeInstanceId: val.activeInstanceId.trim().slice(0, 80) } : {},
            ...typeof val.activeTab === "string" && val.activeTab.trim() ? { activeTab: val.activeTab.trim().slice(0, 40) } : {},
            ...typeof val.isCustomizerOpen === "boolean" ? { isCustomizerOpen: val.isCustomizerOpen } : {},
            ...typeof val.isPlaying === "boolean" ? { isPlaying: val.isPlaying } : {},
            updatedAt: typeof val.updatedAt === "string" ? val.updatedAt : (/* @__PURE__ */ new Date()).toISOString()
          };
        }
        return out;
      }
    }
  }
  migrateSnapshot(raw) {
    const defaults = createDefaultWorkspaceSnapshot();
    if (!isPlainObject(raw)) return defaults;
    const appSettings = this.validateSection(
      "app-settings",
      raw.appSettings
    ) ?? defaults.appSettings;
    const overlaySettings = this.validateSection(
      "overlay-settings",
      raw.overlaySettings
    ) ?? defaults.overlaySettings;
    const alertSettings = this.validateSection(
      "alert-settings",
      raw.alertSettings
    ) ?? defaults.alertSettings;
    const styleSettings = this.validateSection(
      "style-settings",
      raw.styleSettings
    ) ?? defaults.styleSettings;
    const eventSettings = this.validateSection(
      "event-settings",
      raw.eventSettings
    ) ?? defaults.eventSettings;
    const connectionSettings = this.validateSection(
      "connection-settings",
      raw.connectionSettings
    ) ?? defaults.connectionSettings;
    const editorState = this.validateSection(
      "editor-state",
      raw.editorState
    ) ?? defaults.editorState;
    const existingTextElements = this.validateSection(
      "text-elements",
      raw.textElements
    ) ?? {};
    const mergedTextElements = deriveTextElementsFromOverlays(
      overlaySettings.instances,
      alertSettings,
      existingTextElements
    );
    const rawManifest = isPlainObject(raw.manifest) ? raw.manifest : {};
    const now = (/* @__PURE__ */ new Date()).toISOString();
    return {
      schemaVersion: WORKSPACE_SCHEMA_VERSION,
      manifest: {
        schemaVersion: WORKSPACE_SCHEMA_VERSION,
        appVersion: APP_VERSION,
        createdAt: typeof rawManifest.createdAt === "string" ? rawManifest.createdAt : defaults.manifest.createdAt,
        lastSavedAt: typeof rawManifest.lastSavedAt === "string" ? rawManifest.lastSavedAt : now,
        lastBackupAt: typeof rawManifest.lastBackupAt === "string" ? rawManifest.lastBackupAt : null,
        activeSessionDirty: Boolean(rawManifest.activeSessionDirty)
      },
      appSettings,
      overlaySettings,
      alertSettings,
      textElements: mergedTextElements,
      styleSettings,
      eventSettings,
      connectionSettings,
      editorState
    };
  }
  loadOrRecoverWorkspace() {
    const defaults = createDefaultWorkspaceSnapshot();
    const manifestPath = path3.join(this.paths.workspaceDir, "manifest.json");
    const hasExistingFiles = fs3.existsSync(manifestPath) || Object.values(SECTION_FILES).some(
      (file) => fs3.existsSync(path3.join(this.paths.workspaceDir, file))
    );
    if (!hasExistingFiles) {
      this.writeAllSections(defaults);
      return defaults;
    }
    let usedFallback = false;
    const readManifest = this.readJsonWithFallback(
      manifestPath,
      (raw) => {
        if (!isPlainObject(raw)) return null;
        return {
          schemaVersion: typeof raw.schemaVersion === "number" ? raw.schemaVersion : WORKSPACE_SCHEMA_VERSION,
          appVersion: cleanString(raw.appVersion, APP_VERSION, 30),
          createdAt: cleanString(
            raw.createdAt,
            defaults.manifest.createdAt,
            60
          ),
          lastSavedAt: cleanString(
            raw.lastSavedAt,
            defaults.manifest.lastSavedAt,
            60
          ),
          lastBackupAt: typeof raw.lastBackupAt === "string" ? raw.lastBackupAt : null,
          activeSessionDirty: Boolean(raw.activeSessionDirty)
        };
      }
    );
    if (readManifest.usedFallback) usedFallback = true;
    const loadSec = (key, fallback) => {
      const target = path3.join(this.paths.workspaceDir, SECTION_FILES[key]);
      const res = this.readJsonWithFallback(
        target,
        (raw) => this.validateSection(key, raw)
      );
      if (res.usedFallback) usedFallback = true;
      if (res.value !== null) return res.value;
      const recovered = this.tryLoadLatestValidBackup();
      if (recovered) {
        usedFallback = true;
        const map = {
          "app-settings": recovered.appSettings,
          "overlay-settings": recovered.overlaySettings,
          "alert-settings": recovered.alertSettings,
          "text-elements": recovered.textElements,
          "style-settings": recovered.styleSettings,
          "event-settings": recovered.eventSettings,
          "connection-settings": recovered.connectionSettings,
          "editor-state": recovered.editorState
        };
        if (map[key] !== void 0) {
          return map[key];
        }
      }
      return fallback;
    };
    const appSettings = loadSec("app-settings", defaults.appSettings);
    const overlaySettings = loadSec(
      "overlay-settings",
      defaults.overlaySettings
    );
    const alertSettings = loadSec("alert-settings", defaults.alertSettings);
    const textElements = loadSec("text-elements", defaults.textElements);
    const styleSettings = loadSec("style-settings", defaults.styleSettings);
    const eventSettings = loadSec("event-settings", defaults.eventSettings);
    const connectionSettings = loadSec(
      "connection-settings",
      defaults.connectionSettings
    );
    const editorState = loadSec("editor-state", defaults.editorState);
    const hydrated = this.migrateSnapshot({
      schemaVersion: readManifest.value?.schemaVersion ?? 1,
      manifest: readManifest.value ?? defaults.manifest,
      appSettings,
      overlaySettings,
      alertSettings,
      textElements,
      styleSettings,
      eventSettings,
      connectionSettings,
      editorState
    });
    this.recoveredFromBackup = usedFallback;
    this.writeAllSections(hydrated);
    return hydrated;
  }
  tryLoadLatestValidBackup() {
    const backups = this.listBackups();
    for (const info of backups) {
      try {
        const filePath = this.resolveSafeBackupFile(info.filename);
        const parsed = JSON.parse(fs3.readFileSync(filePath, "utf8"));
        if (isPlainObject(parsed) && isPlainObject(parsed.workspace)) {
          return this.migrateSnapshot(parsed.workspace);
        }
        if (isPlainObject(parsed) && isPlainObject(parsed.overlaySettings)) {
          return this.migrateSnapshot(parsed);
        }
      } catch {
      }
    }
    return null;
  }
  writeAllSections(snapshot) {
    this.atomicWriteJson(
      path3.join(this.paths.workspaceDir, "manifest.json"),
      snapshot.manifest
    );
    this.atomicWriteJson(
      path3.join(this.paths.workspaceDir, SECTION_FILES["app-settings"]),
      snapshot.appSettings
    );
    this.atomicWriteJson(
      path3.join(this.paths.workspaceDir, SECTION_FILES["overlay-settings"]),
      snapshot.overlaySettings
    );
    this.atomicWriteJson(
      path3.join(this.paths.workspaceDir, SECTION_FILES["alert-settings"]),
      snapshot.alertSettings
    );
    this.atomicWriteJson(
      path3.join(this.paths.workspaceDir, SECTION_FILES["text-elements"]),
      snapshot.textElements
    );
    this.atomicWriteJson(
      path3.join(this.paths.workspaceDir, SECTION_FILES["style-settings"]),
      snapshot.styleSettings
    );
    this.atomicWriteJson(
      path3.join(this.paths.workspaceDir, SECTION_FILES["event-settings"]),
      snapshot.eventSettings
    );
    this.atomicWriteJson(
      path3.join(this.paths.workspaceDir, SECTION_FILES["connection-settings"]),
      snapshot.connectionSettings
    );
    this.atomicWriteJson(
      path3.join(this.paths.workspaceDir, SECTION_FILES["editor-state"]),
      snapshot.editorState
    );
  }
  resolveSafeDraftFile(editorKey) {
    const normalized = editorKey.trim();
    if (!SAFE_KEY_REGEX.test(normalized)) {
      throw new Error("Invalid draft editor key.");
    }
    const safeName = normalized.replace(/[^a-zA-Z0-9._-]/g, "_");
    const baseDir = path3.resolve(this.paths.draftsDir);
    const resolved = path3.resolve(baseDir, `${safeName}.json`);
    if (!resolved.startsWith(baseDir + path3.sep)) {
      throw new Error("Invalid draft path.");
    }
    return resolved;
  }
  resolveSafeBackupFile(filenameOrId) {
    const clean = filenameOrId.trim().replace(/\.json$/i, "");
    if (!SAFE_BACKUP_ID_REGEX.test(clean)) {
      throw new Error("Invalid backup identifier.");
    }
    const baseDir = path3.resolve(this.paths.backupsDir);
    const resolved = path3.resolve(baseDir, `${clean}.json`);
    if (!resolved.startsWith(baseDir + path3.sep)) {
      throw new Error("Invalid backup file path.");
    }
    return resolved;
  }
  getSnapshot() {
    return structuredClone(this.snapshot);
  }
  getHydrationPayload(migratedFromLegacy = false) {
    return {
      workspace: this.getSnapshot(),
      storageInfo: {
        userDataDir: this.paths.userDataDir,
        workspaceDir: this.paths.workspaceDir,
        stylesDir: this.paths.stylesDir,
        configPath: path3.join(this.paths.configDir, "oms.config.json"),
        schemaVersion: WORKSPACE_SCHEMA_VERSION,
        lastSavedAt: this.snapshot.manifest.lastSavedAt,
        migratedFromLegacy,
        recoveredFromBackup: this.recoveredFromBackup
      },
      recoverableDrafts: this.getRecoverableDrafts(),
      backups: this.listBackups()
    };
  }
  updateSection(section, rawPayload) {
    const validated = this.validateSection(section, rawPayload);
    if (validated === null) {
      throw new Error(`Invalid or empty payload for section "${section}".`);
    }
    const now = (/* @__PURE__ */ new Date()).toISOString();
    switch (section) {
      case "app-settings":
        this.snapshot.appSettings = validated;
        break;
      case "overlay-settings":
        this.snapshot.overlaySettings = validated;
        this.snapshot.textElements = deriveTextElementsFromOverlays(
          this.snapshot.overlaySettings.instances,
          this.snapshot.alertSettings,
          this.snapshot.textElements
        );
        this.atomicWriteJson(
          path3.join(this.paths.workspaceDir, SECTION_FILES["text-elements"]),
          this.snapshot.textElements
        );
        break;
      case "alert-settings":
        this.snapshot.alertSettings = validated;
        this.snapshot.textElements = deriveTextElementsFromOverlays(
          this.snapshot.overlaySettings.instances,
          this.snapshot.alertSettings,
          this.snapshot.textElements
        );
        this.atomicWriteJson(
          path3.join(this.paths.workspaceDir, SECTION_FILES["text-elements"]),
          this.snapshot.textElements
        );
        break;
      case "text-elements":
        this.snapshot.textElements = validated;
        break;
      case "style-settings":
        this.snapshot.styleSettings = validated;
        break;
      case "event-settings":
        this.snapshot.eventSettings = validated;
        break;
      case "connection-settings":
        this.snapshot.connectionSettings = validated;
        break;
      case "editor-state":
        this.snapshot.editorState = validated;
        break;
    }
    this.snapshot.manifest = {
      ...this.snapshot.manifest,
      schemaVersion: WORKSPACE_SCHEMA_VERSION,
      lastSavedAt: now,
      activeSessionDirty: false
    };
    this.atomicWriteJson(
      path3.join(this.paths.workspaceDir, SECTION_FILES[section]),
      validated
    );
    this.atomicWriteJson(
      path3.join(this.paths.workspaceDir, "manifest.json"),
      this.snapshot.manifest
    );
    this.maybeRunAutoBackup();
    return this.getSnapshot();
  }
  flushBatch(rawSections) {
    if (!isPlainObject(rawSections)) {
      throw new Error("Expected sections object in batch flush.");
    }
    const keys = [
      "app-settings",
      "overlay-settings",
      "alert-settings",
      "text-elements",
      "style-settings",
      "event-settings",
      "connection-settings",
      "editor-state"
    ];
    for (const key of keys) {
      if (rawSections[key] !== void 0) {
        this.updateSection(key, rawSections[key]);
      }
    }
    return this.getSnapshot();
  }
  saveDraft(editorKey, rawPayload) {
    if (!isPlainObject(rawPayload)) {
      throw new Error("Draft payload must be a JSON object.");
    }
    const serialized = JSON.stringify(rawPayload);
    if (serialized.length > 512 * 1024) {
      throw new Error("Draft payload exceeds safety limit.");
    }
    const draftPath = this.resolveSafeDraftFile(editorKey);
    const entry = {
      editorKey: editorKey.trim(),
      schemaVersion: WORKSPACE_SCHEMA_VERSION,
      dirty: true,
      savedAt: (/* @__PURE__ */ new Date()).toISOString(),
      payload: rawPayload
    };
    this.atomicWriteJson(draftPath, entry);
    return entry;
  }
  clearDraft(editorKey) {
    try {
      const draftPath = this.resolveSafeDraftFile(editorKey);
      if (fs3.existsSync(draftPath)) {
        fs3.unlinkSync(draftPath);
      }
      const bakPath = `${draftPath}.bak`;
      if (fs3.existsSync(bakPath)) {
        fs3.unlinkSync(bakPath);
      }
    } catch {
    }
  }
  getRecoverableDrafts() {
    let entries = [];
    try {
      entries = fs3.readdirSync(this.paths.draftsDir).filter((f) => f.endsWith(".json"));
    } catch {
      return [];
    }
    const drafts = [];
    for (const filename of entries) {
      const baseDir = path3.resolve(this.paths.draftsDir);
      const resolved = path3.resolve(baseDir, filename);
      if (!resolved.startsWith(baseDir + path3.sep)) continue;
      try {
        const parsed = JSON.parse(
          fs3.readFileSync(resolved, "utf8")
        );
        if (isPlainObject(parsed) && typeof parsed.editorKey === "string" && parsed.dirty === true && isPlainObject(parsed.payload)) {
          drafts.push({
            editorKey: parsed.editorKey,
            schemaVersion: typeof parsed.schemaVersion === "number" ? parsed.schemaVersion : WORKSPACE_SCHEMA_VERSION,
            dirty: true,
            savedAt: typeof parsed.savedAt === "string" ? parsed.savedAt : (/* @__PURE__ */ new Date()).toISOString(),
            payload: parsed.payload
          });
        }
      } catch {
      }
    }
    return drafts.sort((a, b) => b.savedAt.localeCompare(a.savedAt));
  }
  maybeRunAutoBackup() {
    const nowMs = Date.now();
    if (nowMs - this.lastAutoBackupAtMs < AUTO_BACKUP_MIN_INTERVAL_MS) {
      return;
    }
    this.lastAutoBackupAtMs = nowMs;
    try {
      this.createBackup("auto");
    } catch {
    }
  }
  createBackup(reason = "manual") {
    const now = /* @__PURE__ */ new Date();
    const stamp = now.toISOString().replace(/[:.]/g, "-").replace("T", "_").replace("Z", "");
    const suffix = crypto.randomUUID().slice(0, 4);
    const id = `oms-backup-${stamp}-${reason}-${suffix}`;
    const filename = `${id}.json`;
    const targetPath = this.resolveSafeBackupFile(filename);
    const envelope = {
      format: "oms-workspace-backup/1.0",
      schemaVersion: WORKSPACE_SCHEMA_VERSION,
      createdAt: now.toISOString(),
      reason,
      workspace: this.getSnapshot()
    };
    this.atomicWriteJson(targetPath, envelope);
    const stats = fs3.statSync(targetPath);
    this.snapshot.manifest.lastBackupAt = now.toISOString();
    this.atomicWriteJson(
      path3.join(this.paths.workspaceDir, "manifest.json"),
      this.snapshot.manifest
    );
    this.pruneOldBackups();
    return {
      id,
      filename,
      createdAt: now.toISOString(),
      reason,
      sizeBytes: stats.size,
      schemaVersion: WORKSPACE_SCHEMA_VERSION
    };
  }
  pruneOldBackups() {
    const list = this.listBackups();
    if (list.length <= MAX_BACKUPS) return;
    for (const stale of list.slice(MAX_BACKUPS)) {
      try {
        const target = this.resolveSafeBackupFile(stale.filename);
        if (fs3.existsSync(target)) fs3.unlinkSync(target);
        if (fs3.existsSync(`${target}.bak`)) fs3.unlinkSync(`${target}.bak`);
      } catch {
      }
    }
  }
  listBackups() {
    let files = [];
    try {
      files = fs3.readdirSync(this.paths.backupsDir).filter((f) => f.endsWith(".json"));
    } catch {
      return [];
    }
    const items = [];
    for (const filename of files) {
      const baseDir = path3.resolve(this.paths.backupsDir);
      const resolved = path3.resolve(baseDir, filename);
      if (!resolved.startsWith(baseDir + path3.sep)) continue;
      try {
        const stat = fs3.statSync(resolved);
        const raw = JSON.parse(fs3.readFileSync(resolved, "utf8"));
        if (!isPlainObject(raw)) continue;
        const reason = raw.reason === "auto" || raw.reason === "manual" || raw.reason === "pre-restore" || raw.reason === "shutdown" ? raw.reason : "manual";
        items.push({
          id: filename.replace(/\.json$/i, ""),
          filename,
          createdAt: typeof raw.createdAt === "string" ? raw.createdAt : stat.mtime.toISOString(),
          reason,
          sizeBytes: stat.size,
          schemaVersion: typeof raw.schemaVersion === "number" ? raw.schemaVersion : WORKSPACE_SCHEMA_VERSION
        });
      } catch {
      }
    }
    return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  restoreBackupById(backupId) {
    const filePath = this.resolveSafeBackupFile(backupId);
    if (!fs3.existsSync(filePath)) {
      throw new Error("Backup snapshot not found.");
    }
    const raw = JSON.parse(fs3.readFileSync(filePath, "utf8"));
    return this.restoreFromSnapshotPayload(raw);
  }
  restoreFromSnapshotPayload(rawInput) {
    if (!isPlainObject(rawInput)) {
      throw new Error("Invalid backup payload: expected JSON object.");
    }
    const candidate = isPlainObject(rawInput.workspace) ? rawInput.workspace : rawInput;
    if (!isPlainObject(candidate.overlaySettings) && !isPlainObject(candidate.alertSettings)) {
      throw new Error(
        "Invalid workspace backup: missing overlaySettings or alertSettings."
      );
    }
    try {
      this.createBackup("pre-restore");
    } catch {
    }
    const migrated = this.migrateSnapshot(candidate);
    migrated.manifest.lastSavedAt = (/* @__PURE__ */ new Date()).toISOString();
    migrated.manifest.activeSessionDirty = false;
    this.snapshot = migrated;
    this.writeAllSections(migrated);
    return this.getSnapshot();
  }
  resolveOverlayForRenderer(overlayId) {
    const cleanId = overlayId.trim();
    const instance = this.snapshot.overlaySettings.instances.find((i) => i.id === cleanId) ?? null;
    if (instance) {
      return {
        instance,
        alertFallback: instance.type !== "running-text" && instance.type !== "vertical-text-carousel" ? this.snapshot.alertSettings[instance.type] : null,
        textElements: this.snapshot.textElements[instance.id] ?? []
      };
    }
    if (cleanId.startsWith("oms-live-")) {
      const eventType = cleanId.replace("oms-live-", "");
      if (EVENT_TYPES.includes(eventType)) {
        const cfg = this.snapshot.alertSettings[eventType];
        const now = this.snapshot.manifest.lastSavedAt;
        return {
          instance: {
            id: cleanId,
            type: eventType,
            name: `${eventType} Overlay`,
            config: cfg,
            enabled: cfg.enabled,
            createdAt: now,
            updatedAt: now
          },
          alertFallback: cfg,
          textElements: this.snapshot.textElements[`alert:${eventType}`] ?? []
        };
      }
    }
    return { instance: null, alertFallback: null, textElements: [] };
  }
  getRealtimeSeedMessages() {
    const messages = [];
    const seenIds = /* @__PURE__ */ new Set();
    for (const inst of this.snapshot.overlaySettings.instances) {
      seenIds.add(inst.id);
      messages.push({
        type: "overlay-config-update",
        overlayId: inst.id,
        config: inst.config,
        enabled: inst.enabled,
        updatedAt: inst.updatedAt
      });
    }
    for (const eventType of EVENT_TYPES) {
      const liveChannel = `oms-live-${eventType}`;
      if (!seenIds.has(liveChannel)) {
        const cfg = this.snapshot.alertSettings[eventType];
        messages.push({
          type: "overlay-config-update",
          overlayId: liveChannel,
          config: cfg,
          enabled: cfg.enabled,
          updatedAt: this.snapshot.manifest.lastSavedAt
        });
      }
    }
    return messages;
  }
  setLastTikTokUsername(username) {
    const clean = username ? username.trim().replace(/^@+/, "").slice(0, 64) : null;
    if (this.snapshot.connectionSettings.lastTikTokUsername === clean) return;
    this.snapshot.connectionSettings = {
      ...this.snapshot.connectionSettings,
      lastTikTokUsername: clean || null
    };
    this.atomicWriteJson(
      path3.join(
        this.paths.workspaceDir,
        SECTION_FILES["connection-settings"]
      ),
      this.snapshot.connectionSettings
    );
  }
};

// server/styles/styleManager.ts
import crypto2 from "node:crypto";
import fs4 from "node:fs";
import path4 from "node:path";

// src/data/overlayStyles.ts
var FOLLOW_STYLES = [
  {
    id: "follow-minimal",
    name: "Minimal",
    eventType: "follow",
    description: "Clean borderless alert card with crisp sans-serif focus.",
    active: false,
    variant: "minimal",
    accentColor: "#E4E4E7",
    defaultBgColor: "#11131B"
  },
  {
    id: "follow-neon",
    name: "Neon",
    eventType: "follow",
    description: "Electric violet rim glow designed for dark live broadcasts.",
    active: true,
    variant: "neon",
    accentColor: "#7C5CFF",
    defaultBgColor: "#101223"
  },
  {
    id: "follow-gaming",
    name: "Gaming",
    eventType: "follow",
    description: "Sharp angled esports HUD alert with high-contrast accent.",
    active: false,
    variant: "gaming",
    accentColor: "#38BDF8",
    defaultBgColor: "#0B1320"
  },
  {
    id: "follow-elegant",
    name: "Elegant",
    eventType: "follow",
    description: "Refined warm gold hairline frame for chill & talk streams.",
    active: false,
    variant: "elegant",
    accentColor: "#F59E0B",
    defaultBgColor: "#151311"
  },
  {
    id: "follow-pop",
    name: "Pop",
    eventType: "follow",
    description: "Playful high-energy card with vivid magenta highlight.",
    active: false,
    variant: "pop",
    accentColor: "#EC4899",
    defaultBgColor: "#1D1020"
  }
];
var COMMENT_STYLES = [
  {
    id: "comment-minimal",
    name: "Minimal",
    eventType: "comment",
    description: "Unobtrusive single-line viewer message overlay.",
    active: false,
    variant: "minimal",
    accentColor: "#94A3B8",
    defaultBgColor: "#11131B"
  },
  {
    id: "comment-chat-bubble",
    name: "Chat Bubble",
    eventType: "comment",
    description: "Rounded speech-bubble card tailored for live chat highlights.",
    active: true,
    variant: "bubble",
    accentColor: "#38BDF8",
    defaultBgColor: "#0F172A"
  },
  {
    id: "comment-gaming",
    name: "Gaming",
    eventType: "comment",
    description: "Tactical comms banner with compact username header.",
    active: false,
    variant: "gaming",
    accentColor: "#22D3EE",
    defaultBgColor: "#0B141D"
  },
  {
    id: "comment-social",
    name: "Social",
    eventType: "comment",
    description: "Creator-style social reply card with crisp avatar slot.",
    active: false,
    variant: "social",
    accentColor: "#818CF8",
    defaultBgColor: "#131524"
  },
  {
    id: "comment-pop",
    name: "Pop",
    eventType: "comment",
    description: "Bright rounded message badge that pops over gameplay.",
    active: false,
    variant: "pop",
    accentColor: "#F472B6",
    defaultBgColor: "#1B1120"
  }
];
var GIFT_STYLES = [
  {
    id: "gift-celebration",
    name: "Celebration",
    eventType: "gift",
    description: "Festive gold-and-amber spotlight for live gift drops.",
    active: true,
    variant: "celebration",
    accentColor: "#FBBF24",
    defaultBgColor: "#1A140B"
  },
  {
    id: "gift-neon",
    name: "Neon Gift",
    eventType: "gift",
    description: "Glowing indigo and amber frame with bold gift counter.",
    active: false,
    variant: "neon",
    accentColor: "#A855F7",
    defaultBgColor: "#140F24"
  },
  {
    id: "gift-premium",
    name: "Premium",
    eventType: "gift",
    description: "Luxury dark satin card with subtle metallic sheen.",
    active: false,
    variant: "premium",
    accentColor: "#F59E0B",
    defaultBgColor: "#161412"
  },
  {
    id: "gift-explosion",
    name: "Explosion",
    eventType: "gift",
    description: "High-impact burst alert built for big combo gifts.",
    active: false,
    variant: "explosion",
    accentColor: "#FB7185",
    defaultBgColor: "#210E15"
  },
  {
    id: "gift-cute",
    name: "Cute",
    eventType: "gift",
    description: "Soft pastel-accented card for cozy and IRL creators.",
    active: false,
    variant: "cute",
    accentColor: "#F9A8D4",
    defaultBgColor: "#1F141E"
  }
];
var LIKE_STYLES = [
  {
    id: "like-floating-hearts",
    name: "Floating Hearts",
    eventType: "like",
    description: "Soft rising heart badge showing milestone like bursts.",
    active: true,
    variant: "hearts",
    accentColor: "#FB7185",
    defaultBgColor: "#1C1016"
  },
  {
    id: "like-heart-burst",
    name: "Heart Burst",
    eventType: "like",
    description: "Energetic crimson alert card for rapid tap streaks.",
    active: false,
    variant: "explosion",
    accentColor: "#F43F5E",
    defaultBgColor: "#1F0D14"
  },
  {
    id: "like-minimal",
    name: "Minimal",
    eventType: "like",
    description: "Subtle low-profile counter for clean studio layouts.",
    active: false,
    variant: "minimal",
    accentColor: "#FDA4AF",
    defaultBgColor: "#11131B"
  },
  {
    id: "like-neon-hearts",
    name: "Neon Hearts",
    eventType: "like",
    description: "Glowing rose-violet perimeter for high-contrast scenes.",
    active: false,
    variant: "neon",
    accentColor: "#EC4899",
    defaultBgColor: "#190F22"
  },
  {
    id: "like-cute",
    name: "Cute",
    eventType: "like",
    description: "Friendly rounded pill card with warm coral heart glow.",
    active: false,
    variant: "cute",
    accentColor: "#F472B6",
    defaultBgColor: "#1E131D"
  }
];
var SHARE_STYLES = [
  {
    id: "share-minimal",
    name: "Minimal Share",
    eventType: "share",
    description: "Quiet emerald-accented notification for stream shares.",
    active: false,
    variant: "minimal",
    accentColor: "#34D399",
    defaultBgColor: "#11131B"
  },
  {
    id: "share-social-pop",
    name: "Social Pop",
    eventType: "share",
    description: "Crisp social-feed inspired banner with share badge.",
    active: true,
    variant: "social",
    accentColor: "#10B981",
    defaultBgColor: "#0D1A16"
  },
  {
    id: "share-neon",
    name: "Neon Share",
    eventType: "share",
    description: "Electric mint and cyan outline for dark stream setups.",
    active: false,
    variant: "neon",
    accentColor: "#2DD4BF",
    defaultBgColor: "#0B191B"
  },
  {
    id: "share-gaming",
    name: "Gaming",
    eventType: "share",
    description: "Structured broadcast ticker highlighting sharer handle.",
    active: false,
    variant: "gaming",
    accentColor: "#38BDF8",
    defaultBgColor: "#0C1520"
  },
  {
    id: "share-clean",
    name: "Clean",
    eventType: "share",
    description: "Balanced studio card with subtle hairline border.",
    active: false,
    variant: "minimal",
    accentColor: "#A7F3D0",
    defaultBgColor: "#12151C"
  }
];
var SUBSCRIBE_STYLES = [
  {
    id: "subscribe-premium",
    name: "Premium",
    eventType: "subscribe",
    description: "Signature violet-gold subscriber banner with crisp emblem.",
    active: true,
    variant: "premium",
    accentColor: "#8B5CF6",
    defaultBgColor: "#151125"
  },
  {
    id: "subscribe-royal",
    name: "Royal",
    eventType: "subscribe",
    description: "Regal amber-trimmed crest for channel membership milestones.",
    active: false,
    variant: "royal",
    accentColor: "#F59E0B",
    defaultBgColor: "#1A150D"
  },
  {
    id: "subscribe-neon",
    name: "Neon",
    eventType: "subscribe",
    description: "Vibrant electric purple rim glow with bold typography.",
    active: false,
    variant: "neon",
    accentColor: "#7C5CFF",
    defaultBgColor: "#111024"
  },
  {
    id: "subscribe-gaming",
    name: "Gaming",
    eventType: "subscribe",
    description: "Pro-grade squad banner built for competitive streams.",
    active: false,
    variant: "gaming",
    accentColor: "#6366F1",
    defaultBgColor: "#0D1221"
  },
  {
    id: "subscribe-celebration",
    name: "Celebration",
    eventType: "subscribe",
    description: "High-visibility subscriber showcase with warm spotlight.",
    active: false,
    variant: "celebration",
    accentColor: "#EAB308",
    defaultBgColor: "#1B160B"
  }
];
var ALL_OVERLAY_STYLES = [
  ...FOLLOW_STYLES,
  ...COMMENT_STYLES,
  ...GIFT_STYLES,
  ...LIKE_STYLES,
  ...SHARE_STYLES,
  ...SUBSCRIBE_STYLES
];

// server/styles/styleManager.ts
var VALID_EVENT_TYPES = /* @__PURE__ */ new Set([
  "follow",
  "comment",
  "gift",
  "like",
  "share",
  "subscribe"
]);
var VALID_VARIANTS = /* @__PURE__ */ new Set([
  "minimal",
  "neon",
  "gaming",
  "elegant",
  "pop",
  "bubble",
  "social",
  "celebration",
  "premium",
  "explosion",
  "cute",
  "hearts",
  "royal"
]);
var ALLOWED_IMAGE_MIMES = /* @__PURE__ */ new Set([
  "image/png",
  "image/webp",
  "image/jpeg",
  "image/gif"
]);
var ALLOWED_PREVIEW_MIMES = /* @__PURE__ */ new Set([
  "image/png",
  "image/webp",
  "image/jpeg"
]);
var ALLOWED_AUDIO_MIMES = /* @__PURE__ */ new Set([
  "audio/mpeg",
  "audio/wav",
  "audio/ogg",
  "audio/webm"
]);
var FORBIDDEN_SCRIPT_PATTERN = /<\s*script|javascript:|vbscript:|data:text\/html|on\w+\s*=/i;
var HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;
var BASE64_PATTERN = /^[A-Za-z0-9+/=]+$/;
var SAFE_ID_PATTERN = /^[a-z0-9][a-z0-9_-]{1,62}$/;
var SAFE_FILENAME_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,60}$/;
function cleanText(raw, maxLen, fallback) {
  if (typeof raw !== "string") return fallback;
  const trimmed = raw.replace(/[\u0000-\u001F\u007F]/g, "").trim();
  if (!trimmed || FORBIDDEN_SCRIPT_PATTERN.test(trimmed)) return fallback;
  return trimmed.slice(0, maxLen);
}
function sanitizeSlug(raw, fallbackPrefix) {
  if (typeof raw === "string") {
    const normalized = raw.toLowerCase().trim().replace(/[^a-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 56);
    if (SAFE_ID_PATTERN.test(normalized)) {
      return normalized;
    }
  }
  const suffix = crypto2.randomUUID().replace(/-/g, "").slice(0, 8);
  return `${fallbackPrefix}-${suffix}`;
}
function validateBase64Asset(raw, allowedMimes, requireFilename) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return void 0;
  const obj = raw;
  const mimeType = typeof obj.mimeType === "string" ? obj.mimeType.trim().toLowerCase() : "";
  if (!allowedMimes.has(mimeType)) {
    throw new Error(`Unsupported or unsafe asset MIME type: ${mimeType || "unknown"}`);
  }
  const dataBase64 = typeof obj.dataBase64 === "string" ? obj.dataBase64.replace(/\s+/g, "") : "";
  if (!dataBase64 || dataBase64.length > 14e5 || !BASE64_PATTERN.test(dataBase64)) {
    throw new Error("Invalid or oversized base64 asset data.");
  }
  const rawFilename = typeof obj.filename === "string" ? obj.filename.trim() : "asset";
  if (requireFilename && !SAFE_FILENAME_PATTERN.test(rawFilename)) {
    throw new Error("Invalid asset filename.");
  }
  return {
    filename: SAFE_FILENAME_PATTERN.test(rawFilename) ? rawFilename : "asset",
    mimeType,
    dataBase64
  };
}
function validateOmsStylePackage(rawInput) {
  if (!rawInput || typeof rawInput !== "object" || Array.isArray(rawInput)) {
    throw new Error("Invalid .omsstyle file: expected JSON object.");
  }
  const serializedCheck = JSON.stringify(rawInput);
  if (serializedCheck.length > 2 * 1024 * 1024) {
    throw new Error(".omsstyle package exceeds 2 MB safety limit.");
  }
  if (FORBIDDEN_SCRIPT_PATTERN.test(serializedCheck)) {
    throw new Error(
      "Rejected .omsstyle package: scripts or executable payloads are not allowed."
    );
  }
  const input = rawInput;
  const manifestRaw = input.manifest && typeof input.manifest === "object" ? input.manifest : {};
  const configRaw = input.config && typeof input.config === "object" ? input.config : {};
  const eventTypeRaw = manifestRaw.eventType;
  if (typeof eventTypeRaw !== "string" || !VALID_EVENT_TYPES.has(eventTypeRaw)) {
    throw new Error("Invalid .omsstyle manifest: missing or invalid eventType.");
  }
  const eventType = eventTypeRaw;
  const variantRaw = typeof configRaw.variant === "string" && VALID_VARIANTS.has(configRaw.variant) ? configRaw.variant : "neon";
  const accentColor = typeof configRaw.accentColor === "string" && HEX_COLOR_PATTERN.test(configRaw.accentColor) ? configRaw.accentColor : "#7C5CFF";
  const defaultBgColor = typeof configRaw.defaultBgColor === "string" && HEX_COLOR_PATTERN.test(configRaw.defaultBgColor) ? configRaw.defaultBgColor : "#11131B";
  let preview;
  if (input.preview !== void 0) {
    const validatedPreview = validateBase64Asset(
      input.preview,
      ALLOWED_PREVIEW_MIMES,
      false
    );
    if (validatedPreview) {
      preview = {
        mimeType: validatedPreview.mimeType,
        dataBase64: validatedPreview.dataBase64
      };
    }
  }
  let assets;
  if (input.assets && typeof input.assets === "object" && !Array.isArray(input.assets)) {
    const rawAssets = input.assets;
    const imageAsset = rawAssets.image ? validateBase64Asset(rawAssets.image, ALLOWED_IMAGE_MIMES, true) : void 0;
    const audioAsset = rawAssets.audio ? validateBase64Asset(rawAssets.audio, ALLOWED_AUDIO_MIMES, true) : void 0;
    if (imageAsset || audioAsset) {
      assets = {
        ...imageAsset ? { image: imageAsset } : {},
        ...audioAsset ? { audio: audioAsset } : {}
      };
    }
  }
  const manifest = {
    id: sanitizeSlug(manifestRaw.id, "style"),
    name: cleanText(manifestRaw.name, 60, "Custom Style"),
    version: cleanText(manifestRaw.version, 20, "1.0.0"),
    author: cleanText(manifestRaw.author, 60, "OMS Creator"),
    eventType,
    description: cleanText(
      manifestRaw.description,
      240,
      "Custom Oh My Stream overlay style package."
    ),
    createdAt: typeof manifestRaw.createdAt === "string" && !Number.isNaN(Date.parse(manifestRaw.createdAt)) ? manifestRaw.createdAt : (/* @__PURE__ */ new Date()).toISOString()
  };
  const typographyRaw = configRaw.typography && typeof configRaw.typography === "object" ? configRaw.typography : void 0;
  const backgroundRaw = configRaw.background && typeof configRaw.background === "object" ? configRaw.background : void 0;
  const animationRaw = configRaw.animation && typeof configRaw.animation === "object" ? configRaw.animation : void 0;
  return {
    format: "omsstyle/1.0",
    manifest,
    config: {
      variant: variantRaw,
      accentColor,
      defaultBgColor,
      ...typographyRaw ? {
        typography: {
          fontFamily: cleanText(typographyRaw.fontFamily, 40, "Plus Jakarta Sans"),
          fontSize: typeof typographyRaw.fontSize === "number" ? Math.max(12, Math.min(120, Math.round(typographyRaw.fontSize))) : 26,
          fontWeight: cleanText(typographyRaw.fontWeight, 20, "Bold"),
          color: typeof typographyRaw.color === "string" && HEX_COLOR_PATTERN.test(typographyRaw.color) ? typographyRaw.color : "#FFFFFF"
        }
      } : {},
      ...backgroundRaw ? {
        background: {
          enabled: typeof backgroundRaw.enabled === "boolean" ? backgroundRaw.enabled : true,
          color: typeof backgroundRaw.color === "string" && HEX_COLOR_PATTERN.test(backgroundRaw.color) ? backgroundRaw.color : defaultBgColor,
          opacity: typeof backgroundRaw.opacity === "number" ? Math.max(0, Math.min(100, Math.round(backgroundRaw.opacity))) : 90
        }
      } : {},
      ...animationRaw ? {
        animation: {
          entrance: cleanText(animationRaw.entrance, 30, "Slide Up"),
          exit: cleanText(animationRaw.exit, 30, "Fade"),
          duration: typeof animationRaw.duration === "number" ? Math.max(1, Math.min(15, Math.round(animationRaw.duration))) : 5
        }
      } : {}
    },
    ...preview ? { preview } : {},
    ...assets ? { assets } : {}
  };
}
var OmsStyleManager = class {
  constructor(appRoot2, userStylesDir) {
    this.migrated = false;
    this.stylesDir = path4.join(appRoot2, "styles");
    this.legacyCustomDir = path4.join(this.stylesDir, "custom");
    this.legacyImportedDir = path4.join(this.stylesDir, "imported");
    this.userStylesDir = userStylesDir ? path4.resolve(userStylesDir) : this.stylesDir;
    this.buckets = {
      "built-in": path4.join(this.stylesDir, "built-in"),
      custom: path4.join(this.userStylesDir, "custom"),
      imported: path4.join(this.userStylesDir, "imported")
    };
  }
  migrateLegacyBucket(sourceDir, targetDir) {
    if (path4.resolve(sourceDir) === path4.resolve(targetDir)) return;
    if (!fs4.existsSync(sourceDir)) return;
    let files = [];
    try {
      files = fs4.readdirSync(sourceDir).filter((f) => f.endsWith(".omsstyle"));
    } catch {
      return;
    }
    for (const filename of files) {
      const srcPath = path4.join(sourceDir, filename);
      const destPath = path4.join(targetDir, filename);
      if (!fs4.existsSync(destPath)) {
        try {
          fs4.copyFileSync(srcPath, destPath);
        } catch {
        }
      }
    }
  }
  ensureDirectories() {
    for (const dir of Object.values(this.buckets)) {
      fs4.mkdirSync(dir, { recursive: true });
    }
    if (!this.migrated) {
      this.migrated = true;
      this.migrateLegacyBucket(this.legacyCustomDir, this.buckets.custom);
      this.migrateLegacyBucket(this.legacyImportedDir, this.buckets.imported);
    }
  }
  resolveSafeBucketFile(bucket, styleId) {
    if (!SAFE_ID_PATTERN.test(styleId)) {
      throw new Error("Invalid style ID.");
    }
    const baseDir = path4.resolve(this.buckets[bucket]);
    const targetPath = path4.resolve(baseDir, `${styleId}.omsstyle`);
    if (!targetPath.startsWith(baseDir + path4.sep)) {
      throw new Error("Invalid style file path.");
    }
    return targetPath;
  }
  readBucketPackages(bucket) {
    this.ensureDirectories();
    const dir = this.buckets[bucket];
    let entries = [];
    try {
      entries = fs4.readdirSync(dir).filter((f) => f.endsWith(".omsstyle"));
    } catch {
      return [];
    }
    const items = [];
    for (const filename of entries) {
      const baseDir = path4.resolve(dir);
      const resolved = path4.resolve(baseDir, filename);
      if (!resolved.startsWith(baseDir + path4.sep)) continue;
      try {
        const raw = fs4.readFileSync(resolved, "utf8");
        const parsed = validateOmsStylePackage(JSON.parse(raw));
        items.push({ bucket, package: parsed, filename });
      } catch {
      }
    }
    return items;
  }
  listAll() {
    const builtInFromDisk = this.readBucketPackages("built-in");
    const diskIds = new Set(builtInFromDisk.map((item) => item.package.manifest.id));
    const builtInFromCode = ALL_OVERLAY_STYLES.filter(
      (s) => !diskIds.has(s.id)
    ).map((style) => ({
      bucket: "built-in",
      package: {
        format: "omsstyle/1.0",
        manifest: {
          id: style.id,
          name: style.name,
          version: "1.0.0",
          author: "Oh My Stream",
          eventType: style.eventType,
          description: style.description,
          createdAt: "2026-01-01T00:00:00.000Z"
        },
        config: {
          variant: style.variant,
          accentColor: style.accentColor,
          defaultBgColor: style.defaultBgColor
        }
      }
    }));
    return {
      builtIn: [...builtInFromDisk, ...builtInFromCode],
      custom: this.readBucketPackages("custom"),
      imported: this.readBucketPackages("imported")
    };
  }
  saveCustomStyle(rawPackage) {
    this.ensureDirectories();
    const validated = validateOmsStylePackage(rawPackage);
    const targetPath = this.resolveSafeBucketFile("custom", validated.manifest.id);
    fs4.writeFileSync(
      targetPath,
      JSON.stringify(validated, null, 2) + "\n",
      "utf8"
    );
    return {
      bucket: "custom",
      package: validated,
      filename: path4.basename(targetPath)
    };
  }
  importStyle(rawPackage) {
    this.ensureDirectories();
    const validated = validateOmsStylePackage(rawPackage);
    const targetPath = this.resolveSafeBucketFile("imported", validated.manifest.id);
    fs4.writeFileSync(
      targetPath,
      JSON.stringify(validated, null, 2) + "\n",
      "utf8"
    );
    return {
      bucket: "imported",
      package: validated,
      filename: path4.basename(targetPath)
    };
  }
  exportStyleById(styleId) {
    if (!SAFE_ID_PATTERN.test(styleId)) return null;
    const all = this.listAll();
    const combined = [...all.custom, ...all.imported, ...all.builtIn];
    const match2 = combined.find((item) => item.package.manifest.id === styleId);
    return match2 ? match2.package : null;
  }
  deleteStyle(bucket, styleId) {
    const targetPath = this.resolveSafeBucketFile(bucket, styleId);
    if (!fs4.existsSync(targetPath)) {
      return false;
    }
    fs4.unlinkSync(targetPath);
    return true;
  }
};

// server/tiktok/TikTokConnector.ts
import { UserNotFound, UserOffline } from "tiklive/core";

// server/tiktok/TikLiveAdapter.ts
import * as Cause from "effect/Cause";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Fiber from "effect/Fiber";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Ref from "effect/Ref";
import * as Stream from "effect/Stream";
import * as Cookies from "effect/http/Cookies";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as HttpClient from "effect/http/HttpClient";
import {
  LiveConnection,
  TikTokRequestError,
  TikTokWeb
} from "tiklive/core";
var TTWID_RETRY_DELAYS_MS = [1e3, 2e3, 4e3, 8e3];
var MAX_TTWID_ATTEMPTS = TTWID_RETRY_DELAYS_MS.length;
var TIKTOK_LIVE_BOOTSTRAP_URL = "https://www.tiktok.com/live";
function isMissingTtwidError(err) {
  return err.message.includes("ttwid") || err.status === 200 || err.rateLimited === true;
}
function createResilientTikTokWebLayer() {
  return Layer.effect(
    TikTokWeb.TikTokWeb,
    Effect.gen(function* () {
      const httpClient = yield* HttpClient.HttpClient;
      const base = yield* TikTokWeb.make();
      const cachedTtwid = yield* Ref.make(Option.none());
      const bootstrapInFlight = yield* Ref.make(false);
      const fetchLivePageTtwid = httpClient.get(TIKTOK_LIVE_BOOTSTRAP_URL, {
        headers: {
          "User-Agent": base.userAgent,
          Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
          "Accept-Language": "en-US,en;q=0.9",
          Referer: "https://www.tiktok.com/"
        }
      }).pipe(
        Effect.mapError(
          (cause) => new TikTokRequestError({
            message: `Failed to load tiktok.com/live: ${cause.message}`
          })
        ),
        Effect.flatMap(
          (res) => Option.match(Cookies.getValue(res.cookies, "ttwid"), {
            onNone: () => Effect.fail(
              new TikTokRequestError({
                message: `TikTok did not issue a ttwid cookie (HTTP ${res.status})`,
                status: res.status,
                rateLimited: res.status === 429
              })
            ),
            onSome: (ttwid) => Effect.succeed(ttwid)
          })
        )
      );
      const attemptBootstrapTtwid = (attempt) => attempt === 1 ? base.getTtwid({ refresh: true }) : fetchLivePageTtwid.pipe(
        Effect.catch(() => base.getTtwid({ refresh: true }))
      );
      const getTtwidWithRetry = (opts) => Effect.gen(function* () {
        const existing = yield* Ref.get(cachedTtwid);
        if (Option.isSome(existing) && !opts?.refresh) {
          console.log("[TIKTOK] Connecting WebSocket...");
          return existing.value;
        }
        const alreadyRunning = yield* Ref.getAndSet(bootstrapInFlight, true);
        if (alreadyRunning) {
          yield* Effect.sleep(Duration.millis(250));
          const settled = yield* Ref.get(cachedTtwid);
          if (Option.isSome(settled)) {
            console.log("[TIKTOK] Connecting WebSocket...");
            return settled.value;
          }
        }
        return yield* Effect.gen(function* () {
          console.log("[TIKTOK] Bootstrapping TikTok session...");
          let lastError = null;
          for (let attempt = 1; attempt <= MAX_TTWID_ATTEMPTS; attempt++) {
            const result2 = yield* attemptBootstrapTtwid(attempt).pipe(
              Effect.result
            );
            if (result2._tag === "Success") {
              yield* Ref.set(cachedTtwid, Option.some(result2.success));
              console.log("[TIKTOK] ttwid acquired.");
              console.log("[TIKTOK] Connecting WebSocket...");
              return result2.success;
            }
            lastError = result2.failure;
            if (!isMissingTtwidError(lastError) || attempt >= MAX_TTWID_ATTEMPTS) {
              break;
            }
            const delayMs = TTWID_RETRY_DELAYS_MS[attempt - 1];
            console.log(
              `[TIKTOK] ttwid not issued by TikTok, retrying... (attempt ${attempt}/${MAX_TTWID_ATTEMPTS}, wait ${Math.round(delayMs / 1e3)}s)`
            );
            yield* Effect.sleep(Duration.millis(delayMs));
          }
          return yield* Effect.fail(
            lastError ?? new TikTokRequestError({
              message: "TikTok did not issue a ttwid cookie"
            })
          );
        }).pipe(
          Effect.ensuring(Ref.set(bootstrapInFlight, false))
        );
      });
      return TikTokWeb.TikTokWeb.of({
        ...base,
        getTtwid: getTtwidWithRetry
      });
    })
  ).pipe(Layer.provide(FetchHttpClient.layer));
}
var sharedLiveLayer = Layer.mergeAll(
  createResilientTikTokWebLayer(),
  LiveConnection.layerWebSocketGlobal
);
function startTikLiveStream(username, callbacks) {
  let stopped = false;
  let settled = false;
  let sawNetworkDisconnect = false;
  const connectOptions = {
    includeHistory: false,
    reconnect: false,
    connectTimeout: Duration.seconds(25)
  };
  console.log(`[TIKLIVE] Starting stream for @${username}`, {
    username,
    includeHistory: connectOptions.includeHistory,
    reconnect: connectOptions.reconnect
  });
  const handleEvent = (event) => {
    if (stopped) return;
    switch (event._tag) {
      case "Connected": {
        const isLive = event.room ? event.room.isLive : true;
        callbacks.onConnected({
          roomId: event.roomId,
          isLive,
          wsHost: event.wsHost
        });
        break;
      }
      case "Event": {
        const liveEvent = event.event;
        if (liveEvent.type === "gift" || liveEvent.type === "chat" || liveEvent.type === "follow" || liveEvent.type === "like" || liveEvent.type === "share" || liveEvent.type === "subscribe") {
          callbacks.onLiveEvent?.(liveEvent);
          if (liveEvent.type === "gift") {
            callbacks.onGift?.(liveEvent);
          }
        }
        break;
      }
      case "Disconnected": {
        if (event.reason === "streamEnd" || event.reason === "offline") {
          settled = true;
          callbacks.onStreamEnd(event.reason);
        } else {
          sawNetworkDisconnect = true;
          callbacks.onDisconnected(event.detail);
        }
        break;
      }
      case "Raw":
        break;
    }
  };
  const program = LiveConnection.connect(username, connectOptions).pipe(
    Stream.runForEach(
      (event) => Effect.sync(() => {
        handleEvent(event);
      })
    ),
    Effect.provide(sharedLiveLayer),
    Effect.onExit(
      (exit) => Effect.sync(() => {
        if (stopped || settled) return;
        settled = true;
        if (Exit.isSuccess(exit)) {
          callbacks.onStreamEnd("streamEnd");
          return;
        }
        if (Cause.hasInterruptsOnly(exit.cause)) {
          return;
        }
        const squashed = Cause.squash(exit.cause);
        if (sawNetworkDisconnect && squashed && typeof squashed === "object" && "_tag" in squashed && squashed._tag === "ReconnectFailed") {
          return;
        }
        callbacks.onError(squashed);
      })
    ),
    Effect.ignore
  );
  const fiber = Effect.runFork(program);
  return {
    stop: async () => {
      if (stopped) return;
      stopped = true;
      settled = true;
      try {
        await Effect.runPromise(Fiber.interrupt(fiber));
      } catch {
      }
    }
  };
}

// server/tiktok/TikTokEventNormalizer.ts
import crypto3 from "node:crypto";
var USERNAME_PATTERN = /^[a-zA-Z0-9._]{1,32}$/;
function normalizeTikTokUsername(rawInput) {
  const trimmed = rawInput.trim().replace(/^@+/, "");
  if (!trimmed || !USERNAME_PATTERN.test(trimmed)) {
    throw new Error(
      "Invalid TikTok username. Use only letters, numbers, underscores, or periods."
    );
  }
  return trimmed;
}
function asRecord(val) {
  return val && typeof val === "object" ? val : {};
}
function pickString(...values) {
  for (const val of values) {
    if (typeof val === "string" && val.trim().length > 0) {
      return val.trim();
    }
  }
  return null;
}
function pickNumber(...values) {
  for (const val of values) {
    if (typeof val === "number" && Number.isFinite(val) && val > 0) {
      return val;
    }
  }
  return null;
}
function extractUsername(msg) {
  const user = asRecord(msg.user);
  const rawUsername = pickString(
    user.uniqueId,
    msg.uniqueId,
    user.nickname,
    msg.nickname,
    msg.username
  ) ?? "unknown_user";
  return rawUsername.replace(/^@+/, "");
}
function extractEventId(type, msg, suffix) {
  const common = asRecord(msg.common);
  const eventMeta = asRecord(msg.event);
  const rawMsgId = pickString(
    common.msgId,
    eventMeta.msgId,
    msg.msgId,
    msg.id
  );
  if (rawMsgId) {
    return suffix !== void 0 ? `evt_${type}_${rawMsgId}_${suffix}` : `evt_${type}_${rawMsgId}`;
  }
  const uniqueSuffix = crypto3.randomUUID().replace(/-/g, "").slice(0, 8);
  return `evt_${type}_${uniqueSuffix}`;
}
function shouldEmitGiftEvent(raw) {
  const msg = asRecord(raw);
  if (typeof msg.streaking === "boolean") {
    return !msg.streaking;
  }
  const gift = asRecord(msg.gift);
  const giftDetails = asRecord(msg.giftDetails);
  const extendedGiftInfo = asRecord(msg.extendedGiftInfo);
  const giftType = pickNumber(gift.type, giftDetails.giftType, extendedGiftInfo.type, msg.giftType) ?? 0;
  if (giftType === 1 && msg.repeatEnd !== void 0) {
    return msg.repeatEnd === true || msg.repeatEnd === 1;
  }
  return true;
}
function normalizeGiftEvent(raw, source = "tiktok", targetOverlayId) {
  const msg = asRecord(raw);
  const gift = asRecord(msg.gift);
  const giftDetails = asRecord(msg.giftDetails);
  const extendedGiftInfo = asRecord(msg.extendedGiftInfo);
  const username = extractUsername(msg);
  const giftName = pickString(
    extendedGiftInfo.name,
    gift.name,
    giftDetails.giftName,
    msg.giftName
  ) ?? "Gift";
  const quantity = pickNumber(msg.repeatCount, msg.comboCount, msg.quantity) ?? 1;
  return {
    id: extractEventId("gift", msg, quantity),
    type: "gift",
    username,
    giftName,
    quantity,
    timestamp: Date.now(),
    source,
    ...targetOverlayId ? { targetOverlayId } : {}
  };
}
function normalizeCommentEvent(raw, source = "tiktok", targetOverlayId) {
  const msg = asRecord(raw);
  const comment = pickString(msg.comment, msg.message, msg.text);
  if (!comment) return null;
  return {
    id: extractEventId("comment", msg),
    type: "comment",
    username: extractUsername(msg),
    comment,
    timestamp: Date.now(),
    source,
    ...targetOverlayId ? { targetOverlayId } : {}
  };
}
function normalizeFollowEvent(raw, source = "tiktok", targetOverlayId) {
  const msg = asRecord(raw);
  return {
    id: extractEventId("follow", msg),
    type: "follow",
    username: extractUsername(msg),
    timestamp: Date.now(),
    source,
    ...targetOverlayId ? { targetOverlayId } : {}
  };
}
function normalizeLikeEvent(raw, source = "tiktok", targetOverlayId) {
  const msg = asRecord(raw);
  const count = pickNumber(msg.likeCount, msg.count) ?? 1;
  return {
    id: extractEventId("like", msg, count),
    type: "like",
    username: extractUsername(msg),
    count,
    timestamp: Date.now(),
    source,
    ...targetOverlayId ? { targetOverlayId } : {}
  };
}
function normalizeShareEvent(raw, source = "tiktok", targetOverlayId) {
  const msg = asRecord(raw);
  return {
    id: extractEventId("share", msg),
    type: "share",
    username: extractUsername(msg),
    timestamp: Date.now(),
    source,
    ...targetOverlayId ? { targetOverlayId } : {}
  };
}
function normalizeSubscribeEvent(raw, source = "tiktok", targetOverlayId) {
  const msg = asRecord(raw);
  const subMonth = pickNumber(msg.subMonth, msg.months) ?? 1;
  return {
    id: extractEventId("subscribe", msg, subMonth),
    type: "subscribe",
    username: extractUsername(msg),
    subMonth,
    timestamp: Date.now(),
    source,
    ...targetOverlayId ? { targetOverlayId } : {}
  };
}
function normalizeTikLiveEvent(raw, source = "tiktok", targetOverlayId) {
  const msg = asRecord(raw);
  const rawType = typeof msg.type === "string" ? msg.type : "";
  switch (rawType) {
    case "gift":
      if (!shouldEmitGiftEvent(raw)) return null;
      return normalizeGiftEvent(raw, source, targetOverlayId);
    case "chat":
    case "comment":
      return normalizeCommentEvent(raw, source, targetOverlayId);
    case "follow":
      return normalizeFollowEvent(raw, source, targetOverlayId);
    case "like":
      return normalizeLikeEvent(raw, source, targetOverlayId);
    case "share":
      return normalizeShareEvent(raw, source, targetOverlayId);
    case "subscribe":
      return normalizeSubscribeEvent(raw, source, targetOverlayId);
    default:
      return null;
  }
}

// server/tiktok/TikTokConnector.ts
var RECONNECT_DELAYS_MS = [1e3, 2e3, 5e3, 1e4];
var SENSITIVE_KEY_REGEX = /cookie|set-cookie|session|token|oauth|api[_-]?key|secret|password|auth|credential|sid|ttwid|mstoken|x-tt-/i;
var SKIPPED_INTERNAL_KEYS = /* @__PURE__ */ new Set([
  "request",
  "req",
  "res",
  "socket",
  "agent",
  "client",
  "_httpMessage"
]);
function redactSensitiveText(text) {
  return text.replace(/Bearer\s+[A-Za-z0-9._~+/=-]+/gi, "Bearer [REDACTED]").replace(
    /\b(sessionid|session_id|session|ttwid|msToken|api_key|apikey|apiKey|access_token|oauth_token|token|cookie|authorization|secret|password)\s*([=:])\s*([^\s&;,)'"]+)/gi,
    "$1$2[REDACTED]"
  );
}
function redactSensitiveValue(value, depth = 0, seen = /* @__PURE__ */ new WeakSet()) {
  if (typeof value === "string") {
    return redactSensitiveText(value);
  }
  if (value === null || value === void 0 || typeof value === "number" || typeof value === "boolean") {
    return value;
  }
  if (typeof value !== "object") {
    return String(value);
  }
  if (depth >= 4) {
    return "[MaxDepth]";
  }
  if (seen.has(value)) {
    return "[Circular]";
  }
  seen.add(value);
  if (Array.isArray(value)) {
    return value.slice(0, 20).map((item) => redactSensitiveValue(item, depth + 1, seen));
  }
  const out = {};
  if (value instanceof Error) {
    out.name = value.name;
    out.message = redactSensitiveText(value.message);
    if (value.stack) {
      out.stack = redactSensitiveText(value.stack);
    }
    const errWithCause = value;
    if (errWithCause.cause !== void 0) {
      out.cause = redactSensitiveValue(errWithCause.cause, depth + 1, seen);
    }
  }
  const record = value;
  for (const key of Object.keys(record)) {
    if (SKIPPED_INTERNAL_KEYS.has(key)) {
      continue;
    }
    if (SENSITIVE_KEY_REGEX.test(key)) {
      out[key] = "[REDACTED]";
      continue;
    }
    out[key] = redactSensitiveValue(record[key], depth + 1, seen);
  }
  return out;
}
function redactSensitiveError(err) {
  return redactSensitiveValue(err);
}
function hasErrorTag(err, tag) {
  if (!err || typeof err !== "object") return false;
  const record = err;
  return record._tag === tag;
}
function sanitizeConnectionError(err) {
  if (err instanceof UserOffline || hasErrorTag(err, "UserOffline")) {
    return {
      status: "Offline",
      message: "Creator is not live."
    };
  }
  if (err instanceof UserNotFound || hasErrorTag(err, "UserNotFound")) {
    return {
      status: "Error",
      message: "Invalid TikTok username."
    };
  }
  if (err && typeof err === "object") {
    const record = err;
    if (record.exception instanceof UserOffline || hasErrorTag(record.exception, "UserOffline")) {
      return {
        status: "Offline",
        message: "Creator is not live."
      };
    }
    if (record.exception instanceof UserNotFound || hasErrorTag(record.exception, "UserNotFound")) {
      return {
        status: "Error",
        message: "Invalid TikTok username."
      };
    }
  }
  let rawMsg = "";
  if (err instanceof Error) {
    rawMsg = err.message;
  } else if (err && typeof err === "object") {
    const record = err;
    if (record.exception instanceof Error && record.exception.message) {
      rawMsg = record.info ? `${String(record.info)}: ${record.exception.message}` : record.exception.message;
    } else if (typeof record.message === "string" && record.message) {
      rawMsg = record.message;
    } else if (typeof record.info === "string" && record.info) {
      rawMsg = record.info;
    } else {
      rawMsg = String(err);
    }
  } else {
    rawMsg = String(err ?? "");
  }
  const msg = redactSensitiveText(rawMsg).trim();
  return {
    status: "Error",
    message: msg || "Unable to connect to TikTok LIVE."
  };
}
var TikTokLiveService = class {
  constructor(eventBus, enabled = true) {
    this.activeStream = null;
    this.statusListeners = /* @__PURE__ */ new Set();
    this.reconnectTimer = null;
    this.reconnectAttempt = 0;
    this.manualDisconnect = false;
    this.connectionSeq = 0;
    this.pendingInitialResolve = null;
    this.eventBus = eventBus;
    this.state = {
      status: "Disconnected",
      username: null,
      connectedAt: null,
      error: null,
      enabled
    };
  }
  getStatus() {
    return this.state.status;
  }
  getState() {
    return { ...this.state };
  }
  onStatusChange(listener) {
    this.statusListeners.add(listener);
    listener(this.getState());
    return () => {
      this.statusListeners.delete(listener);
    };
  }
  setState(patch) {
    this.state = { ...this.state, ...patch };
    const snapshot = this.getState();
    for (const listener of this.statusListeners) {
      listener(snapshot);
    }
  }
  clearReconnectTimer() {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }
  resolvePendingInitial() {
    if (this.pendingInitialResolve) {
      const resolve = this.pendingInitialResolve;
      this.pendingInitialResolve = null;
      resolve(this.getState());
    }
  }
  async teardownCurrentConnection() {
    this.resolvePendingInitial();
    if (this.activeStream) {
      const target = this.activeStream;
      this.activeStream = null;
      try {
        await target.stop();
      } catch {
      }
    }
  }
  async connect(rawUsername) {
    if (!this.state.enabled) {
      this.setState({
        status: "Error",
        error: "TikTok Connector is disabled in server configuration."
      });
      return this.getState();
    }
    let username;
    try {
      username = normalizeTikTokUsername(rawUsername);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Invalid TikTok username.";
      console.error("[TIKTOK] Invalid TikTok username.");
      this.setState({
        status: "Error",
        error: msg
      });
      return this.getState();
    }
    this.manualDisconnect = false;
    this.clearReconnectTimer();
    this.reconnectAttempt = 0;
    return this.openConnection(username);
  }
  async openConnection(username) {
    const currentSeq = ++this.connectionSeq;
    await this.teardownCurrentConnection();
    if (currentSeq !== this.connectionSeq || this.manualDisconnect) {
      return this.getState();
    }
    console.log(`[TIKTOK] Connecting to @${username}...`);
    this.setState({
      status: "Connecting",
      username,
      error: null,
      connectedAt: null
    });
    const initialAttemptPromise = new Promise(
      (resolve) => {
        this.pendingInitialResolve = resolve;
      }
    );
    const resolveInitialForSeq = () => {
      if (currentSeq === this.connectionSeq) {
        this.resolvePendingInitial();
      }
    };
    const handle = startTikLiveStream(username, {
      onConnected: ({ isLive }) => {
        if (currentSeq !== this.connectionSeq || this.manualDisconnect) return;
        this.reconnectAttempt = 0;
        const now = (/* @__PURE__ */ new Date()).toISOString();
        console.log("[TIKTOK] Connected.");
        if (isLive) {
          console.log("[TIKTOK] LIVE detected");
        }
        this.setState({
          status: isLive ? "LIVE" : "Connected",
          username,
          connectedAt: now,
          error: null
        });
        resolveInitialForSeq();
      },
      onLiveEvent: (rawEvent) => {
        if (currentSeq !== this.connectionSeq || this.manualDisconnect) return;
        const normalized = normalizeTikLiveEvent(
          rawEvent,
          "tiktok"
        );
        if (!normalized) return;
        const emitted = this.eventBus.emit(normalized);
        if (!emitted) return;
        switch (normalized.type) {
          case "gift":
            console.log(
              `[TIKTOK EVENT] gift from @${normalized.username}: ${normalized.giftName} x${normalized.quantity}`
            );
            break;
          case "comment":
            console.log(
              `[TIKTOK EVENT] comment from @${normalized.username}: "${normalized.comment.slice(0, 60)}"`
            );
            break;
          case "like":
            console.log(
              `[TIKTOK EVENT] like from @${normalized.username} (+${normalized.count})`
            );
            break;
          case "follow":
          case "share":
          case "subscribe":
            console.log(
              `[TIKTOK EVENT] ${normalized.type} from @${normalized.username}`
            );
            break;
        }
      },
      onStreamEnd: () => {
        if (currentSeq !== this.connectionSeq) return;
        console.log("[TIKTOK] Creator is not live.");
        this.manualDisconnect = true;
        this.clearReconnectTimer();
        this.activeStream = null;
        this.setState({
          status: "Offline",
          error: "Creator is not live.",
          connectedAt: null
        });
        resolveInitialForSeq();
      },
      onDisconnected: () => {
        if (currentSeq !== this.connectionSeq) return;
        console.log("[TIKTOK] Disconnected");
        const wasActive = this.state.status === "LIVE" || this.state.status === "Connected";
        this.activeStream = null;
        if (this.manualDisconnect) {
          this.setState({
            status: "Disconnected",
            connectedAt: null,
            error: null
          });
          resolveInitialForSeq();
          return;
        }
        this.setState({
          status: "Disconnected",
          connectedAt: null
        });
        resolveInitialForSeq();
        if (wasActive && this.state.username) {
          this.scheduleReconnect(this.state.username);
        }
      },
      onError: (err) => {
        if (currentSeq !== this.connectionSeq || this.manualDisconnect) return;
        const sanitized = sanitizeConnectionError(err);
        if (sanitized.status === "Offline") {
          console.log("[TIKTOK] Creator is not live.");
        } else if (sanitized.message === "Invalid TikTok username.") {
          console.error("[TIKTOK] Invalid TikTok username.");
        } else {
          console.error(
            "[TIKTOK] Connection error:",
            redactSensitiveError(err)
          );
          console.error(`[TIKTOK] ${sanitized.message}`);
        }
        this.activeStream = null;
        this.setState({
          status: sanitized.status,
          error: sanitized.message,
          connectedAt: null
        });
        resolveInitialForSeq();
      }
    });
    if (currentSeq === this.connectionSeq && !this.manualDisconnect) {
      this.activeStream = handle;
    } else {
      void handle.stop();
      resolveInitialForSeq();
    }
    return initialAttemptPromise;
  }
  scheduleReconnect(username) {
    if (this.reconnectTimer || this.manualDisconnect) return;
    const delay = RECONNECT_DELAYS_MS[Math.min(this.reconnectAttempt, RECONNECT_DELAYS_MS.length - 1)];
    this.reconnectAttempt += 1;
    console.log(
      `[TIKTOK] Reconnecting to @${username} in ${Math.round(delay / 1e3)}s...`
    );
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      if (this.manualDisconnect) return;
      void this.openConnection(username);
    }, delay);
  }
  async disconnect() {
    this.manualDisconnect = true;
    this.connectionSeq += 1;
    this.clearReconnectTimer();
    await this.teardownCurrentConnection();
    console.log("[TIKTOK] Disconnected");
    this.setState({
      status: "Disconnected",
      connectedAt: null,
      error: null
    });
    return this.getState();
  }
};

// server/utils/logger.ts
import fs5 from "node:fs";
import path5 from "node:path";
var MAX_LOG_BYTES = 2 * 1024 * 1024;
function redactLogText(text) {
  return text.replace(/Bearer\s+[A-Za-z0-9._~+/=-]+/gi, "Bearer [REDACTED]").replace(
    /\b(sessionid|session_id|session|ttwid|msToken|api_key|apikey|apiKey|access_token|oauth_token|token|cookie|authorization|secret|password)\s*([=:])\s*([^\s&;,)'"]+)/gi,
    "$1$2[REDACTED]"
  );
}
var OmsFileLogger = class {
  constructor(appRoot2) {
    this.stream = null;
    this.initialized = false;
    this.logFilePath = path5.join(appRoot2, "logs", "oms.log");
  }
  init() {
    if (this.initialized) return;
    this.initialized = true;
    try {
      const dir = path5.dirname(this.logFilePath);
      fs5.mkdirSync(dir, { recursive: true });
      if (fs5.existsSync(this.logFilePath)) {
        const stat = fs5.statSync(this.logFilePath);
        if (stat.size > MAX_LOG_BYTES) {
          const rotated = `${this.logFilePath}.1`;
          if (fs5.existsSync(rotated)) {
            fs5.unlinkSync(rotated);
          }
          fs5.renameSync(this.logFilePath, rotated);
        }
      }
      this.stream = fs5.createWriteStream(this.logFilePath, { flags: "a" });
    } catch {
      this.stream = null;
    }
  }
  getLogPath() {
    return this.logFilePath;
  }
  write(level, message) {
    const safeMsg = redactLogText(message);
    const line = `[${(/* @__PURE__ */ new Date()).toISOString()}] [${level}] ${safeMsg}`;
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
      this.stream.write(`${line}
`);
    }
  }
  info(message) {
    this.write("INFO", message);
  }
  warn(message) {
    this.write("WARN", message);
  }
  error(message) {
    this.write("ERROR", message);
  }
  close() {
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
};

// server/vhost/virtualHostServer.ts
import http from "node:http";
import net from "node:net";
function extractHostWithoutPort(rawHostHeader) {
  if (!rawHostHeader) return "";
  const trimmed = rawHostHeader.trim().toLowerCase();
  if (trimmed.startsWith("[")) {
    const end = trimmed.indexOf("]");
    return end !== -1 ? trimmed.slice(0, end + 1) : trimmed;
  }
  const colonIdx = trimmed.indexOf(":");
  return colonIdx !== -1 ? trimmed.slice(0, colonIdx) : trimmed;
}
function isAllowedVhostHostHeader(rawHostHeader, expectedHostname) {
  const hostOnly = extractHostWithoutPort(rawHostHeader);
  return hostOnly === expectedHostname.toLowerCase();
}
function createVhostProxyServer(options) {
  const activeSockets = /* @__PURE__ */ new Set();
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
    const forwardHeaders = {
      ...clientReq.headers,
      "x-forwarded-host": clientReq.headers.host || options.hostname,
      "x-forwarded-proto": "http"
    };
    const proxyReq = http.request(
      {
        hostname: "127.0.0.1",
        port: options.targetPort,
        path: clientReq.url || "/",
        method: clientReq.method || "GET",
        headers: forwardHeaders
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
      const headerLines = [
        `${req.method || "GET"} ${req.url || "/ws"} HTTP/${req.httpVersion || "1.1"}`
      ];
      for (let i = 0; i < req.rawHeaders.length; i += 2) {
        const key = req.rawHeaders[i];
        const val = req.rawHeaders[i + 1];
        if (key && val !== void 0) {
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
    }
  };
}
function listenSingleLoopback(server, bindHost, port) {
  return new Promise((resolve, reject) => {
    const onError = (err) => {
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
async function startVirtualHostProxy(options) {
  const ipv4Proxy = createVhostProxyServer(options);
  const boundHosts = [];
  const servers = [];
  try {
    await listenSingleLoopback(ipv4Proxy.server, "127.0.0.1", options.listenPort);
    boundHosts.push("127.0.0.1");
    servers.push(ipv4Proxy);
  } catch (err) {
    ipv4Proxy.destroySockets();
    const errno = err;
    const reason = errno.code === "EADDRINUSE" ? `Port ${options.listenPort} on 127.0.0.1 is already in use by another application (such as IIS, XAMPP, Nginx, or another OMS instance).` : errno.code === "EACCES" ? `Permission denied binding port ${options.listenPort} on 127.0.0.1.` : errno.message;
    throw new Error(reason);
  }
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
  const formattedUrl = options.listenPort === 80 ? `http://${options.hostname}/` : `http://${options.hostname}:${options.listenPort}/`;
  return {
    url: formattedUrl,
    hostname: options.hostname,
    port: options.listenPort,
    boundHosts,
    close: async () => {
      for (const entry of servers) {
        entry.destroySockets();
        await new Promise((resolve) => {
          entry.server.close(() => resolve());
        });
      }
    }
  };
}

// server.ts
var appRoot = resolveAppRoot(import.meta.url);
var envLocalPath = path6.resolve(appRoot, ".env.local");
if (fs6.existsSync(envLocalPath)) {
  dotenv.config({ path: envLocalPath });
}
dotenv.config({ path: path6.resolve(appRoot, ".env") });
var MAX_RECENT_GIFT_EVENTS = 20;
function listenWithFallback(server, host, startPort, maxAttempts) {
  return new Promise((resolve, reject) => {
    let attempt = 0;
    const tryPort = (candidatePort) => {
      const onError = (err) => {
        server.off("listening", onListening);
        if (err.code === "EADDRINUSE" && attempt + 1 < maxAttempts) {
          attempt += 1;
          tryPort(candidatePort + 1);
          return;
        }
        reject(err);
      };
      const onListening = () => {
        server.off("error", onError);
        const addr = server.address();
        const bound = addr && typeof addr === "object" ? addr.port : candidatePort;
        resolve(bound);
      };
      server.once("error", onError);
      server.once("listening", onListening);
      server.listen(candidatePort, host);
    };
    tryPort(startPort);
  });
}
async function startServer() {
  const config = loadOmsConfig(appRoot);
  const logger = new OmsFileLogger(appRoot);
  logger.init();
  const workspaceStore = new OmsWorkspaceStore(appRoot);
  logger.info(
    `[WORKSPACE] Persistent storage initialized at: ${workspaceStore.paths.workspaceDir}`
  );
  const styleManager = new OmsStyleManager(
    appRoot,
    workspaceStore.paths.stylesDir
  );
  styleManager.ensureDirectories();
  const extraAllowedOrigins = process.env.APP_URL ? [process.env.APP_URL] : [];
  const runtimeFilePath = path6.join(appRoot, "logs", "oms.runtime.json");
  const app = express();
  app.disable("x-powered-by");
  app.use((req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    const origin = req.headers.origin;
    const allowedOrigin = isAllowedLocalOrigin(origin, extraAllowedOrigins);
    if (origin && allowedOrigin) {
      res.setHeader("Vary", "Origin");
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader(
        "Access-Control-Allow-Methods",
        "GET, POST, PUT, PATCH, DELETE, OPTIONS"
      );
      res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    }
    if (req.method === "OPTIONS") {
      res.status(allowedOrigin ? 204 : 403).end();
      return;
    }
    if (req.path.startsWith("/api/") && ["POST", "PUT", "PATCH", "DELETE"].includes(req.method) && origin && !allowedOrigin) {
      res.status(403).json({
        error: "Cross-origin state-changing API requests are not permitted."
      });
      return;
    }
    next();
  });
  app.use("/api/styles", express.json({ limit: "2500kb" }));
  app.use("/api/workspace", express.json({ limit: "2048kb" }));
  app.use(express.json({ limit: "32kb" }));
  const httpServer = http2.createServer(app);
  const tikTokEnabled = process.env.TIKTOK_CONNECTOR_ENABLED !== "false";
  const broker = new RealtimeBroker();
  broker.seedOverlayConfigs(workspaceStore.getRealtimeSeedMessages());
  const wss = attachBrokerToHttpServer(
    broker,
    httpServer,
    "/ws",
    extraAllowedOrigins
  );
  let standaloneWss = null;
  if (config.mode === "development" && !config.isCloudRuntime) {
    standaloneWss = createStandaloneWsServer(
      broker,
      config.wsPort,
      config.wsHost,
      extraAllowedOrigins
    );
  }
  const unsubAlertEngine = registerAlertEngine(omsEventBus, broker);
  const tikTokService = new TikTokLiveService(omsEventBus, tikTokEnabled);
  const recentGiftEvents = [];
  let boundPort = config.port;
  let vhostHandle = null;
  tikTokService.onStatusChange((state) => {
    broker.broadcastTikTokStatus(state);
  });
  const unsubGiftLog = omsEventBus.on("gift", (event) => {
    if (event.type !== "gift") return;
    recentGiftEvents.unshift(event);
    if (recentGiftEvents.length > MAX_RECENT_GIFT_EVENTS) {
      recentGiftEvents.length = MAX_RECENT_GIFT_EVENTS;
    }
    const timeLabel = new Date(event.timestamp).toLocaleTimeString("en-GB", {
      hour12: false
    });
    logger.info(
      `[TIKTOK GIFT] (${timeLabel}) [${event.source}] User: @${event.username} | Gift: ${event.giftName} x${event.quantity}`
    );
    broker.broadcastDashboardEvent(event);
  });
  app.get("/health", (_req, res) => {
    const primaryUrl2 = vhostHandle?.url ?? `http://oms.local:${boundPort}/`;
    res.json({
      status: "ok",
      app: "Oh My Stream",
      version: "0.1.0",
      mode: config.mode,
      host: config.host,
      port: boundPort,
      url: primaryUrl2,
      virtualHost: vhostHandle ? {
        enabled: true,
        active: true,
        hostname: vhostHandle.hostname,
        port: vhostHandle.port,
        url: vhostHandle.url,
        boundHosts: vhostHandle.boundHosts
      } : {
        enabled: config.virtualHost.enabled,
        active: false,
        hostname: "oms.local",
        port: boundPort,
        url: primaryUrl2
      },
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    });
  });
  app.get("/api/config", (_req, res) => {
    const latest = loadOmsConfig(appRoot);
    const primaryUrl2 = vhostHandle?.url ?? `http://oms.local:${boundPort}/`;
    res.json({
      config: {
        host: latest.host,
        port: latest.port,
        autoOpenBrowser: latest.autoOpenBrowser,
        allowLan: latest.allowLan,
        virtualHost: latest.virtualHost
      },
      activePort: boundPort,
      virtualHostUrl: primaryUrl2,
      mode: latest.mode,
      logPath: "logs/oms.log"
    });
  });
  app.patch("/api/config", (req, res) => {
    const body = req.body ?? {};
    if (body.port !== void 0 && (typeof body.port !== "number" || !Number.isInteger(body.port) || body.port < 1024 || body.port > 65535)) {
      res.status(400).json({
        error: "Port must be an integer between 1024 and 65535."
      });
      return;
    }
    const updated = saveOmsConfigPatch(appRoot, {
      ...typeof body.port === "number" ? { port: body.port } : {},
      ...typeof body.autoOpenBrowser === "boolean" ? { autoOpenBrowser: body.autoOpenBrowser } : {},
      ...typeof body.allowLan === "boolean" ? { allowLan: body.allowLan } : {},
      ...typeof body.host === "string" ? { host: body.host } : {}
    });
    logger.info(
      `Updated local server configuration: port=${updated.port}, autoOpenBrowser=${updated.autoOpenBrowser}`
    );
    res.json({
      config: updated,
      activePort: boundPort,
      restartRequired: updated.port !== boundPort
    });
  });
  const validSectionSet = new Set(WORKSPACE_SECTION_KEYS);
  app.get("/api/workspace", (_req, res) => {
    res.json(workspaceStore.getHydrationPayload());
  });
  app.get("/api/workspace/overlay/:id", (req, res) => {
    const resolved = workspaceStore.resolveOverlayForRenderer(req.params.id);
    if (!resolved.instance && !resolved.alertFallback) {
      res.status(404).json({ error: "Overlay instance not found." });
      return;
    }
    res.json(resolved);
  });
  app.put("/api/workspace/section/:section", (req, res) => {
    const section = req.params.section;
    if (!validSectionSet.has(section)) {
      res.status(400).json({ error: `Unknown workspace section: ${section}` });
      return;
    }
    try {
      const payload = req.body && typeof req.body === "object" && "data" in req.body ? req.body.data : req.body;
      workspaceStore.updateSection(section, payload);
      if (section === "overlay-settings" || section === "alert-settings") {
        broker.seedOverlayConfigs(workspaceStore.getRealtimeSeedMessages(), true);
      }
      res.json(workspaceStore.getHydrationPayload());
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "Failed to persist workspace section."
      });
    }
  });
  app.post("/api/workspace/flush", (req, res) => {
    try {
      const body = req.body ?? {};
      const sections = body.sections && typeof body.sections === "object" ? body.sections : body;
      workspaceStore.flushBatch(sections);
      if (Array.isArray(body.clearDraftKeys)) {
        for (const key of body.clearDraftKeys) {
          if (typeof key === "string" && key.trim()) {
            workspaceStore.clearDraft(key);
          }
        }
      }
      broker.seedOverlayConfigs(workspaceStore.getRealtimeSeedMessages(), true);
      res.json(workspaceStore.getHydrationPayload());
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "Failed to flush workspace batch."
      });
    }
  });
  app.put("/api/workspace/draft/:editorKey", (req, res) => {
    try {
      const payload = req.body && typeof req.body === "object" && "payload" in req.body ? req.body.payload : req.body;
      const entry = workspaceStore.saveDraft(req.params.editorKey, payload);
      res.json({ draft: entry });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "Failed to save editor draft."
      });
    }
  });
  app.delete("/api/workspace/draft/:editorKey", (req, res) => {
    workspaceStore.clearDraft(req.params.editorKey);
    res.json({ cleared: true });
  });
  app.get("/api/workspace/backups", (_req, res) => {
    res.json({
      backups: workspaceStore.listBackups(),
      userDataDir: workspaceStore.paths.userDataDir
    });
  });
  app.post("/api/workspace/backups", (_req, res) => {
    try {
      const backup = workspaceStore.createBackup("manual");
      logger.info(`[WORKSPACE] Created manual backup: ${backup.filename}`);
      res.status(201).json({
        backup,
        backups: workspaceStore.listBackups()
      });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : "Unable to create backup."
      });
    }
  });
  app.post("/api/workspace/restore", (req, res) => {
    try {
      const body = req.body ?? {};
      if (typeof body.backupId === "string" && body.backupId.trim()) {
        workspaceStore.restoreBackupById(body.backupId.trim());
      } else if (body.snapshot && typeof body.snapshot === "object") {
        workspaceStore.restoreFromSnapshotPayload(body.snapshot);
      } else {
        res.status(400).json({
          error: "Provide either backupId or snapshot object to restore."
        });
        return;
      }
      broker.seedOverlayConfigs(workspaceStore.getRealtimeSeedMessages(), true);
      logger.info("[WORKSPACE] Restored workspace snapshot from backup.");
      res.json(workspaceStore.getHydrationPayload());
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "Failed to restore workspace backup."
      });
    }
  });
  app.get("/api/workspace/export", (_req, res) => {
    const snapshot = workspaceStore.getSnapshot();
    const envelope = {
      format: "oms-workspace-backup/1.0",
      schemaVersion: WORKSPACE_SCHEMA_VERSION,
      exportedAt: (/* @__PURE__ */ new Date()).toISOString(),
      workspace: snapshot
    };
    const stamp = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="oms-workspace-backup-${stamp}.json"`
    );
    res.send(JSON.stringify(envelope, null, 2));
  });
  app.get("/api/styles", (_req, res) => {
    res.json(styleManager.listAll());
  });
  app.post("/api/styles/custom", (req, res) => {
    try {
      const saved = styleManager.saveCustomStyle(req.body);
      logger.info(`Saved custom .omsstyle: ${saved.package.manifest.id}`);
      res.status(201).json({ style: saved });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "Invalid .omsstyle package."
      });
    }
  });
  app.post("/api/styles/import", (req, res) => {
    try {
      const imported = styleManager.importStyle(req.body);
      logger.info(`Imported .omsstyle package: ${imported.package.manifest.id}`);
      res.status(201).json({ style: imported });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "Unable to import .omsstyle file."
      });
    }
  });
  app.get("/api/styles/export/:id", (req, res) => {
    const pkg = styleManager.exportStyleById(req.params.id);
    if (!pkg) {
      res.status(404).json({ error: "Style package not found." });
      return;
    }
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${pkg.manifest.id}.omsstyle"`
    );
    res.send(JSON.stringify(pkg, null, 2));
  });
  app.delete("/api/styles/:bucket/:id", (req, res) => {
    const bucket = req.params.bucket;
    if (bucket !== "custom" && bucket !== "imported") {
      res.status(400).json({ error: "Only custom or imported styles can be deleted." });
      return;
    }
    try {
      const removed = styleManager.deleteStyle(bucket, req.params.id);
      if (!removed) {
        res.status(404).json({ error: "Style package not found." });
        return;
      }
      logger.info(`Deleted ${bucket} .omsstyle: ${req.params.id}`);
      res.json({ deleted: true });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "Invalid delete request."
      });
    }
  });
  app.get("/api/tiktok/status", (_req, res) => {
    res.json({
      state: tikTokService.getState(),
      recentEvents: recentGiftEvents
    });
  });
  app.post("/api/tiktok/connect", async (req, res) => {
    const rawUsername = req.body && typeof req.body.username === "string" ? req.body.username : "";
    if (!rawUsername.trim() || rawUsername.length > 64) {
      res.status(400).json({
        error: "Please enter a valid TikTok username.",
        state: tikTokService.getState()
      });
      return;
    }
    workspaceStore.setLastTikTokUsername(rawUsername);
    const state = await tikTokService.connect(rawUsername);
    res.json({ state });
  });
  app.post("/api/tiktok/disconnect", async (_req, res) => {
    const state = await tikTokService.disconnect();
    res.json({ state });
  });
  app.post("/api/tiktok/test-gift", (req, res) => {
    const rawUser = req.body && typeof req.body.username === "string" && req.body.username.trim() ? req.body.username.trim().slice(0, 32) : "TestUser";
    const rawGift = req.body && typeof req.body.giftName === "string" && req.body.giftName.trim() ? req.body.giftName.trim().slice(0, 40) : "Rose";
    const rawQty = req.body && typeof req.body.quantity === "number" && Number.isFinite(req.body.quantity) && req.body.quantity > 0 ? Math.min(999, Math.round(req.body.quantity)) : 1;
    const testEvent = normalizeGiftEvent(
      {
        uniqueId: rawUser,
        giftName: rawGift,
        quantity: rawQty
      },
      "test"
    );
    omsEventBus.emit(testEvent);
    res.json({
      event: testEvent,
      state: tikTokService.getState()
    });
  });
  app.post("/api/tiktok/test-event", (req, res) => {
    const body = req.body ?? {};
    const rawType = typeof body.type === "string" ? body.type.trim() : "";
    const validTypes = [
      "follow",
      "comment",
      "gift",
      "like",
      "share",
      "subscribe"
    ];
    if (!validTypes.includes(rawType)) {
      res.status(400).json({ error: "Invalid test event type." });
      return;
    }
    const eventType = rawType;
    const overlayId = typeof body.overlayId === "string" && body.overlayId.trim() ? body.overlayId.trim().slice(0, 80) : void 0;
    const rawUser = typeof body.username === "string" && body.username.trim() ? body.username.trim().slice(0, 32) : "TestUser";
    let testEvent = null;
    switch (eventType) {
      case "gift": {
        const giftName = typeof body.giftName === "string" && body.giftName.trim() ? body.giftName.trim().slice(0, 40) : "Rose";
        const quantity = typeof body.quantity === "number" && Number.isFinite(body.quantity) && body.quantity > 0 ? Math.min(999, Math.round(body.quantity)) : 1;
        testEvent = normalizeGiftEvent(
          { uniqueId: rawUser, giftName, quantity },
          "test",
          overlayId
        );
        break;
      }
      case "comment": {
        const comment = typeof body.comment === "string" && body.comment.trim() ? body.comment.trim().slice(0, 240) : "Mantap stream-nya!";
        testEvent = normalizeCommentEvent(
          { uniqueId: rawUser, comment },
          "test",
          overlayId
        );
        break;
      }
      case "follow":
        testEvent = normalizeFollowEvent(
          { uniqueId: rawUser },
          "test",
          overlayId
        );
        break;
      case "like": {
        const count = typeof body.count === "number" && Number.isFinite(body.count) && body.count > 0 ? Math.min(9999, Math.round(body.count)) : 25;
        testEvent = normalizeLikeEvent(
          { uniqueId: rawUser, count },
          "test",
          overlayId
        );
        break;
      }
      case "share":
        testEvent = normalizeShareEvent(
          { uniqueId: rawUser },
          "test",
          overlayId
        );
        break;
      case "subscribe": {
        const subMonth = typeof body.subMonth === "number" && Number.isFinite(body.subMonth) && body.subMonth > 0 ? Math.min(120, Math.round(body.subMonth)) : 1;
        testEvent = normalizeSubscribeEvent(
          { uniqueId: rawUser, subMonth },
          "test",
          overlayId
        );
        break;
      }
    }
    if (!testEvent) {
      res.status(400).json({ error: "Unable to create test event." });
      return;
    }
    omsEventBus.emit(testEvent);
    res.json({
      event: testEvent,
      state: tikTokService.getState()
    });
  });
  app.all("/api/*", (_req, res) => {
    res.status(404).json({ error: "API endpoint not found." });
  });
  if (config.mode !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== "true" ? { server: httpServer } : false
      },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path6.resolve(appRoot, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path6.join(distDir, "index.html"));
    });
  }
  const maxPortAttempts = config.isCloudRuntime || Boolean(process.env.PORT) ? 1 : 21;
  boundPort = await listenWithFallback(
    httpServer,
    config.host,
    config.port,
    maxPortAttempts
  );
  if (config.virtualHost.enabled) {
    try {
      vhostHandle = await startVirtualHostProxy({
        hostname: config.virtualHost.hostname,
        listenPort: config.virtualHost.port,
        targetPort: boundPort,
        extraAllowedOrigins,
        onLog: (level, message) => logger.write(level, message)
      });
    } catch (err) {
      const reason = err instanceof Error ? err.message : String(err);
      logger.error(
        `[Oh My Stream] Failed to start local virtual host ${config.virtualHost.hostname}:${config.virtualHost.port}: ${reason}`
      );
      unsubAlertEngine();
      unsubGiftLog();
      broker.closeAllClients();
      await tikTokService.disconnect().catch(() => {
      });
      await new Promise((resolve) => wss.close(() => resolve()));
      await new Promise((resolve) => httpServer.close(() => resolve()));
      await logger.close();
      process.exit(1);
    }
  }
  const primaryUrl = vhostHandle?.url ?? `http://oms.local:${boundPort}/`;
  try {
    fs6.mkdirSync(path6.dirname(runtimeFilePath), { recursive: true });
    fs6.writeFileSync(
      runtimeFilePath,
      JSON.stringify(
        {
          pid: process.pid,
          host: config.host,
          port: boundPort,
          url: primaryUrl,
          internalUrl: `http://127.0.0.1:${boundPort}/`,
          virtualHost: vhostHandle ? {
            hostname: vhostHandle.hostname,
            port: vhostHandle.port,
            url: vhostHandle.url,
            boundHosts: vhostHandle.boundHosts
          } : null,
          startedAt: (/* @__PURE__ */ new Date()).toISOString()
        },
        null,
        2
      ) + "\n",
      "utf8"
    );
  } catch {
  }
  logger.info(
    `[Oh My Stream] App server listening at ${primaryUrl} (bind=${config.host}:${boundPort}, mode=${config.mode})`
  );
  console.log(
    `OMS_SERVER_READY url=${primaryUrl} port=${boundPort} vhostPort=${vhostHandle?.port ?? 0}`
  );
  let isShuttingDown = false;
  const shutdown = async (signal) => {
    if (isShuttingDown) return;
    isShuttingDown = true;
    logger.info(`[Oh My Stream] Received ${signal}. Shutting down cleanly...`);
    const forceTimer = setTimeout(() => {
      process.exit(0);
    }, 2500);
    forceTimer.unref();
    try {
      unsubAlertEngine();
      unsubGiftLog();
      broker.closeAllClients();
      await tikTokService.disconnect().catch(() => {
      });
      if (vhostHandle) {
        await vhostHandle.close().catch(() => {
        });
        vhostHandle = null;
      }
      await new Promise((resolve) => {
        wss.close(() => resolve());
      });
      if (standaloneWss) {
        await new Promise((resolve) => {
          standaloneWss?.close(() => resolve());
        });
      }
      await new Promise((resolve) => {
        httpServer.close(() => resolve());
      });
      try {
        if (fs6.existsSync(runtimeFilePath)) {
          const raw = JSON.parse(fs6.readFileSync(runtimeFilePath, "utf8"));
          if (raw.pid === process.pid) {
            fs6.unlinkSync(runtimeFilePath);
          }
        }
      } catch {
      }
      await logger.close();
    } finally {
      clearTimeout(forceTimer);
      process.exit(0);
    }
  };
  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("SIGTERM", () => void shutdown("SIGTERM"));
  process.on("SIGHUP", () => void shutdown("SIGHUP"));
  process.on("SIGBREAK", () => void shutdown("SIGBREAK"));
}
startServer().catch((err) => {
  console.error("[Oh My Stream] Failed to start server:", err);
  process.exit(1);
});
