export type TikTokConnectionStatus =
  | "Disconnected"
  | "Connecting"
  | "Connected"
  | "LIVE"
  | "Offline"
  | "Error";

export type OMSEventType = "gift";

export type OMSEventSource = "tiktok" | "test";

export type OMSGiftEvent = {
  id: string;
  type: "gift";
  username: string;
  giftName: string;
  quantity: number;
  timestamp: number;
  source: OMSEventSource;
};

export type OMSEvent = OMSGiftEvent;

export type TikTokConnectionState = {
  status: TikTokConnectionStatus;
  username: string | null;
  connectedAt: string | null;
  error: string | null;
  enabled: boolean;
};
