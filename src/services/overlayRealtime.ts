import { useEffect, useState } from "react";
import type {
  OverlayConfigUpdateMessage,
  RealtimeClientMessage,
  RealtimeConnectionStatus,
  RealtimeServerMessage,
} from "../types/realtime";

import type {
  SongRequestOverlaySnapshot,
  SongRequestStateSnapshot,
} from "../types/songRequest";
import type { OMSEvent, OMSGiftEvent, TikTokConnectionState } from "../types/tiktok";

type UpdateListener = (message: OverlayConfigUpdateMessage) => void;
type AlertEventListener = (event: OMSEvent) => void;
type StatusListener = (status: RealtimeConnectionStatus) => void;
type DashboardEventListener = (event: OMSGiftEvent) => void;
type TikTokStatusListener = (state: TikTokConnectionState) => void;
type SongRequestStateListener = (snapshot: SongRequestStateSnapshot) => void;
type SongRequestOverlayListener = (overlay: SongRequestOverlaySnapshot) => void;

export type SubscribeOverlayOptions = {
  overlayType?: string;
  onAlertEvent?: AlertEventListener;
};

export type SendRealtimeOptions = {
  immediate?: boolean;
  debounceMs?: number;
};

const RECONNECT_DELAYS_MS = [1000, 2000, 5000, 10000];
const DEFAULT_DEBOUNCE_MS = 180;

function resolveWebSocketCandidates(): string[] {
  if (typeof window === "undefined") {
    return [];
  }

  const envWsUrl = (import.meta.env.VITE_WS_URL as string | undefined)?.trim();
  const envWsPort =
    (import.meta.env.VITE_WS_PORT as string | undefined)?.trim() || "3001";
  const envBaseUrl = (
    import.meta.env.VITE_OVERLAY_BASE_URL as string | undefined
  )?.trim();

  const isHttpsPage = window.location.protocol === "https:";
  const wsProtocol = isHttpsPage ? "wss:" : "ws:";
  const sameOriginWs = `${wsProtocol}//${window.location.host}/ws`;
  const hostname = window.location.hostname.toLowerCase();
  const isLoopbackAccess =
    hostname === "oms.local" ||
    hostname === "oms.localhost" ||
    hostname.endsWith(".localhost") ||
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "::1";

  const candidates: string[] = [];

  if (envWsUrl) {
    // Avoid browser mixed-content rejection if page is served via HTTPS while env has ws://
    if (isHttpsPage && envWsUrl.startsWith("ws://")) {
      candidates.push(sameOriginWs);
    } else {
      candidates.push(envWsUrl.replace(/\/+$/, ""));
    }
  } else if (isLoopbackAccess) {
    // Primary endpoint uses same-origin /ws (e.g. ws://oms.local:3000/ws)
    candidates.push(sameOriginWs);
    if (!hostname.endsWith(".localhost")) {
      candidates.push(`${wsProtocol}//${window.location.hostname}:${envWsPort}`);
    }
  } else if (envBaseUrl) {
    try {
      const parsed = new URL(envBaseUrl);
      const proto = parsed.protocol === "https:" ? "wss:" : "ws:";
      if (isHttpsPage && proto === "ws:") {
        candidates.push(sameOriginWs);
      } else {
        candidates.push(`${proto}//${parsed.hostname}:${envWsPort}`);
      }
    } catch {
      // Ignore malformed env base URL
    }
  } else {
    candidates.push(`${wsProtocol}//${window.location.hostname}:${envWsPort}`);
  }

  // Fallback to same-origin /ws endpoint (e.g. port 3000/8765 server.ts or Cloud Run proxy)
  if (!candidates.includes(sameOriginWs)) {
    candidates.push(sameOriginWs);
  }

  return candidates;
}

class OverlayRealtimeClient {
  private ws: WebSocket | null = null;
  private status: RealtimeConnectionStatus = "disconnected";
  private subscribers = new Map<string, Set<UpdateListener>>();
  private alertSubscribers = new Map<string, Set<AlertEventListener>>();
  private overlayTypes = new Map<string, string>();
  private dashboardEventListeners = new Set<DashboardEventListener>();
  private tikTokStatusListeners = new Set<TikTokStatusListener>();
  private songRequestStateListeners = new Set<SongRequestStateListener>();
  private songRequestOverlayListeners = new Map<string, Set<SongRequestOverlayListener>>();
  private statusListeners = new Set<StatusListener>();
  private debounceTimers = new Map<string, ReturnType<typeof setTimeout>>();
  private pendingQueuedMessages = new Map<string, OverlayConfigUpdateMessage>();
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private reconnectAttempt = 0;
  private candidateIndex = 0;
  private activeHolders = 0;
  private dashboardSubscribed = false;
  private intentionallyClosed = false;

