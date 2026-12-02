import {
  Gift,
  Heart,
  MessageSquare,
  Share2,
  Star,
  UserPlus,
} from "lucide-react";
import { OverlayEventType } from "../../types/stream";

export const EVENT_ICON_MAP: Record<
  OverlayEventType,
  { label: string; icon: typeof UserPlus; colorClass: string }
> = {
  follow: {
    label: "Follow Alert",
    icon: UserPlus,
    colorClass: "text-[#A78BFA]",
  },
  comment: {
    label: "Comment Alert",
    icon: MessageSquare,
    colorClass: "text-sky-300",
  },
  gift: {
    label: "Gift Alert",
    icon: Gift,
    colorClass: "text-amber-300",
  },
  like: {
    label: "Like Alert",
    icon: Heart,
    colorClass: "text-rose-300",
  },
  share: {
    label: "Share Alert",
    icon: Share2,
    colorClass: "text-emerald-300",
  },
  subscribe: {
    label: "Subscribe Alert",
    icon: Star,
    colorClass: "text-violet-300",
  },
};

export function EventBadge({
  eventType,
  showIcon = true,
}: {
  eventType: OverlayEventType;
  showIcon?: boolean;
}) {
  const meta = EVENT_ICON_MAP[eventType];
  const Icon = meta.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${meta.colorClass}`}
    >
      {showIcon && <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
      <span>{meta.label}</span>
    </span>
  );
}
