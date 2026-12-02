import {
  OverlayAnimationType,
  OverlayConfig,
  OverlayEventType,
  OverlayPosition,
  OverlayTriggerPayload,
} from "../types/stream";

export type EventOverlayMeta = {
  eventType: OverlayEventType;
  label: string;
  pageTitle: string;
  pageSubtitle: string;
  testButtonLabel: string;
  defaultSamplePayload: OverlayTriggerPayload;
};

export const OVERLAY_EVENT_ORDER: OverlayEventType[] = [
  "follow",
  "comment",
  "gift",
  "like",
  "share",
  "subscribe",
];

export const OVERLAY_EVENT_META: Record<OverlayEventType, EventOverlayMeta> = {
  follow: {
    eventType: "follow",
    label: "Follow",
    pageTitle: "Follow Overlay",
    pageSubtitle: "Create and customize your follower alert",
    testButtonLabel: "Test Follow",
    defaultSamplePayload: {
      type: "follow",
      username: "@Khwari",
    },
  },
  comment: {
    eventType: "comment",
    label: "Comment",
    pageTitle: "Comment Overlay",
    pageSubtitle: "Design how featured viewer comments appear on stream",
    testButtonLabel: "Test Comment",
    defaultSamplePayload: {
      type: "comment",
      username: "@viewer01",
      comment: "Mantap stream-nya!",
    },
  },
  gift: {
    eventType: "gift",
    label: "Gift",
    pageTitle: "Gift Overlay",
    pageSubtitle: "Configure celebratory alerts for gifts and combos",
    testButtonLabel: "Test Gift",
    defaultSamplePayload: {
      type: "gift",
      username: "@viewer123",
      giftName: "Rose",
      quantity: 5,
    },
  },
  like: {
    eventType: "like",
    label: "Like",
    pageTitle: "Like Overlay",
    pageSubtitle: "Display milestone like bursts and tap streaks",
    testButtonLabel: "Test Like",
    defaultSamplePayload: {
      type: "like",
      username: "@viewer01",
      count: 25,
    },
  },
  share: {
    eventType: "share",
    label: "Share",
    pageTitle: "Share Overlay",
    pageSubtitle: "Highlight viewers who share your live broadcast",
    testButtonLabel: "Test Share",
    defaultSamplePayload: {
      type: "share",
      username: "@viewer02",
    },
  },
  subscribe: {
    eventType: "subscribe",
    label: "Subscribe",
    pageTitle: "Subscribe Overlay",
    pageSubtitle: "Celebrate new channel subscribers and renewals",
    testButtonLabel: "Test Subscribe",
    defaultSamplePayload: {
      type: "subscribe",
      username: "@viewer02",
    },
  },
};

