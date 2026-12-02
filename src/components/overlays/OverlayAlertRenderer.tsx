import {
  Crown,
  Gift,
  Heart,
  MessageSquare,
  Share2,
  Sparkles,
  Star,
  UserPlus,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import {
  OverlayAnimationType,
  OverlayConfig,
  OverlayStyle,
  OverlayTriggerPayload,
} from "../../types/stream";
import type { OMSCommentEvent } from "../../types/tiktok";

type OverlayAlertRendererProps = {
  style: OverlayStyle;
  config?: OverlayConfig;
  payload?: OverlayTriggerPayload | null;
  compact?: boolean;
};

type CommentFeedRendererProps = {
  style: OverlayStyle;
  config: OverlayConfig;
  comments: OMSCommentEvent[];
  compact?: boolean;
};

function hexToRgba(hex: string, opacityPercent: number): string {
  const sanitized = hex.replace("#", "");
  if (sanitized.length !== 6) {
    return `rgba(17, 19, 27, ${opacityPercent / 100})`;
  }
  const r = parseInt(sanitized.slice(0, 2), 16);
  const g = parseInt(sanitized.slice(2, 4), 16);
  const b = parseInt(sanitized.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, opacityPercent / 100))})`;
}

export function getOverlayMotionVariants(
  entrance: OverlayAnimationType,
  exit: OverlayAnimationType
) {
  const initialMap: Record<
    OverlayAnimationType,
    { opacity: number; x?: number; y?: number; scale?: number }
  > = {
    Fade: { opacity: 0 },
    "Slide Up": { opacity: 0, y: 28 },
    "Slide Down": { opacity: 0, y: -28 },
    "Slide Left": { opacity: 0, x: -32 },
    "Slide Right": { opacity: 0, x: 32 },
    Zoom: { opacity: 0, scale: 0.78 },
    Bounce: { opacity: 0, y: 24, scale: 0.9 },
    Pop: { opacity: 0, scale: 0.65 },
  };

  const exitMap: Record<
    OverlayAnimationType,
    { opacity: number; x?: number; y?: number; scale?: number }
  > = {
    Fade: { opacity: 0 },
    "Slide Up": { opacity: 0, y: -24 },
    "Slide Down": { opacity: 0, y: 24 },
    "Slide Left": { opacity: 0, x: -28 },
    "Slide Right": { opacity: 0, x: 28 },
    Zoom: { opacity: 0, scale: 0.82 },
    Bounce: { opacity: 0, y: -18, scale: 0.9 },
    Pop: { opacity: 0, scale: 0.75 },
  };

  return {
    initial: initialMap[entrance] ?? initialMap.Fade,
    animate: {
      opacity: 1,
      x: 0,
      y: 0,
      scale: 1,
      transition:
        entrance === "Bounce" || entrance === "Pop"
          ? { type: "spring" as const, stiffness: 360, damping: 20 }
          : { duration: 0.25, ease: [0.16, 1, 0.3, 1] as const },
    },
    exit: {
      ...(exitMap[exit] ?? exitMap.Fade),
      transition: { duration: 0.2, ease: "easeIn" as const },
    },
  };
}

const FONT_WEIGHT_MAP: Record<string, number> = {
  Regular: 400,
  Medium: 500,
  SemiBold: 600,
  Bold: 700,
};

const VARIANT_CLASSES: Record<OverlayStyle["variant"], string> = {
  minimal: "rounded-lg border border-white/15 shadow-lg",
  neon: "rounded-xl border shadow-[0_0_26px_rgba(124,92,255,0.38)]",
  gaming: "rounded-sm border-2 skew-x-[-4deg] shadow-xl",
  elegant: "rounded-lg border shadow-xl",
  pop: "rounded-2xl border-2 shadow-[0_10px_28px_rgba(236,72,153,0.3)]",
  bubble: "rounded-2xl rounded-bl-xs border shadow-xl",
  social: "rounded-xl border shadow-lg",
  celebration: "rounded-xl border shadow-[0_0_30px_rgba(251,191,36,0.28)]",
  premium: "rounded-xl border shadow-[0_12px_32px_rgba(139,92,246,0.28)]",
  explosion: "rounded-xl border-2 shadow-[0_0_30px_rgba(244,63,94,0.35)]",
  cute: "rounded-3xl border shadow-lg",
  hearts: "rounded-2xl border shadow-[0_0_24px_rgba(251,113,133,0.28)]",
  royal: "rounded-xl border-2 shadow-[0_0_28px_rgba(245,158,11,0.28)]",
};

function formatCommentTime(timestamp: number): string {
  const d = new Date(timestamp);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("en-GB", {
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export function CommentFeedRenderer({
  style,
  config,
  comments,
  compact = false,
}: CommentFeedRendererProps) {
  const maxComments = config.maxComments === 10 ? 10 : 5;
  const visibleComments = comments.slice(0, maxComments);

  if (visibleComments.length === 0) {
    return null;
  }

  const bgEnabled = config.background.enabled;
  const bgColor = config.background.color || style.defaultBgColor;
  const bgOpacity = config.background.opacity;
  const customFontFamily = config.typography.fontFamily
    ? `"${config.typography.fontFamily}", sans-serif`
    : undefined;
  const customColor = config.typography.color ?? "#FFFFFF";
  const customWeight = FONT_WEIGHT_MAP[config.typography.fontWeight] ?? 600;
  const scaledFontSize = compact
    ? 13
    : Math.max(12, Math.min(72, config.typography.fontSize ?? 22));
  const showTimestamp = config.showTimestamp !== false;

  const motionSpec = getOverlayMotionVariants(
    config.animation.entrance,
    config.animation.exit
  );

  return (
    <div className="flex w-full max-w-lg flex-col gap-2.5 bg-transparent">
      <AnimatePresence initial={false}>
        {visibleComments.map((item) => {
          const formattedUser = item.username.startsWith("@")
            ? item.username
            : `@${item.username}`;

          return (
            <motion.div
              key={item.id}
              layout
              initial={motionSpec.initial}
              animate={motionSpec.animate}
              exit={motionSpec.exit}
              className={`relative flex items-start gap-3 backdrop-blur-md ${
                compact ? "px-3.5 py-2" : "px-4 py-3"
              } ${VARIANT_CLASSES[style.variant]}`}
              style={{
                backgroundColor: bgEnabled
                  ? hexToRgba(bgColor, bgOpacity)
                  : "transparent",
                borderColor: bgEnabled ? `${style.accentColor}75` : "transparent",
              }}
            >
              <div
                className={`mt-0.5 flex shrink-0 items-center justify-center rounded-lg ${
                  compact ? "h-7 w-7" : "h-9 w-9"
                }`}
                style={{
                  backgroundColor: `${style.accentColor}26`,
                  color: style.accentColor,
                }}
              >
                <MessageSquare
                  className={compact ? "h-3.5 w-3.5" : "h-4 w-4"}
                  aria-hidden="true"
                />
              </div>

              <div
                className={`min-w-0 flex-1 ${
                  style.variant === "gaming" ? "skew-x-[4deg]" : ""
                }`}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <p
                    className="truncate font-mono font-medium"
                    style={{
                      color: style.accentColor,
                      fontSize: compact ? "11px" : "13px",
                    }}
                  >
                    {formattedUser}
                  </p>
                  {showTimestamp && (
                    <span className="shrink-0 font-mono text-[11px] text-zinc-400/90 tabular-nums">
                      {formatCommentTime(item.timestamp)}
                    </span>
                  )}
                </div>

                <p
                  className="mt-0.5 break-words leading-snug"
                  style={{
                    fontFamily: customFontFamily,
                    fontSize: `${scaledFontSize}px`,
                    fontWeight: customWeight,
                    color: customColor,
                  }}
                >
                  {item.comment}
                </p>
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}

export function OverlayAlertRenderer({
  style,
  config,
  payload,
  compact = false,
}: OverlayAlertRendererProps) {
  const iconMap = {
    follow: UserPlus,
    comment: MessageSquare,
    gift: Gift,
    like: Heart,
    share: Share2,
    subscribe: style.variant === "royal" ? Crown : Star,
  };
  const Icon = iconMap[style.eventType];

  // Resolve display username and message from trigger payload, config, or event-specific defaults
  let username = config?.text.username || "@khwari";
  let headline = config?.text.title || "JUST FOLLOWED!";

  if (payload) {
    username = payload.username.startsWith("@")
      ? payload.username
      : `@${payload.username}`;
    switch (payload.type) {
      case "follow":
        headline = config?.text.title || "JUST FOLLOWED!";
        break;
      case "comment":
        headline = payload.comment;
        break;
      case "gift":
        headline = `sent ${payload.giftName} × ${payload.quantity}`;
        break;
      case "like":
        headline = `❤️ +${payload.count} Likes`;
        break;
      case "share":
        headline = "shared your LIVE";
        break;
      case "subscribe":
        headline = config?.text.title || "SUBSCRIBED!";
        break;
    }
  } else if (!config) {
    const defaults: Record<
      OverlayStyle["eventType"],
      { user: string; title: string }
    > = {
      follow: { user: "@khwari", title: "JUST FOLLOWED!" },
      comment: { user: "@viewer01", title: "Mantap stream-nya!" },
      gift: { user: "@viewer123", title: "sent Rose × 5" },
      like: { user: "@viewer01", title: "❤️ +25 Likes" },
      share: { user: "@viewer02", title: "shared your LIVE" },
      subscribe: { user: "@viewer02", title: "SUBSCRIBED!" },
    };
    username = defaults[style.eventType].user;
    headline = defaults[style.eventType].title;
  }

  const bgEnabled = config ? config.background.enabled : true;
  const bgColor = config
    ? config.background.color
    : style.defaultBgColor;
  const bgOpacity = config ? config.background.opacity : 92;

  const customFontFamily = config?.typography.fontFamily
    ? `"${config.typography.fontFamily}", sans-serif`
    : undefined;
  const customColor = config?.typography.color ?? "#FFFFFF";
  const customWeight = config
    ? FONT_WEIGHT_MAP[config.typography.fontWeight] ?? 700
    : 700;
  const scaledFontSize = compact
    ? 13
    : Math.max(12, Math.min(120, config?.typography.fontSize ?? 26));

  return (
    <div
      className={`relative flex items-center gap-3 backdrop-blur-md transition-all ${
        compact ? "px-3.5 py-2.5 max-w-[92%]" : "px-5 py-3.5 max-w-lg"
      } ${VARIANT_CLASSES[style.variant]}`}
      style={{
        backgroundColor: bgEnabled
          ? hexToRgba(bgColor, bgOpacity)
          : "transparent",
        borderColor: bgEnabled ? `${style.accentColor}75` : "transparent",
      }}
    >
      <div
        className={`flex shrink-0 items-center justify-center rounded-lg ${
          compact ? "h-8 w-8" : "h-11 w-11"
        }`}
        style={{
          backgroundColor: `${style.accentColor}26`,
          color: style.accentColor,
        }}
      >
        <Icon className={compact ? "h-4 w-4" : "h-5 w-5"} aria-hidden="true" />
      </div>

      <div
        className={`min-w-0 ${
          style.variant === "gaming" ? "skew-x-[4deg]" : ""
        }`}
      >
        <p
          className="truncate font-mono font-medium"
          style={{
            color: style.accentColor,
            fontSize: compact ? "11px" : "13px",
          }}
        >
          {username}
        </p>
        <p
          className="truncate leading-tight"
          style={{
            fontFamily: customFontFamily,
            fontSize: `${scaledFontSize}px`,
            fontWeight: customWeight,
            color: customColor,
          }}
        >
          {headline}
        </p>
      </div>

      {(style.variant === "celebration" || style.variant === "explosion") && (
        <Sparkles
          className={`shrink-0 ${compact ? "h-3.5 w-3.5" : "h-4 w-4"}`}
          style={{ color: style.accentColor }}
          aria-hidden="true"
        />
      )}
    </div>
  );
}
