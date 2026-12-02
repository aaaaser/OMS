import type { Server as HttpServer } from "node:http";
import { WebSocket, WebSocketServer } from "ws";
import type {
  OverlayConfigUpdateMessage,
  RealtimeClientMessage,
  RealtimeServerMessage,
} from "../src/types/realtime.ts";
import type { OMSGiftEvent, TikTokConnectionState } from "../src/types/tiktok.ts";

function toChannelName(overlayId: string): string {
  return `overlay:${overlayId}`;
}

export class RealtimeBroker {
  private channels = new Map<string, Set<WebSocket>>();
  private clientChannels = new Map<WebSocket, Set<string>>();
  private dashboardClients = new Set<WebSocket>();
  private latestConfigs = new Map<string, OverlayConfigUpdateMessage>();
  private latestTikTokState: TikTokConnectionState | null = null;

  handleConnection(ws: WebSocket): void {
    this.clientChannels.set(ws, new Set());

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
        this.subscribe(ws, overlayId);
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

  private subscribe(ws: WebSocket, overlayId: string): void {
    const channel = toChannelName(overlayId);
    let members = this.channels.get(channel);
    if (!members) {
      members = new Set();
      this.channels.set(channel, members);
    }
    members.add(ws);

    const subs = this.clientChannels.get(ws);
    subs?.add(channel);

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
}

export function attachBrokerToHttpServer(
  broker: RealtimeBroker,
  httpServer: HttpServer,
  path = "/ws"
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
    wss.handleUpgrade(req, socket, head, (ws) => {
      wss.emit("connection", ws, req);
    });
  });

  return wss;
}

export function createStandaloneWsServer(
  broker: RealtimeBroker,
  port: number,
  host = "127.0.0.1"
): WebSocketServer {
  const wss = new WebSocketServer({ port, host });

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
