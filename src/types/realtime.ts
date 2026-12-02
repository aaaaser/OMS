export type RealtimeConnectionStatus =
  | "connected"
  | "connecting"
  | "disconnected";

export type OverlaySubscribeMessage = {
  type: "subscribe";
  overlayId: string;
};

export type OverlayUnsubscribeMessage = {
  type: "unsubscribe";
  overlayId: string;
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

export type SubscribedAckMessage = {
  type: "subscribed";
  overlayId: string;
  channel: string;
};

export type RealtimeClientMessage =
  | OverlaySubscribeMessage
  | OverlayUnsubscribeMessage
  | OverlayConfigUpdateMessage
  | FutureOverlayEventMessage;

export type RealtimeServerMessage =
  | SubscribedAckMessage
  | OverlayConfigUpdateMessage
  | FutureOverlayEventMessage;
