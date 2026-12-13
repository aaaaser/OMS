import type {
  SongRequestOverlaySnapshot,
  SongRequestStateSnapshot,
} from "./songRequest";
import type {
  OMSEvent,
  OMSEventType,
  OMSGiftEvent,
  TikTokConnectionState,
} from "./tiktok";

export type RealtimeConnectionStatus =
  | "connected"
  | "connecting"
  | "disconnected";

export type OverlaySubscribeMessage = {
  type: "subscribe";
  overlayId: string;
  overlayType?: string;
};

export type OverlayUnsubscribeMessage = {
  type: "unsubscribe";
  overlayId: string;
};

export type DashboardSubscribeMessage = {
  type: "subscribe-dashboard";
};

export type DashboardUnsubscribeMessage = {
  type: "unsubscribe-dashboard";
};

export type OverlayConfigUpdateMessage = {
  type: "overlay-config-update";
  overlayId: string;
  config: Record<string, unknown>;
  enabled?: boolean;
  updatedAt?: string;
};

export type FutureOverlayEventMessage = {
  type: "event";
  overlayId?: string;
  event: {
    type: string;
    username?: string;
    giftName?: string;
    quantity?: number;
    comment?: string;
    count?: number;
    [key: string]: unknown;
  };
};

export type OverlayAlertEventMessage = {
  type: "overlay-alert-event";
  overlayId: string;
  overlayType: OMSEventType;
  event: OMSEvent;
};

export type SubscribedAckMessage = {
  type: "subscribed";
  overlayId: string;
  channel: string;
};

export type DashboardOmsEventMessage = {
  type: "oms-event";
  event: OMSGiftEvent;
};

export type DashboardTikTokStatusMessage = {
  type: "tiktok-status";
  state: TikTokConnectionState;
};

export type SongRequestStateMessage = {
  type: "song-request-state";
  snapshot: SongRequestStateSnapshot;
};

export type SongRequestOverlayUpdateMessage = {
  type: "song-request-overlay-update";
  overlay: SongRequestOverlaySnapshot;
};

export type RealtimeClientMessage =
  | OverlaySubscribeMessage
  | OverlayUnsubscribeMessage
  | DashboardSubscribeMessage
  | DashboardUnsubscribeMessage
  | OverlayConfigUpdateMessage
  | FutureOverlayEventMessage;

export type RealtimeServerMessage =
  | SubscribedAckMessage
  | OverlayConfigUpdateMessage
  | OverlayAlertEventMessage
  | FutureOverlayEventMessage
  | DashboardOmsEventMessage
  | DashboardTikTokStatusMessage
  | SongRequestStateMessage
  | SongRequestOverlayUpdateMessage;
