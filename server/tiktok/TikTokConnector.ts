import { UserNotFound, UserOffline } from "tiklive/core";
import type {
  OMSEvent,
  TikTokConnectionState,
  TikTokConnectionStatus,
} from "../../src/types/tiktok.ts";
import type { OMSEventBus } from "../events/OMSEventBus.ts";
import {
  startTikLiveStream,
  type TikLiveAdapterHandle,
} from "./TikLiveAdapter.ts";
import {
  normalizeTikLiveEvent,
  normalizeTikTokUsername,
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

function hasErrorTag(err: unknown, tag: string): boolean {
  if (!err || typeof err !== "object") return false;
  const record = err as Record<string, unknown>;
  return record._tag === tag;
}

export function sanitizeConnectionError(err: unknown): {
  status: TikTokConnectionStatus;
  message: string;
} {
  if (err instanceof UserOffline || hasErrorTag(err, "UserOffline")) {
    return {
      status: "Offline",
      message: "Creator is not live.",
    };
  }
  if (err instanceof UserNotFound || hasErrorTag(err, "UserNotFound")) {
    return {
      status: "Error",
      message: "Invalid TikTok username.",
    };
  }

  if (err && typeof err === "object") {
    const record = err as Record<string, unknown>;
    if (
      record.exception instanceof UserOffline ||
      hasErrorTag(record.exception, "UserOffline")
    ) {
      return {
        status: "Offline",
        message: "Creator is not live.",
      };
    }
    if (
      record.exception instanceof UserNotFound ||
      hasErrorTag(record.exception, "UserNotFound")
    ) {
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
  private activeStream: TikLiveAdapterHandle | null = null;
  private eventBus: OMSEventBus;
  private statusListeners = new Set<TikTokStatusListener>();
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private reconnectAttempt = 0;
  private manualDisconnect = false;
  private connectionSeq = 0;
  private pendingInitialResolve: ((state: TikTokConnectionState) => void) | null =
    null;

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

  private resolvePendingInitial(): void {
    if (this.pendingInitialResolve) {
      const resolve = this.pendingInitialResolve;
      this.pendingInitialResolve = null;
      resolve(this.getState());
    }
  }

  private async teardownCurrentConnection(): Promise<void> {
    this.resolvePendingInitial();

    if (this.activeStream) {
      const target = this.activeStream;
      this.activeStream = null;
      try {
        await target.stop();
      } catch {
        // Ignore adapter stop errors during teardown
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
      const msg =
        err instanceof Error ? err.message : "Invalid TikTok username.";
      console.error("[TIKTOK] Invalid TikTok username.");
      this.setState({
        status: "Error",
        error: msg,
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
    await this.teardownCurrentConnection();

    if (currentSeq !== this.connectionSeq || this.manualDisconnect) {
      return this.getState();
    }

    console.log(`[TIKTOK] Connecting to @${username}...`);
    this.setState({
      status: "Connecting",
      username,
      error: null,
      connectedAt: null,
    });

    const initialAttemptPromise = new Promise<TikTokConnectionState>(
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
        const now = new Date().toISOString();

        console.log("[TIKTOK] Connected.");
        if (isLive) {
          console.log("[TIKTOK] LIVE detected");
        }

        this.setState({
          status: isLive ? "LIVE" : "Connected",
          username,
          connectedAt: now,
          error: null,
        });
        resolveInitialForSeq();
      },

      onLiveEvent: (rawEvent) => {
        if (currentSeq !== this.connectionSeq || this.manualDisconnect) return;

        const normalized: OMSEvent | null = normalizeTikLiveEvent(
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
          connectedAt: null,
        });
        resolveInitialForSeq();
      },

      onDisconnected: () => {
        if (currentSeq !== this.connectionSeq) return;
        console.log("[TIKTOK] Disconnected");
        const wasActive =
          this.state.status === "LIVE" || this.state.status === "Connected";
        this.activeStream = null;

        if (this.manualDisconnect) {
          this.setState({
            status: "Disconnected",
            connectedAt: null,
            error: null,
          });
          resolveInitialForSeq();
          return;
        }

        this.setState({
          status: "Disconnected",
          connectedAt: null,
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
          connectedAt: null,
        });
        resolveInitialForSeq();
      },
    });

    if (currentSeq === this.connectionSeq && !this.manualDisconnect) {
      this.activeStream = handle;
    } else {
      void handle.stop();
      resolveInitialForSeq();
    }

    return initialAttemptPromise;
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
    await this.teardownCurrentConnection();

    console.log("[TIKTOK] Disconnected");
    this.setState({
      status: "Disconnected",
      connectedAt: null,
      error: null,
    });

    return this.getState();
  }
}