  getStatus(): RealtimeConnectionStatus {
    return this.status;
  }

  private setStatus(next: RealtimeConnectionStatus): void {
    if (this.status === next) return;
    this.status = next;
    for (const listener of this.statusListeners) {
      listener(next);
    }
  }

  onStatusChange(listener: StatusListener): () => void {
    this.statusListeners.add(listener);
    listener(this.status);
    return () => {
      this.statusListeners.delete(listener);
    };
  }

  acquireConnection(): () => void {
    this.activeHolders += 1;
    this.connectOverlayRealtime();
    return () => {
      this.activeHolders = Math.max(0, this.activeHolders - 1);
      if (this.activeHolders === 0 && this.subscribers.size === 0) {
        this.disconnectOverlayRealtime();
      }
    };
  }

  connectOverlayRealtime(): void {
    if (typeof window === "undefined" || typeof WebSocket === "undefined") {
      return;
    }

    if (
      this.ws &&
      (this.ws.readyState === WebSocket.OPEN ||
        this.ws.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }

    const candidates = resolveWebSocketCandidates();
    if (candidates.length === 0) return;

    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }

    this.intentionallyClosed = false;
    this.setStatus("connecting");

    const url = candidates[this.candidateIndex % candidates.length];
    let socket: WebSocket;
    try {
      socket = new WebSocket(url);
    } catch {
      this.scheduleReconnect(candidates.length);
      return;
    }

    this.ws = socket;

    socket.onopen = () => {
      this.reconnectAttempt = 0;
      this.setStatus("connected");

      // Re-subscribe all active overlay channels
      for (const overlayId of this.subscribers.keys()) {
        const overlayType = this.overlayTypes.get(overlayId);
        this.sendRaw({
          type: "subscribe",
          overlayId,
          ...(overlayType ? { overlayType } : {}),
        });
      }

      if (this.dashboardSubscribed) {
        this.sendRaw({ type: "subscribe-dashboard" });
      }

      // Flush any updates queued while disconnected
      for (const msg of this.pendingQueuedMessages.values()) {
        this.sendRaw(msg);
      }
      this.pendingQueuedMessages.clear();
    };

    socket.onmessage = (event) => {
      let parsed: RealtimeServerMessage;
      try {
        parsed = JSON.parse(String(event.data)) as RealtimeServerMessage;
      } catch {
        return;
      }

      if (!parsed || typeof parsed !== "object") return;

      if (
        parsed.type === "overlay-config-update" &&
        typeof parsed.overlayId === "string"
      ) {
        const listeners = this.subscribers.get(parsed.overlayId);
        if (listeners) {
          for (const listener of listeners) {
            listener(parsed);
          }
        }
        return;
      }

      if (
        parsed.type === "overlay-alert-event" &&
        typeof parsed.overlayId === "string" &&
        parsed.event
      ) {
        const listeners = this.alertSubscribers.get(parsed.overlayId);
        if (listeners) {
          for (const listener of listeners) {
            listener(parsed.event);
          }
        }
        return;
      }

      if (parsed.type === "oms-event" && parsed.event) {
        for (const listener of this.dashboardEventListeners) {
          listener(parsed.event);
        }
        return;
      }

      if (parsed.type === "tiktok-status" && parsed.state) {
        for (const listener of this.tikTokStatusListeners) {
          listener(parsed.state);
        }
        return;
      }

      if (parsed.type === "song-request-state" && parsed.snapshot) {
        for (const listener of this.songRequestStateListeners) {
          listener(parsed.snapshot);
        }
        return;
      }

      if (parsed.type === "song-request-overlay-update" && parsed.overlay) {
        for (const listeners of this.songRequestOverlayListeners.values()) {
          for (const listener of listeners) {
            listener(parsed.overlay);
          }
        }
      }
    };

    socket.onerror = () => {
      // Errors trigger onclose which handles backoff reconnection cleanly
    };

    socket.onclose = () => {
      if (this.ws === socket) {
        this.ws = null;
      }
      this.setStatus("disconnected");

      if (
        !this.intentionallyClosed &&
        (this.subscribers.size > 0 ||
          this.activeHolders > 0 ||
          this.dashboardSubscribed)
      ) {
        this.scheduleReconnect(candidates.length);
      }
    };
  }