export const DEFAULT_OVERLAY_CONFIGS: Record<OverlayEventType, OverlayConfig> = {
  follow: {
    id: "cfg-follow",
    eventType: "follow",
    styleId: "follow-neon",
    enabled: true,
    text: {
      title: "JUST FOLLOWED!",
      username: "@Khwari",
    },
    typography: {
      fontFamily: "Plus Jakarta Sans",
      fontSize: 28,
      fontWeight: "Bold",
      color: "#FFFFFF",
    },
    background: {
      enabled: true,
      color: "#101223",
      opacity: 92,
    },
    position: "Bottom Center",
    animation: {
      entrance: "Slide Up",
      exit: "Fade",
      duration: 5,
    },
    sound: {
      enabled: true,
      volume: 75,
      file: "Default Chime.wav",
    },
  },
  comment: {
    id: "cfg-comment",
    eventType: "comment",
    styleId: "comment-chat-bubble",
    enabled: true,
    text: {
      title: "Mantap stream-nya!",
      username: "@viewer01",
    },
    typography: {
      fontFamily: "DM Sans",
      fontSize: 22,
      fontWeight: "SemiBold",
      color: "#F8FAFC",
    },
    background: {
      enabled: true,
      color: "#0F172A",
      opacity: 90,
    },
    position: "Bottom Left",
    animation: {
      entrance: "Slide Left",
      exit: "Fade",
      duration: 6,
    },
    sound: {
      enabled: false,
      volume: 55,
      file: "Soft Pop.wav",
    },
    maxComments: 5,
    showTimestamp: true,
  },
  gift: {
    id: "cfg-gift",
    eventType: "gift",
    styleId: "gift-celebration",
    enabled: true,
    text: {
      title: "sent Rose × 5",
      username: "@viewer123",
    },
    typography: {
      fontFamily: "Plus Jakarta Sans",
      fontSize: 30,
      fontWeight: "Bold",
      color: "#FEF3C7",
    },
    background: {
      enabled: true,
      color: "#1A140B",
      opacity: 94,
    },
    position: "Top Center",
    animation: {
      entrance: "Pop",
      exit: "Zoom",
      duration: 6,
    },
    sound: {
      enabled: true,
      volume: 85,
      file: "Arcade Coin.wav",
    },
  },
  like: {
    id: "cfg-like",
    eventType: "like",
    styleId: "like-floating-hearts",
    enabled: true,
    text: {
      title: "❤️ +25 Likes",
      username: "@viewer01",
    },
    typography: {
      fontFamily: "DM Sans",
      fontSize: 24,
      fontWeight: "Bold",
      color: "#FFE4E6",
    },
    background: {
      enabled: true,
      color: "#1C1016",
      opacity: 88,
    },
    position: "Bottom Right",
    animation: {
      entrance: "Bounce",
      exit: "Fade",
      duration: 4,
    },
    sound: {
      enabled: true,
      volume: 60,
      file: "Soft Pop.wav",
    },
  },
  share: {
    id: "cfg-share",
    eventType: "share",
    styleId: "share-social-pop",
    enabled: true,
    text: {
      title: "shared your LIVE",
      username: "@viewer02",
    },
    typography: {
      fontFamily: "Plus Jakarta Sans",
      fontSize: 24,
      fontWeight: "SemiBold",
      color: "#ECFDF5",
    },
    background: {
      enabled: true,
      color: "#0D1A16",
      opacity: 90,
    },
    position: "Top Right",
    animation: {
      entrance: "Slide Down",
      exit: "Fade",
      duration: 5,
    },
    sound: {
      enabled: true,
      volume: 70,
      file: "Crystal Bell.wav",
    },
  },
  subscribe: {
    id: "cfg-subscribe",
    eventType: "subscribe",
    styleId: "subscribe-premium",
    enabled: true,
    text: {
      title: "SUBSCRIBED!",
      username: "@viewer02",
    },
    typography: {
      fontFamily: "Plus Jakarta Sans",
      fontSize: 32,
      fontWeight: "Bold",
      color: "#FFFFFF",
    },
    background: {
      enabled: true,
      color: "#151125",
      opacity: 95,
    },
    position: "Center",
    animation: {
      entrance: "Zoom",
      exit: "Fade",
      duration: 7,
    },
    sound: {
      enabled: true,
      volume: 90,
      file: "Broadcast Sting.wav",
    },
  },
};

export const FONT_FAMILY_OPTIONS = [
  "Plus Jakarta Sans",
  "DM Sans",
  "Inter",
  "JetBrains Mono",
  "System UI",
];

export const FONT_WEIGHT_OPTIONS = ["Regular", "Medium", "SemiBold", "Bold"];

export const POSITION_OPTIONS: OverlayPosition[] = [
  "Top Left",
  "Top Center",
  "Top Right",
  "Center Left",
  "Center",
  "Center Right",
  "Bottom Left",
  "Bottom Center",
  "Bottom Right",
];

export const ANIMATION_OPTIONS: OverlayAnimationType[] = [
  "Fade",
  "Slide Up",
  "Slide Down",
  "Slide Left",
  "Slide Right",
  "Zoom",
  "Bounce",
  "Pop",
];

export const SOUND_FILE_OPTIONS = [
  "Default Chime.wav",
  "Soft Pop.wav",
  "Arcade Coin.wav",
  "Broadcast Sting.wav",
  "Crystal Bell.wav",
];
