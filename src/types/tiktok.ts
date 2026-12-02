export type TikTokConnectionStatus =
  | "Disconnected"
  | "Connecting"
  | "Connected"
  | "LIVE"
  | "Offline"
  | "Error";

export type OMSEventType =
  | "gift"
  | "comment"
  | "follow"
  | "like"
  | "share"
  | "subscribe";

export type OMSEventSource = "tiktok" | "test";

type OMSEventBase = {
  id: string;
  username: string;
  timestamp: number;
  source: OMSEventSource;
  targetOverlayId?: string;
};

export type OMSGiftEvent = OMSEventBase & {
  type: "gift";
  giftName: string;
  quantity: number;
};

export type OMSCommentEvent = OMSEventBase & {
  type: "comment";
  comment: string;
};

export type OMSFollowEvent = OMSEventBase & {
  type: "follow";
};

export type OMSLikeEvent = OMSEventBase & {
  type: "like";
  count: number;
};

export type OMSShareEvent = OMSEventBase & {
  type: "share";
};

export type OMSSubscribeEvent = OMSEventBase & {
  type: "subscribe";
  subMonth?: number;
};

export type OMSEvent =
  | OMSGiftEvent
  | OMSCommentEvent
  | OMSFollowEvent
  | OMSLikeEvent
  | OMSShareEvent
  | OMSSubscribeEvent;

export type TikTokConnectionState = {
  status: TikTokConnectionStatus;
  username: string | null;
  connectedAt: string | null;
  error: string | null;
  enabled: boolean;
};
