import {
  ControlEvent,
  InvalidUniqueIdError,
  TikTokLiveConnection,
  UserOfflineError,
  WebcastEvent,
} from "tiktok-live-connector";
import type {
  OMSGiftEvent,
  TikTokConnectionState,
  TikTokConnectionStatus,
} from "../../src/types/tiktok.ts";
import type { OMSEventBus } from "../events/OMSEventBus.ts";
import {
  normalizeGiftEvent,
  normalizeTikTokUsername,
  shouldEmitGiftEvent,
} from "./TikTokEventNormalizer.ts";
import type { TikTokConnector, TikTokStatusListener } from "./types.ts";

const RECONNECT_DELAYS_MS = [1000, 2000, 5000, 10000];

function sanitizeConnectionError(err: unknown): {
  status: TikTokConnectionStatus;
  message: string;
} {
  if (err instanceof UserOfflineError) {
    return {
      status: "Offline",
      message: "Creator is not live.",
    };
  }
  if (err instanceof InvalidUniqueIdError) {
    return {
      status: "Error",
      message: "Invalid TikTok username.",
    };
  }
  const msg = err instanceof Error ? err.message : String(err ?? "");
  const lower = msg.toLowerCase();
  if (
    lower.includes("offline") ||
    lower.includes("not live") ||
    lower.includes("room_id") ||
    lower.includes("not currently live")
  ) {
    return {
      status: "Offline",
      message: "Creator is not live.",
    };
  }
  return {
    status: "Error",
    message: "Unable to connect to TikTok LIVE.",
  };
}

export class TikTokLiveService implements TikTokConnector {
  private connection: TikTokLiveConnection | null = null;
  private eventBus: OMSEventBus;
  private statusListeners = new Set<TikTokStatusListener>();
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private reconnectAttempt = 0;
  private manualDisconnect = false;
  private cleanupHandlers: Array<() => void> = [];
  private connectionSeq = 0;

  private state: TikTokConnectionState;

  constructor(eventBus: OMSEventBus, enabled = true) {
    this.eventBus = eventBus;
    this.state = {
      status: "Disconnected",
      username: null,
      connectedAt: null,
      error: null,
      enabled,
    };
  }

  getStatus(): TikTokConnectionStatus {
    return this.state.status;
  }

  getState(): TikTokConnectionState {
    return { ...this.state };
  }

  onStatusChange(listener: TikTokStatusListener): () => void {
    this.statusListeners.add(listener);
    listener(this.getState());
    return () => {
      this.statusListeners.delete(listener);
    };
  }

  private setState(patch: Partial<TikTokConnectionState>): void {
    this.state = { ...this.state, ...patch };
    const snapshot = this.getState();
    for (const listener of this.statusListeners) {
      listener(snapshot);
    }
  }

