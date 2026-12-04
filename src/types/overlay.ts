import type { OmsTextItem } from "./workspace";

export type CarouselDirection = "up" | "down" | "alternate";

export type CarouselAlignment = "left" | "center" | "right";

export type CarouselBackgroundType = "transparent" | "solid" | "gradient";

export type VerticalTextCarouselPresetId =
  | "minimal"
  | "neon"
  | "gaming"
  | "elegant"
  | "streamer";

export interface VerticalTextCarouselConfig {
  id: string;
  type: "vertical-text-carousel";
  items: string[];
  textItems?: OmsTextItem[];
  animation: {
    interval: number; // seconds between steps (1 - 10)
    transitionDuration: number; // seconds (0.2 - 1.5)
    direction: CarouselDirection;
    infiniteLoop: boolean;
    pauseOnHover: boolean;
  };
  typography: {
    fontFamily: string;
    fontSize: number; // 24 - 120 px
    fontWeight: number; // 400 - 900
    alignment: CarouselAlignment;
  };
  colors: {
    active: string;
    inactive: string;
    activeOpacity: number; // 0 - 100
    inactiveOpacity: number; // 0 - 100
  };
  effects: {
    blur: number; // 0 - 10 px
    spacing: number; // 0 - 100 px
    glowEnabled: boolean;
    glowColor: string;
    glowIntensity: number; // 0 - 100
  };
  background: {
    type: CarouselBackgroundType;
    color?: string;
    color2?: string;
    opacity: number; // 0 - 100
  };
}

export interface VerticalTextCarouselPreset {
  id: VerticalTextCarouselPresetId;
  name: string;
  description: string;
  patch: {
    animation: Partial<VerticalTextCarouselConfig["animation"]>;
    typography: Partial<VerticalTextCarouselConfig["typography"]>;
    colors: Partial<VerticalTextCarouselConfig["colors"]>;
    effects: Partial<VerticalTextCarouselConfig["effects"]>;
    background: Partial<VerticalTextCarouselConfig["background"]>;
  };
}

export const DEFAULT_CAROUSEL_ITEMS: string[] = [
  "RVTIK STREAM",
  "TECH REVIEWS",
  "TUTORIALS",
  "PODCASTING",
  "STREAMING",
];

export const DEFAULT_VERTICAL_CAROUSEL_CONFIG: VerticalTextCarouselConfig = {
  id: "vtc-main",
  type: "vertical-text-carousel",
  items: [...DEFAULT_CAROUSEL_ITEMS],
  animation: {
    interval: 3.0,
    transitionDuration: 0.6,
    direction: "up",
    infiniteLoop: true,
    pauseOnHover: false,
  },
  typography: {
    fontFamily: "Inter",
    fontSize: 52,
    fontWeight: 700,
    alignment: "center",
  },
  colors: {
    active: "#FFFFFF",
    inactive: "#FFFFFF",
    activeOpacity: 100,
    inactiveOpacity: 50,
  },
  effects: {
    blur: 2,
    spacing: 20,
    glowEnabled: false,
    glowColor: "#7C5CFF",
    glowIntensity: 40,
  },
  background: {
    type: "transparent",
    color: "#090A0F",
    color2: "#1B1638",
    opacity: 85,
  },
};

export const VERTICAL_CAROUSEL_PRESETS: VerticalTextCarouselPreset[] = [
  {
    id: "minimal",
    name: "Minimal",
    description: "White, clean, no glow, low blur",
    patch: {
      animation: { transitionDuration: 0.6 },
      typography: { fontFamily: "Inter", fontWeight: 700 },
      colors: {
        active: "#FFFFFF",
        inactive: "#FFFFFF",
        activeOpacity: 100,
        inactiveOpacity: 45,
      },
      effects: { blur: 1, glowEnabled: false, glowIntensity: 0 },
      background: { type: "transparent", opacity: 0 },
    },
  },
  {
    id: "neon",
    name: "Neon",
    description: "Bright active text, glow, dark contrast",
    patch: {
      animation: { transitionDuration: 0.5 },
      typography: { fontFamily: "Montserrat", fontWeight: 800 },
      colors: {
        active: "#C4B5FD",
        inactive: "#94A3B8",
        activeOpacity: 100,
        inactiveOpacity: 40,
      },
      effects: {
        blur: 3,
        glowEnabled: true,
        glowColor: "#7C5CFF",
        glowIntensity: 75,
      },
      background: {
        type: "solid",
        color: "#090A14",
        opacity: 85,
      },
    },
  },
  {
    id: "gaming",
    name: "Gaming",
    description: "Bold font, high contrast, fast transition",
    patch: {
      animation: { interval: 2.0, transitionDuration: 0.35 },
      typography: { fontFamily: "Montserrat", fontWeight: 900 },
      colors: {
        active: "#38BDF8",
        inactive: "#E2E8F0",
        activeOpacity: 100,
        inactiveOpacity: 45,
      },
      effects: {
        blur: 2,
        glowEnabled: true,
        glowColor: "#0EA5E9",
        glowIntensity: 55,
      },
      background: {
        type: "gradient",
        color: "#0B1120",
        color2: "#1E1B4B",
        opacity: 80,
      },
    },
  },
  {
    id: "elegant",
    name: "Elegant",
    description: "Thin font, soft transition, minimal blur",
    patch: {
      animation: { interval: 4.0, transitionDuration: 0.9 },
      typography: { fontFamily: "Poppins", fontWeight: 400 },
      colors: {
        active: "#FEF3C7",
        inactive: "#D6D3D1",
        activeOpacity: 100,
        inactiveOpacity: 40,
      },
      effects: { blur: 1, glowEnabled: false, glowIntensity: 20 },
      background: { type: "transparent", opacity: 60 },
    },
  },
  {
    id: "streamer",
    name: "Streamer",
    description: "Bold, high contrast, glow, smooth motion",
    patch: {
      animation: { interval: 3.0, transitionDuration: 0.6 },
      typography: { fontFamily: "Poppins", fontWeight: 800 },
      colors: {
        active: "#FFFFFF",
        inactive: "#CBD5E1",
        activeOpacity: 100,
        inactiveOpacity: 50,
      },
      effects: {
        blur: 2,
        glowEnabled: true,
        glowColor: "#8B5CF6",
        glowIntensity: 50,
      },
      background: { type: "transparent", opacity: 75 },
    },
  },
];