  private scheduleReconnect(candidateCount: number): void {
    if (this.reconnectTimer) return;

    const delay =
      RECONNECT_DELAYS_MS[
        Math.min(this.reconnectAttempt, RECONNECT_DELAYS_MS.length - 1)
      ];

    // Rotate candidate URL on failure (e.g. oms.local:3001 -> same-origin /ws)
    if (candidateCount > 1) {
      this.candidateIndex = (this.candidateIndex + 1) % candidateCount;
    }
    this.reconnectAttempt += 1;

    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      if (
        !this.intentionallyClosed &&
        (this.subscribers.size > 0 ||
          this.activeHolders > 0 ||
          this.dashboardSubscribed)
      ) {
        this.connectOverlayRealtime();
      }
    }, delay);
  }

  subscribeOverlay(
    overlayId: string,
    onUpdate: UpdateListener,
    options?: SubscribeOverlayOptions
  ): () => void {
    const normalizedId = overlayId.trim();
    if (!normalizedId) {
      return () => {};
    }

    let listeners = this.subscribers.get(normalizedId);
    const isFirstForChannel = !listeners;
    if (!listeners) {
      listeners = new Set();
      this.subscribers.set(normalizedId, listeners);
    }
    listeners.add(onUpdate);

    if (options?.overlayType) {
      this.overlayTypes.set(normalizedId, options.overlayType);
    }

    if (options?.onAlertEvent) {
      let alertSet = this.alertSubscribers.get(normalizedId);
      if (!alertSet) {
        alertSet = new Set();
        this.alertSubscribers.set(normalizedId, alertSet);
      }
      alertSet.add(options.onAlertEvent);
    }

    this.connectOverlayRealtime();

    if (isFirstForChannel && this.ws?.readyState === WebSocket.OPEN) {
      const overlayType = this.overlayTypes.get(normalizedId);
      this.sendRaw({
        type: "subscribe",
        overlayId: normalizedId,
        ...(overlayType ? { overlayType } : {}),
      });
    }

    return () => {
      const current = this.subscribers.get(normalizedId);
      if (current) {
        current.delete(onUpdate);
        if (current.size === 0) {
          this.subscribers.delete(normalizedId);
        }
      }

      if (options?.onAlertEvent) {
        const currentAlerts = this.alertSubscribers.get(normalizedId);
        if (currentAlerts) {
          currentAlerts.delete(options.onAlertEvent);
          if (currentAlerts.size === 0) {
            this.alertSubscribers.delete(normalizedId);
          }
        }
      }

      if (!this.subscribers.has(normalizedId)) {
        this.overlayTypes.delete(normalizedId);
        if (this.ws?.readyState === WebSocket.OPEN) {
          this.sendRaw({ type: "unsubscribe", overlayId: normalizedId });
        }
      }

      if (
        this.subscribers.size === 0 &&
        this.activeHolders === 0 &&
        !this.dashboardSubscribed
      ) {
        this.disconnectOverlayRealtime();
      }
    };
  }

  subscribeSongRequestOverlay(
    overlayId: string,
    overlayType: "song-now-playing" | "song-queue" | "song-playlist",
    onOverlayUpdate: SongRequestOverlayListener
  ): () => void {
    const normalizedId = overlayId.trim() || overlayType;
    let listeners = this.songRequestOverlayListeners.get(normalizedId);
    if (!listeners) {
      listeners = new Set();
      this.songRequestOverlayListeners.set(normalizedId, listeners);
    }
    listeners.add(onOverlayUpdate);

    const unsubChannel = this.subscribeOverlay(
      normalizedId,
      () => {
        // Channel membership keeps socket open and delivers song-request-overlay-update
      },
      { overlayType }
    );

    return () => {
      const set = this.songRequestOverlayListeners.get(normalizedId);
      if (set) {
        set.delete(onOverlayUpdate);
        if (set.size === 0) {
          this.songRequestOverlayListeners.delete(normalizedId);
        }
      }
      unsubChannel();
    };
  }

  subscribeDashboardFeed(handlers: {
    onGiftEvent?: DashboardEventListener;
    onTikTokStatus?: TikTokStatusListener;
    onSongRequestState?: SongRequestStateListener;
  }): () => void {
    if (handlers.onGiftEvent) {
      this.dashboardEventListeners.add(handlers.onGiftEvent);
    }
    if (handlers.onTikTokStatus) {
      this.tikTokStatusListeners.add(handlers.onTikTokStatus);
    }
    if (handlers.onSongRequestState) {
      this.songRequestStateListeners.add(handlers.onSongRequestState);
    }

    const wasSubscribed = this.dashboardSubscribed;
    this.dashboardSubscribed = true;
    this.connectOverlayRealtime();

    if (!wasSubscribed && this.ws?.readyState === WebSocket.OPEN) {
      this.sendRaw({ type: "subscribe-dashboard" });
    }

    return () => {
      if (handlers.onGiftEvent) {
        this.dashboardEventListeners.delete(handlers.onGiftEvent);
      }
      if (handlers.onTikTokStatus) {
        this.tikTokStatusListeners.delete(handlers.onTikTokStatus);
      }
      if (handlers.onSongRequestState) {
        this.songRequestStateListeners.delete(handlers.onSongRequestState);
      }

      if (
        this.dashboardEventListeners.size === 0 &&
        this.tikTokStatusListeners.size === 0 &&
        this.songRequestStateListeners.size === 0
      ) {
        this.dashboardSubscribed = false;
        if (this.ws?.readyState === WebSocket.OPEN) {
          this.sendRaw({ type: "unsubscribe-dashboard" });
        }
        if (this.subscribers.size === 0 && this.activeHolders === 0) {
          this.disconnectOverlayRealtime();
        }
      }
    };
  }

  sendOverlayConfigUpdate(
    overlayId: string,
    config: Record<string, unknown>,
    enabled?: boolean,
    updatedAt?: string,
    options?: SendRealtimeOptions
  ): void {
    const normalizedId = overlayId.trim();
    if (!normalizedId) return;

    const payload: OverlayConfigUpdateMessage = {
      type: "overlay-config-update",
      overlayId: normalizedId,
      config,
      enabled,
      updatedAt: updatedAt ?? new Date().toISOString(),
    };

    const existingTimer = this.debounceTimers.get(normalizedId);
    if (existingTimer) {
      clearTimeout(existingTimer);
      this.debounceTimers.delete(normalizedId);
    }

    if (options?.immediate) {
      this.dispatchConfigUpdate(payload);
      return;
    }

    const waitMs = options?.debounceMs ?? DEFAULT_DEBOUNCE_MS;
    const timer = setTimeout(() => {
      this.debounceTimers.delete(normalizedId);
      this.dispatchConfigUpdate(payload);
    }, waitMs);

    this.debounceTimers.set(normalizedId, timer);
  }

  private dispatchConfigUpdate(payload: OverlayConfigUpdateMessage): void {
    this.connectOverlayRealtime();

    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.sendRaw(payload);
    } else {
      this.pendingQueuedMessages.set(payload.overlayId, payload);
    }
  }

  private sendRaw(message: RealtimeClientMessage): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    try {
      this.ws.send(JSON.stringify(message));
    } catch {
      // Ignore transient socket send failures
    }
  }

  disconnectOverlayRealtime(): void {
    this.intentionallyClosed = true;

    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }

    for (const timer of this.debounceTimers.values()) {
      clearTimeout(timer);
    }
    this.debounceTimers.clear();

    if (this.ws) {
      const target = this.ws;
      this.ws = null;
      try {
        target.close();
      } catch {
        // Ignore close errors
      }
    }

    this.setStatus("disconnected");
  }
}

