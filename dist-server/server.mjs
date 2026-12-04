// server.ts
import dotenv from "dotenv";
import express from "express";
import fs4 from "node:fs";
import http2 from "node:http";
import path4 from "node:path";

// server/config/omsConfig.ts
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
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
  let current = path.dirname(fileURLToPath(fromUrl));
  for (let i = 0; i < 5; i += 1) {
    if (fs.existsSync(path.join(current, "package.json")) || fs.existsSync(path.join(current, "config", "oms.config.json"))) {
      return current;
    }
    const parent = path.dirname(current);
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
  const configDir = path.join(appRoot2, "config");
  const configPath = path.join(configDir, "oms.config.json");
  let fileCfg = {};
  try {
    if (fs.existsSync(configPath)) {
      const raw = fs.readFileSync(configPath, "utf8");
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        fileCfg = parsed;
      }
    } else {
      fs.mkdirSync(configDir, { recursive: true });
      fs.writeFileSync(
        configPath,
        JSON.stringify(DEFAULT_FILE_CONFIG, null, 2) + "\n",
        "utf8"
      );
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
  const configDir = path.join(appRoot2, "config");
  const configPath = path.join(configDir, "oms.config.json");
  const current = loadOmsConfig(appRoot2);
  let rawExisting = {};
  try {
    if (fs.existsSync(configPath)) {
      rawExisting = JSON.parse(fs.readFileSync(configPath, "utf8"));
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
  fs.mkdirSync(configDir, { recursive: true });
  fs.writeFileSync(
    configPath,
    JSON.stringify(nextConfig, null, 2) + "\n",
    "utf8"
  );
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
function attachBrokerToHttpServer(broker, httpServer, path5 = "/ws", extraAllowedOrigins = []) {
  const wss = new WebSocketServer({ noServer: true });
  wss.on("connection", (ws) => {
    broker.handleConnection(ws);
  });
  httpServer.on("upgrade", (req, socket, head) => {
    const requestPath = (req.url || "").split("?")[0];
    if (requestPath !== path5) {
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

// server/styles/styleManager.ts
import crypto from "node:crypto";
import fs2 from "node:fs";
import path2 from "node:path";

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
  const suffix = crypto.randomUUID().replace(/-/g, "").slice(0, 8);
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
  constructor(appRoot2) {
    this.stylesDir = path2.join(appRoot2, "styles");
    this.buckets = {
      "built-in": path2.join(this.stylesDir, "built-in"),
      custom: path2.join(this.stylesDir, "custom"),
      imported: path2.join(this.stylesDir, "imported")
    };
  }
  ensureDirectories() {
    for (const dir of Object.values(this.buckets)) {
      fs2.mkdirSync(dir, { recursive: true });
    }
  }
  resolveSafeBucketFile(bucket, styleId) {
    if (!SAFE_ID_PATTERN.test(styleId)) {
      throw new Error("Invalid style ID.");
    }
    const baseDir = path2.resolve(this.buckets[bucket]);
    const targetPath = path2.resolve(baseDir, `${styleId}.omsstyle`);
    if (!targetPath.startsWith(baseDir + path2.sep)) {
      throw new Error("Invalid style file path.");
    }
    return targetPath;
  }
  readBucketPackages(bucket) {
    this.ensureDirectories();
    const dir = this.buckets[bucket];
    let entries = [];
    try {
      entries = fs2.readdirSync(dir).filter((f) => f.endsWith(".omsstyle"));
    } catch {
      return [];
    }
    const items = [];
    for (const filename of entries) {
      const baseDir = path2.resolve(dir);
      const resolved = path2.resolve(baseDir, filename);
      if (!resolved.startsWith(baseDir + path2.sep)) continue;
      try {
        const raw = fs2.readFileSync(resolved, "utf8");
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
    fs2.writeFileSync(
      targetPath,
      JSON.stringify(validated, null, 2) + "\n",
      "utf8"
    );
    return {
      bucket: "custom",
      package: validated,
      filename: path2.basename(targetPath)
    };
  }
  importStyle(rawPackage) {
    this.ensureDirectories();
    const validated = validateOmsStylePackage(rawPackage);
    const targetPath = this.resolveSafeBucketFile("imported", validated.manifest.id);
    fs2.writeFileSync(
      targetPath,
      JSON.stringify(validated, null, 2) + "\n",
      "utf8"
    );
    return {
      bucket: "imported",
      package: validated,
      filename: path2.basename(targetPath)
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
    if (!fs2.existsSync(targetPath)) {
      return false;
    }
    fs2.unlinkSync(targetPath);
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
import crypto2 from "node:crypto";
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
  const uniqueSuffix = crypto2.randomUUID().replace(/-/g, "").slice(0, 8);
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
import fs3 from "node:fs";
import path3 from "node:path";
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
    this.logFilePath = path3.join(appRoot2, "logs", "oms.log");
  }
  init() {
    if (this.initialized) return;
    this.initialized = true;
    try {
      const dir = path3.dirname(this.logFilePath);
      fs3.mkdirSync(dir, { recursive: true });
      if (fs3.existsSync(this.logFilePath)) {
        const stat = fs3.statSync(this.logFilePath);
        if (stat.size > MAX_LOG_BYTES) {
          const rotated = `${this.logFilePath}.1`;
          if (fs3.existsSync(rotated)) {
            fs3.unlinkSync(rotated);
          }
          fs3.renameSync(this.logFilePath, rotated);
        }
      }
      this.stream = fs3.createWriteStream(this.logFilePath, { flags: "a" });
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
var envLocalPath = path4.resolve(appRoot, ".env.local");
if (fs4.existsSync(envLocalPath)) {
  dotenv.config({ path: envLocalPath });
}
dotenv.config({ path: path4.resolve(appRoot, ".env") });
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
  const styleManager = new OmsStyleManager(appRoot);
  styleManager.ensureDirectories();
  const extraAllowedOrigins = process.env.APP_URL ? [process.env.APP_URL] : [];
  const runtimeFilePath = path4.join(appRoot, "logs", "oms.runtime.json");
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
        "GET, POST, PATCH, DELETE, OPTIONS"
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
  app.use(express.json({ limit: "32kb" }));
  const httpServer = http2.createServer(app);
  const tikTokEnabled = process.env.TIKTOK_CONNECTOR_ENABLED !== "false";
  const broker = new RealtimeBroker();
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
    const distDir = path4.resolve(appRoot, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path4.join(distDir, "index.html"));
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
    fs4.mkdirSync(path4.dirname(runtimeFilePath), { recursive: true });
    fs4.writeFileSync(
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
        if (fs4.existsSync(runtimeFilePath)) {
          const raw = JSON.parse(fs4.readFileSync(runtimeFilePath, "utf8"));
          if (raw.pid === process.pid) {
            fs4.unlinkSync(runtimeFilePath);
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
