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

const SENSITIVE_KEY_REGEX =
  /cookie|set-cookie|session|token|oauth|api[_-]?key|secret|password|auth|credential|sid|ttwid|mstoken|x-tt-/i;
const SKIPPED_INTERNAL_KEYS = new Set([
  "request",
  "req",
  "res",
  "socket",
  "agent",
  "client",
  "_httpMessage",
]);

function redactSensitiveText(text: string): string {
  return text
    .replace(/Bearer\s+[A-Za-z0-9._~+/=-]+/gi, "Bearer [REDACTED]")
    .replace(
      /\b(sessionid|session_id|session|ttwid|msToken|api_key|apikey|apiKey|access_token|oauth_token|token|cookie|authorization|secret|password)\s*([=:])\s*([^\s&;,)'"]+)/gi,
      "$1$2[REDACTED]"
    );
}

function redactSensitiveValue(
  value: unknown,
  depth = 0,
  seen = new WeakSet<object>()
): unknown {
  if (typeof value === "string") {
    return redactSensitiveText(value);
  }
  if (
    value === null ||
    value === undefined ||
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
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
    return value
      .slice(0, 20)
      .map((item) => redactSensitiveValue(item, depth + 1, seen));
  }

  const out: Record<string, unknown> = {};

  if (value instanceof Error) {
    out.name = value.name;
    out.message = redactSensitiveText(value.message);
    if (value.stack) {
      out.stack = redactSensitiveText(value.stack);
    }
    const errWithCause = value as Error & { cause?: unknown };
    if (errWithCause.cause !== undefined) {
      out.cause = redactSensitiveValue(errWithCause.cause, depth + 1, seen);
    }
  }

  const record = value as Record<string, unknown>;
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

export function redactSensitiveError(err: unknown): unknown {
  return redactSensitiveValue(err);
}

export function sanitizeConnectionError(err: unknown): {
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

  if (err && typeof err === "object") {
    const record = err as Record<string, unknown>;
    if (record.exception instanceof UserOfflineError) {
      return {
        status: "Offline",
        message: "Creator is not live.",
      };
    }
    if (record.exception instanceof InvalidUniqueIdError) {
      return {
        status: "Error",
        message: "Invalid TikTok username.",
      };
    }
  }

  let rawMsg = "";
  if (err instanceof Error) {
    rawMsg = err.message;
  } else if (err && typeof err === "object") {
    const record = err as Record<string, unknown>;
    if (record.exception instanceof Error && record.exception.message) {
      rawMsg = record.info
        ? `${String(record.info)}: ${record.exception.message}`
        : record.exception.message;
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
    message: msg || "Unable to connect to TikTok LIVE.",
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

    const connectionOptions = {
      processInitialData: false,
      fetchRoomInfoOnConnect: true,
      enableExtendedGiftInfo: true,
    };

    console.log(`[TIKTOK] Connecting to @${username}...`, {
      username,
      fetchRoomInfoOnConnect: connectionOptions.fetchRoomInfoOnConnect,
      enableExtendedGiftInfo: connectionOptions.enableExtendedGiftInfo,
    });
    this.setState({
      status: "Connecting",
      username,
      error: null,
      connectedAt: null,
    });

    const client = new TikTokLiveConnection(username, connectionOptions);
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
      console.error("[TIKTOK] Raw error:", redactSensitiveError(err));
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
      console.error("[TIKTOK] Connection error:", redactSensitiveError(err));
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