export const overlayRealtime = new OverlayRealtimeClient();

export const connectOverlayRealtime = () =>
  overlayRealtime.connectOverlayRealtime();

export const subscribeOverlay = (
  overlayId: string,
  onUpdate: UpdateListener,
  options?: SubscribeOverlayOptions
) => overlayRealtime.subscribeOverlay(overlayId, onUpdate, options);

export const sendOverlayConfigUpdate = (
  overlayId: string,
  config: Record<string, unknown>,
  enabled?: boolean,
  updatedAt?: string,
  options?: SendRealtimeOptions
) =>
  overlayRealtime.sendOverlayConfigUpdate(
    overlayId,
    config,
    enabled,
    updatedAt,
    options
  );

export const disconnectOverlayRealtime = () =>
  overlayRealtime.disconnectOverlayRealtime();

export const subscribeDashboardFeed = (handlers: {
  onGiftEvent?: DashboardEventListener;
  onTikTokStatus?: TikTokStatusListener;
  onSongRequestState?: SongRequestStateListener;
}) => overlayRealtime.subscribeDashboardFeed(handlers);

export const subscribeSongRequestOverlay = (
  overlayId: string,
  overlayType: "song-now-playing" | "song-queue" | "song-playlist",
  onOverlayUpdate: SongRequestOverlayListener
) =>
  overlayRealtime.subscribeSongRequestOverlay(
    overlayId,
    overlayType,
    onOverlayUpdate
  );

export const onOverlayRealtimeStatusChange = (listener: StatusListener) =>
  overlayRealtime.onStatusChange(listener);

export function useRealtimeStatus(): RealtimeConnectionStatus {
  const [status, setStatus] = useState<RealtimeConnectionStatus>(() =>
    overlayRealtime.getStatus()
  );

  useEffect(() => {
    const release = overlayRealtime.acquireConnection();
    const unsubStatus = overlayRealtime.onStatusChange(setStatus);
    return () => {
      unsubStatus();
      release();
    };
  }, []);

  return status;
}