export const CAROUSEL_FONT_OPTIONS = [
  "Inter",
  "Poppins",
  "Montserrat",
  "Roboto",
  "Arial",
  "System",
];

export const CAROUSEL_WEIGHT_OPTIONS = [400, 500, 600, 700, 800, 900];

/* -------------------------------------------------------------------------- */
/* Running Text / Ticker Overlay Types & Presets                              */
/* -------------------------------------------------------------------------- */

export type RunningTextDirection = "left" | "right";
export type SeparatorAnimationType = "static" | "pulse" | "glow";
export type RunningTextPosition = "top" | "center" | "bottom" | "custom";

export type RunningTextPresetId =
  | "minimal"
  | "neon"
  | "gaming"
  | "news"
  | "elegant"
  | "streamer";

export interface RunningTextConfig {
  id: string;
  type: "running-text";
  items: string[];
  textItems?: OmsTextItem[];
  separator: {
    value: string;
    color: string;
    size: number; // 12 - 60 px
    spacing: number; // 0 - 80 px
    animation: SeparatorAnimationType;
  };
  animation: {
    speed: number; // 10 - 100 px/s
    direction: RunningTextDirection;
    infiniteLoop: boolean;
  };
  typography: {
    fontFamily: string;
    fontSize: number; // 16 - 120 px
    fontWeight: number; // 400 - 900
    letterSpacing: number; // -2 - 10 px
    color: string;
    opacity: number; // 0 - 100
  };
  effects: {
    shadowEnabled: boolean;
    shadowColor: string;
    shadowBlur: number; // 0 - 20
    shadowOffsetX: number;
    shadowOffsetY: number;
    glowEnabled: boolean;
    glowColor: string;
    glowIntensity: number; // 0 - 100
  };
  background: {
    type: CarouselBackgroundType;
    color?: string;
    color2?: string;
    opacity: number; // 0 - 100
  };
  layout: {
    position: RunningTextPosition;
    customY?: number; // 0 - 100 %
    width: number; // 10 - 100 %
    verticalPadding: number; // 0 - 50 px
    horizontalPadding: number; // 0 - 100 px
  };
}

export interface RunningTextPreset {
  id: RunningTextPresetId;
  name: string;
  description: string;
  patch: {
    separator: Partial<RunningTextConfig["separator"]>;
    animation: Partial<RunningTextConfig["animation"]>;
    typography: Partial<RunningTextConfig["typography"]>;
    effects: Partial<RunningTextConfig["effects"]>;
    background: Partial<RunningTextConfig["background"]>;
  };
}

export const SEPARATOR_PRESETS: string[] = [
  "★",
  "•",
  "·",
  "●",
  "◆",
  "◇",
  "✦",
  "✧",
  "❖",
  "|",
  "/",
  "—",
  "–",
  "→",
  "»",
  "+",
  "✚",
  "✿",
  "☀",
  "🔥",
  "❤️",
  "🎮",
  "🎙️",
];

export const DEFAULT_RUNNING_TEXT_ITEMS: string[] = [
  "RVTIK STREAM",
  "TECH REVIEWS",
  "TUTORIALS",
  "PODCASTING",
  "STREAMING",
];

