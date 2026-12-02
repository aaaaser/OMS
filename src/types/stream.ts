export type OverlayType =
  | "follow"
  | "comment"
  | "gift"
  | "like"
  | "share"
  | "subscriber"
  | "custom";

export type OverlayEventType =
  | "follow"
  | "comment"
  | "gift"
  | "like"
  | "share"
  | "subscribe";

export type OverlayTemplate = "Default" | "Minimal" | "Compact" | "Broadcast";

export type EventStatus = "pending" | "processed" | "failed";

export type StreamEvent = {
  id: string;
  type: OverlayType;
  username: string;
  message?: string;
  value?: number;
  timestamp: string;
  relativeTime: string;
  status: EventStatus;
};

export type Overlay = {
  id: string;
  name: string;
  type: OverlayType;
  template: OverlayTemplate;
  active: boolean;
  resolution: string;
  updatedAt: string;
  description: string;
};

export type ServerStatusState = "online" | "offline";

export type AppSettings = {
  appName: string;
  theme: "Dark";
  localServerStatus: ServerStatusState;
  localServerPort: number;
};

export type OverlayStyleVariant =
  | "minimal"
  | "neon"
  | "gaming"
  | "elegant"
  | "pop"
  | "bubble"
  | "social"
  | "celebration"
  | "premium"
  | "explosion"
  | "cute"
  | "hearts"
  | "royal";

export type OverlayStyle = {
  id: string;
  name: string;
  eventType: OverlayEventType;
  description: string;
  thumbnail?: string;
  active: boolean;
  variant: OverlayStyleVariant;
  accentColor: string;
  defaultBgColor: string;
};

export type OverlayPosition =
  | "Top Left"
  | "Top Center"
  | "Top Right"
  | "Center Left"
  | "Center"
  | "Center Right"
  | "Bottom Left"
  | "Bottom Center"
  | "Bottom Right";

export type OverlayAnimationType =
  | "Fade"
  | "Slide Up"
  | "Slide Down"
  | "Slide Left"
  | "Slide Right"
  | "Zoom"
  | "Bounce"
  | "Pop";

export type OverlayConfig = {
  id: string;
  eventType: OverlayEventType;
  styleId: string;
  enabled: boolean;
  text: {
    title: string;
    username: string;
  };
  typography: {
    fontFamily: string;
    fontSize: number;
    fontWeight: string;
    color: string;
  };
  background: {
    enabled: boolean;
    color: string;
    opacity: number;
  };
  position: OverlayPosition;
  animation: {
    entrance: OverlayAnimationType;
    exit: OverlayAnimationType;
    duration: number;
  };
  sound: {
    enabled: boolean;
    volume: number;
    file?: string;
  };
  maxComments?: 5 | 10;
  showTimestamp?: boolean;
};

export type FollowEventData = {
  username: string;
};

export type CommentEventData = {
  username: string;
  comment: string;
};

export type GiftEventData = {
  username: string;
  giftName: string;
  quantity: number;
};

export type LikeEventData = {
  username: string;
  count: number;
};

export type ShareEventData = {
  username: string;
};

export type SubscribeEventData = {
  username: string;
};

export type OverlayTriggerPayload =
  | ({ type: "follow" } & FollowEventData)
  | ({ type: "comment" } & CommentEventData)
  | ({ type: "gift" } & GiftEventData)
  | ({ type: "like" } & LikeEventData)
  | ({ type: "share" } & ShareEventData)
  | ({ type: "subscribe" } & SubscribeEventData);