  private clearReconnectTimer(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  private teardownCurrentConnection(): void {
    for (const cleanup of this.cleanupHandlers) {
      try {
        cleanup();
      } catch {
        // Ignore cleanup errors
      }
    }
    this.cleanupHandlers = [];

    if (this.connection) {
      const target = this.connection;
      this.connection = null;
      try {
        void target.disconnect();
      } catch {
        // Ignore disconnect errors during teardown
      }
    }
  }

  async connect(rawUsername: string): Promise<TikTokConnectionState> {
    if (!this.state.enabled) {
      this.setState({
        status: "Error",
        error: "TikTok Connector is disabled in server configuration.",
      });
      return this.getState();
    }

    let username: string;
    try {
      username = normalizeTikTokUsername(rawUsername);
    } catch (err) {
      this.setState({
        status: "Error",
        error: err instanceof Error ? err.message : "Invalid TikTok username.",
      });
      return this.getState();
    }

    this.manualDisconnect = false;
    this.clearReconnectTimer();
    this.reconnectAttempt = 0;

    return this.openConnection(username);
  }

  private async openConnection(
    username: string
  ): Promise<TikTokConnectionState> {
    const currentSeq = ++this.connectionSeq;
    this.teardownCurrentConnection();

    console.log(`[TIKTOK] Connecting to @${username}...`);
    this.setState({
      status: "Connecting",
      username,
      error: null,
      connectedAt: null,
    });

    const client = new TikTokLiveConnection(username, {
      processInitialData: false,
      fetchRoomInfoOnConnect: true,
      enableExtendedGiftInfo: true,
    });
    this.connection = client;

    const onConnected = (connState: {
      roomInfo?: { data?: { status?: number } } | null;
    }) => {
      if (currentSeq !== this.connectionSeq || this.manualDisconnect) return;
      this.reconnectAttempt = 0;
      const now = new Date().toISOString();
      const roomStatus = connState?.roomInfo?.data?.status;
      const isLive = roomStatus === undefined || roomStatus === 2;

      console.log("[TIKTOK] Connected");
      if (isLive) {
        console.log("[TIKTOK] LIVE detected");
      }

      this.setState({
        status: isLive ? "LIVE" : "Connected",
        username,
        connectedAt: now,
        error: null,
      });
    };

    const onGift = (rawGift: unknown) => {
      if (currentSeq !== this.connectionSeq || this.manualDisconnect) return;
      if (!shouldEmitGiftEvent(rawGift)) return;

      const normalized: OMSGiftEvent = normalizeGiftEvent(rawGift, "tiktok");
      const emitted = this.eventBus.emit(normalized);
      if (emitted) {
        console.log("[TIKTOK] Gift received");
        console.log(
          `[TIKTOK] @${normalized.username} sent ${normalized.giftName} x${normalized.quantity}`
        );
      }
    };

    const onStreamEnd = () => {
      if (currentSeq !== this.connectionSeq) return;
      console.log("[TIKTOK] Stream ended (Creator offline)");
      this.manualDisconnect = true;
      this.clearReconnectTimer();
      this.teardownCurrentConnection();
      this.setState({
        status: "Offline",
        error: "Creator is not live.",
        connectedAt: null,
      });
    };

    const onDisconnected = () => {
      if (currentSeq !== this.connectionSeq) return;
      console.log("[TIKTOK] Disconnected");
      const wasActive =
        this.state.status === "LIVE" || this.state.status === "Connected";
      this.teardownCurrentConnection();

      if (this.manualDisconnect) {
        this.setState({
          status: "Disconnected",
          connectedAt: null,
          error: null,
        });
        return;
      }

      this.setState({
        status: "Disconnected",
        connectedAt: null,
      });

      if (wasActive && this.state.username) {
        this.scheduleReconnect(this.state.username);
      }
    };

    const onError = (err: unknown) => {
      if (currentSeq !== this.connectionSeq || this.manualDisconnect) return;
      const sanitized = sanitizeConnectionError(err);
      console.error(`[TIKTOK] ${sanitized.message}`);
      this.setState({
        status: sanitized.status,
        error: sanitized.message,
      });
    };

    client.on(ControlEvent.CONNECTED, onConnected);
    client.on(WebcastEvent.GIFT, onGift);
    client.on(WebcastEvent.STREAM_END, onStreamEnd);
    client.on(ControlEvent.DISCONNECTED, onDisconnected);
    client.on(ControlEvent.ERROR, onError);

    this.cleanupHandlers = [
      () => client.off(ControlEvent.CONNECTED, onConnected),
      () => client.off(WebcastEvent.GIFT, onGift),
      () => client.off(WebcastEvent.STREAM_END, onStreamEnd),
      () => client.off(ControlEvent.DISCONNECTED, onDisconnected),
      () => client.off(ControlEvent.ERROR, onError),
    ];

    try {
      const connState = await client.connect();
      if (currentSeq !== this.connectionSeq || this.manualDisconnect) {
        return this.getState();
      }
      if (this.state.status === "Connecting") {
        onConnected(connState);
      }
    } catch (err) {
      if (currentSeq !== this.connectionSeq || this.manualDisconnect) {
        return this.getState();
      }
      this.teardownCurrentConnection();
      const sanitized = sanitizeConnectionError(err);
      console.error(`[TIKTOK] ${sanitized.message}`);
      this.setState({
        status: sanitized.status,
        error: sanitized.message,
        connectedAt: null,
      });
    }

    return this.getState();
  }

  private scheduleReconnect(username: string): void {
    if (this.reconnectTimer || this.manualDisconnect) return;

    const delay =
      RECONNECT_DELAYS_MS[
        Math.min(this.reconnectAttempt, RECONNECT_DELAYS_MS.length - 1)
      ];
    this.reconnectAttempt += 1;

    console.log(
      `[TIKTOK] Reconnecting to @${username} in ${Math.round(delay / 1000)}s...`
    );

    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      if (this.manualDisconnect) return;
      void this.openConnection(username);
    }, delay);
  }

  async disconnect(): Promise<TikTokConnectionState> {
    this.manualDisconnect = true;
    this.connectionSeq += 1;
    this.clearReconnectTimer();
    this.teardownCurrentConnection();

    console.log("[TIKTOK] Disconnected");
    this.setState({
      status: "Disconnected",
      connectedAt: null,
      error: null,
    });

    return this.getState();
  }
}