export const DEFAULT_RUNNING_TEXT_CONFIG: RunningTextConfig = {
  id: "rt-main",
  type: "running-text",
  items: [...DEFAULT_RUNNING_TEXT_ITEMS],
  separator: {
    value: "★",
    color: "#FFFFFF",
    size: 24,
    spacing: 20,
    animation: "static",
  },
  animation: {
    speed: 40,
    direction: "left",
    infiniteLoop: true,
  },
  typography: {
    fontFamily: "Inter",
    fontSize: 32,
    fontWeight: 700,
    letterSpacing: 0,
    color: "#FFFFFF",
    opacity: 100,
  },
  effects: {
    shadowEnabled: false,
    shadowColor: "#000000",
    shadowBlur: 6,
    shadowOffsetX: 0,
    shadowOffsetY: 2,
    glowEnabled: false,
    glowColor: "#7C5CFF",
    glowIntensity: 40,
  },
  background: {
    type: "transparent",
    color: "#090A0F",
    color2: "#1B1638",
    opacity: 85,
  },
  layout: {
    position: "bottom",
    customY: 80,
    width: 100,
    verticalPadding: 14,
    horizontalPadding: 24,
  },
};

export const RUNNING_TEXT_PRESETS: RunningTextPreset[] = [
  {
    id: "minimal",
    name: "Minimal",
    description: "White text, small separator, transparent",
    patch: {
      separator: { value: "•", color: "#FFFFFF", size: 18, animation: "static" },
      animation: { speed: 40 },
      typography: { fontFamily: "Inter", fontWeight: 600, color: "#FFFFFF" },
      effects: { glowEnabled: false, shadowEnabled: false },
      background: { type: "transparent", opacity: 0 },
    },
  },
  {
    id: "neon",
    name: "Neon",
    description: "Bright text, glow, colored separator, dark bg",
    patch: {
      separator: { value: "✦", color: "#A78BFA", size: 26, animation: "glow" },
      animation: { speed: 45 },
      typography: { fontFamily: "Montserrat", fontWeight: 800, color: "#F5F3FF" },
      effects: {
        glowEnabled: true,
        glowColor: "#7C5CFF",
        glowIntensity: 70,
        shadowEnabled: false,
      },
      background: { type: "solid", color: "#090A16", opacity: 88 },
    },
  },
  {
    id: "gaming",
    name: "Gaming",
    description: "Bold font, large text, fast speed, strong glow",
    patch: {
      separator: { value: "🎮", color: "#38BDF8", size: 28, animation: "pulse" },
      animation: { speed: 70 },
      typography: {
        fontFamily: "Montserrat",
        fontSize: 40,
        fontWeight: 900,
        color: "#E0F2FE",
      },
      effects: {
        glowEnabled: true,
        glowColor: "#0EA5E9",
        glowIntensity: 80,
        shadowEnabled: true,
      },
      background: {
        type: "gradient",
        color: "#091120",
        color2: "#17153B",
        opacity: 85,
      },
    },
  },
  {
    id: "news",
    name: "News",
    description: "Clean font, white text, red separator, dark bg",
    patch: {
      separator: { value: "●", color: "#EF4444", size: 18, animation: "pulse" },
      animation: { speed: 45 },
      typography: {
        fontFamily: "Roboto",
        fontSize: 28,
        fontWeight: 700,
        color: "#FFFFFF",
      },
      effects: { glowEnabled: false, shadowEnabled: false },
      background: { type: "solid", color: "#0B0D13", opacity: 92 },
    },
  },
  {
    id: "elegant",
    name: "Elegant",
    description: "Thin/medium font, soft separator, slow speed",
    patch: {
      separator: { value: "◇", color: "#FDE68A", size: 20, animation: "static" },
      animation: { speed: 25 },
      typography: {
        fontFamily: "Poppins",
        fontSize: 30,
        fontWeight: 400,
        color: "#FEF3C7",
      },
      effects: {
        glowEnabled: true,
        glowColor: "#F59E0B",
        glowIntensity: 25,
        shadowEnabled: false,
      },
      background: { type: "transparent", opacity: 60 },
    },
  },
  {
    id: "streamer",
    name: "Streamer",
    description: "Bold text, large separator, smooth speed",
    patch: {
      separator: { value: "★", color: "#C4B5FD", size: 28, animation: "glow" },
      animation: { speed: 40 },
      typography: {
        fontFamily: "Poppins",
        fontSize: 34,
        fontWeight: 800,
        color: "#FFFFFF",
      },
      effects: {
        glowEnabled: true,
        glowColor: "#8B5CF6",
        glowIntensity: 45,
        shadowEnabled: true,
      },
      background: { type: "transparent", opacity: 80 },
    },
  },
];

/* -------------------------------------------------------------------------- */
/* Individual Overlay URL & Instance System Types                             */
/* -------------------------------------------------------------------------- */

export type OverlayInstanceType =
  | "follow"
  | "comment"
  | "gift"
  | "like"
  | "share"
  | "subscribe"
  | "running-text"
  | "vertical-text-carousel";

export interface OverlayInstance<TConfig = Record<string, unknown>> {
  id: string;
  type: OverlayInstanceType;
  name: string;
  config: TConfig;
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
}

