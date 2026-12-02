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
import {
  OverlayConfig,
  OverlayStyle,
  OverlayTriggerPayload,
} from "../../types/stream";

type OverlayAlertRendererProps = {
  style: OverlayStyle;
  config?: OverlayConfig;
  payload?: OverlayTriggerPayload | null;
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

  const fontWeightMap: Record<string, number> = {
    Regular: 400,
    Medium: 500,
    SemiBold: 600,
    Bold: 700,
  };

  const customFontFamily = config?.typography.fontFamily
    ? `"${config.typography.fontFamily}", sans-serif`
    : undefined;
  const customColor = config?.typography.color ?? "#FFFFFF";
  const customWeight = config
    ? fontWeightMap[config.typography.fontWeight] ?? 700
    : 700;
  const scaledFontSize = compact
    ? 13
    : Math.max(12, Math.min(120, config?.typography.fontSize ?? 26));

  const variantClasses: Record<OverlayStyle["variant"], string> = {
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

  return (
    <div
      className={`relative flex items-center gap-3 backdrop-blur-md transition-all ${
        compact ? "px-3.5 py-2.5 max-w-[92%]" : "px-5 py-3.5 max-w-lg"
      } ${variantClasses[style.variant]}`}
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
