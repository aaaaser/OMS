import type { Server as HttpServer } from "node:http";
import { WebSocket, WebSocketServer } from "ws";
import type {
  OverlayAlertEventMessage,
  OverlayConfigUpdateMessage,
  RealtimeClientMessage,
  RealtimeServerMessage,
} from "../src/types/realtime.ts";
import type {
  SongRequestOverlaySnapshot,
  SongRequestStateSnapshot,
} from "../src/types/songRequest.ts";
import type {
  OMSEvent,
  OMSGiftEvent,
  TikTokConnectionState,
} from "../src/types/tiktok.ts";

function toChannelName(overlayId: string): string {
  return `overlay:${overlayId}`;
}

export class RealtimeBroker {
  private channels = new Map<string, Set<WebSocket>>();
  private clientChannels = new Map<WebSocket, Set<string>>();
  private clientOverlayTypes = new Map<WebSocket, Map<string, string>>();
  private dashboardClients = new Set<WebSocket>();
  private latestConfigs = new Map<string, OverlayConfigUpdateMessage>();
  private latestTikTokState: TikTokConnectionState | null = null;
  private latestSongRequestState: SongRequestStateSnapshot | null = null;
  private latestSongRequestOverlay: SongRequestOverlaySnapshot | null = null;

  handleConnection(ws: WebSocket): void {
    this.clientChannels.set(ws, new Set());
    this.clientOverlayTypes.set(ws, new Map());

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

  private handleMessage(ws: WebSocket, rawText: string): void {
    let parsed: RealtimeClientMessage;
    try {
      parsed = JSON.parse(rawText) as RealtimeClientMessage;
    } catch {
      return;
    }

    if (!parsed || typeof parsed !== "object" || !("type" in parsed)) {
      return;
    }

    switch (parsed.type) {
      case "subscribe": {
        const overlayId =
          typeof parsed.overlayId === "string" ? parsed.overlayId.trim() : "";
        if (!overlayId) return;
        const overlayType =
          typeof parsed.overlayType === "string"
            ? parsed.overlayType.trim()
            : undefined;
        this.subscribe(ws, overlayId, overlayType);
        break;
      }

      case "unsubscribe": {
        const overlayId =
          typeof parsed.overlayId === "string" ? parsed.overlayId.trim() : "";
        if (!overlayId) return;
        this.unsubscribe(ws, overlayId);
        break;
      }

      case "subscribe-dashboard": {
        this.dashboardClients.add(ws);
        if (this.latestTikTokState) {
          this.sendJson(ws, {
            type: "tiktok-status",
            state: this.latestTikTokState,
          });
        }
        if (this.latestSongRequestState) {
          this.sendJson(ws, {
            type: "song-request-state",
            snapshot: this.latestSongRequestState,
          });
        }
        break;
      }

      case "unsubscribe-dashboard": {
        this.dashboardClients.delete(ws);
        break;
      }

      case "overlay-config-update": {
        const overlayId =
          typeof parsed.overlayId === "string" ? parsed.overlayId.trim() : "";
        if (!overlayId || !parsed.config || typeof parsed.config !== "object") {
          return;
        }
        const message: OverlayConfigUpdateMessage = {
          type: "overlay-config-update",
          overlayId,
          config: parsed.config,
          enabled: parsed.enabled,
          updatedAt: parsed.updatedAt ?? new Date().toISOString(),
        };
        this.latestConfigs.set(overlayId, message);
        this.broadcastToChannel(overlayId, message, ws);
        break;
      }

      case "event": {
        // Future event hook (TikTok LIVE / Event Engine ready)
        if (typeof parsed.overlayId === "string" && parsed.overlayId.trim()) {
          this.broadcastToChannel(parsed.overlayId.trim(), parsed, ws);
        }
        break;
      }
    }
  }

  seedOverlayConfig(
    message: OverlayConfigUpdateMessage,
    broadcast = false
  ): void {
    const overlayId =
      typeof message.overlayId === "string" ? message.overlayId.trim() : "";
    if (!overlayId || !message.config || typeof message.config !== "object") {
      return;
    }
    const normalized: OverlayConfigUpdateMessage = {
      type: "overlay-config-update",
      overlayId,
      config: message.config,
      enabled: message.enabled,
      updatedAt: message.updatedAt ?? new Date().toISOString(),
    };
    this.latestConfigs.set(overlayId, normalized);
    if (broadcast) {
      this.broadcastToChannel(overlayId, normalized);
    }
  }

  seedOverlayConfigs(
    messages: OverlayConfigUpdateMessage[],
    broadcast = false
  ): void {
    for (const msg of messages) {
      this.seedOverlayConfig(msg, broadcast);
    }
  }

  broadcastOverlayAlert(event: OMSEvent, targetOverlayId?: string): number {
    let delivered = 0;

    if (targetOverlayId) {
      const channel = toChannelName(targetOverlayId);
      const members = this.channels.get(channel);
      if (!members || members.size === 0) return 0;

      for (const client of members) {
        if (client.readyState !== WebSocket.OPEN) continue;
        const registeredType = this.clientOverlayTypes
          .get(client)
          ?.get(targetOverlayId);
        if (registeredType && registeredType !== event.type) continue;

        const payload: OverlayAlertEventMessage = {
          type: "overlay-alert-event",
          overlayId: targetOverlayId,
          overlayType: event.type,
          event,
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

        const payload: OverlayAlertEventMessage = {
          type: "overlay-alert-event",
          overlayId,
          overlayType: event.type,
          event,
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

  broadcastDashboardEvent(event: OMSGiftEvent): void {
    if (this.dashboardClients.size === 0) return;
    const encoded = JSON.stringify({
      type: "oms-event",
      event,
    } satisfies RealtimeServerMessage);
    for (const client of this.dashboardClients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(encoded);
      }
    }
  }

  broadcastTikTokStatus(state: TikTokConnectionState): void {
    this.latestTikTokState = state;
    if (this.dashboardClients.size === 0) return;
    const encoded = JSON.stringify({
      type: "tiktok-status",
      state,
    } satisfies RealtimeServerMessage);
    for (const client of this.dashboardClients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(encoded);
      }
    }
  }

  seedSongRequestState(
    snapshot: SongRequestStateSnapshot,
    overlay: SongRequestOverlaySnapshot,
    broadcast = false
  ): void {
    this.latestSongRequestState = snapshot;
    this.latestSongRequestOverlay = overlay;
    if (!broadcast) return;

    if (this.dashboardClients.size > 0) {
      const dashPayload = JSON.stringify({
        type: "song-request-state",
        snapshot,
      } satisfies RealtimeServerMessage);
      for (const client of this.dashboardClients) {
        if (client.readyState === WebSocket.OPEN) {
          client.send(dashPayload);
        }
      }
    }

    const overlayPayload = JSON.stringify({
      type: "song-request-overlay-update",
      overlay,
    } satisfies RealtimeServerMessage);

    for (const [client, typeMap] of this.clientOverlayTypes.entries()) {
      if (client.readyState !== WebSocket.OPEN) continue;
      for (const [overlayId, overlayType] of typeMap.entries()) {
        if (
          overlayType === "song-now-playing" ||
          overlayType === "song-queue" ||
          overlayType === "song-playlist" ||
          overlayId === "song-now-playing" ||
          overlayId === "song-queue" ||
          overlayId === "song-playlist"
        ) {
          client.send(overlayPayload);
          break;
        }
      }
    }
  }

  private subscribe(
    ws: WebSocket,
    overlayId: string,
    overlayType?: string
  ): void {
    const channel = toChannelName(overlayId);
    let members = this.channels.get(channel);
    if (!members) {
      members = new Set();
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
      channel,
    });

    // Send latest cached config update for this specific instance if available
    const cached = this.latestConfigs.get(overlayId);
    if (cached) {
      this.sendJson(ws, cached);
    }

    if (
      this.latestSongRequestOverlay &&
      (overlayType === "song-now-playing" ||
        overlayType === "song-queue" ||
        overlayType === "song-playlist" ||
        overlayId === "song-now-playing" ||
        overlayId === "song-queue" ||
        overlayId === "song-playlist")
    ) {
      this.sendJson(ws, {
        type: "song-request-overlay-update",
        overlay: this.latestSongRequestOverlay,
      });
    }
  }

  private unsubscribe(ws: WebSocket, overlayId: string): void {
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

  private cleanupClient(ws: WebSocket): void {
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

  private broadcastToChannel(
    overlayId: string,
    payload: RealtimeServerMessage,
    excludeSender?: WebSocket
  ): void {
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

  private sendJson(ws: WebSocket, payload: RealtimeServerMessage): void {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  }

  closeAllClients(): void {
    for (const client of this.clientChannels.keys()) {
      try {
        client.close(1001, "OMS server shutting down");
      } catch {
        // Ignore close errors during shutdown
      }
    }
    this.channels.clear();
    this.clientChannels.clear();
    this.clientOverlayTypes.clear();
    this.dashboardClients.clear();
  }
}

export function isAllowedLocalOrigin(
  originHeader: string | undefined,
  extraAllowedOrigins: string[] = []
): boolean {
  // Native OBS / TikTok LIVE Studio Browser Source or local tools may omit Origin header
  if (!originHeader || originHeader === "null") {
    return true;
  }

  try {
    const parsed = new URL(originHeader);
    const hostname = parsed.hostname.toLowerCase();
    if (
      hostname === "localhost" ||
      hostname === "127.0.0.1" ||
      hostname === "::1" ||
      hostname === "[::1]" ||
      hostname === "oms.local" ||
      hostname === "oms.localhost" ||
      hostname.endsWith(".localhost")
    ) {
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
        // Ignore malformed allowed origin entry
      }
    }
  } catch {
    return false;
  }

  return false;
}

export function attachBrokerToHttpServer(
  broker: RealtimeBroker,
  httpServer: HttpServer,
  path = "/ws",
  extraAllowedOrigins: string[] = []
): WebSocketServer {
  const wss = new WebSocketServer({ noServer: true });

  wss.on("connection", (ws) => {
    broker.handleConnection(ws);
  });

  httpServer.on("upgrade", (req, socket, head) => {
    const requestPath = (req.url || "").split("?")[0];
    if (requestPath !== path) {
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

export function createStandaloneWsServer(
  broker: RealtimeBroker,
  port: number,
  host = "127.0.0.1",
  extraAllowedOrigins: string[] = []
): WebSocketServer {
  const wss = new WebSocketServer({
    port,
    host,
    verifyClient: ({ origin }, done) => {
      done(isAllowedLocalOrigin(origin, extraAllowedOrigins), 403, "Forbidden");
    },
  });

  wss.on("connection", (ws) => {
    broker.handleConnection(ws);
  });

  wss.on("listening", () => {
    console.log(
      `[Oh My Stream] WebSocket server listening on ws://${host}:${port} (oms.local:${port})`
    );
  });

  wss.on("error", (err: NodeJS.ErrnoException) => {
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
