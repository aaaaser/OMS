import {
  Gift,
  Heart,
  MessageSquare,
  Play,
  Share2,
  Star,
  UserPlus,
} from "lucide-react";
import { OVERLAY_EVENT_META } from "../../data/overlayMockData";
import { OverlayEventType } from "../../types/stream";

type OverlayTestControlsProps = {
  eventType: OverlayEventType;
  isTesting: boolean;
  onTriggerTest: () => void;
};

const TEST_ICONS: Record<OverlayEventType, typeof UserPlus> = {
  follow: UserPlus,
  comment: MessageSquare,
  gift: Gift,
  like: Heart,
  share: Share2,
  subscribe: Star,
};

export function OverlayTestControls({
  eventType,
  isTesting,
  onTriggerTest,
}: OverlayTestControlsProps) {
  const meta = OVERLAY_EVENT_META[eventType];
  const Icon = TEST_ICONS[eventType];

  const sampleSummary: Record<OverlayEventType, string> = {
    follow: "@Khwari · JUST FOLLOWED!",
    comment: "@viewer01 · Mantap stream-nya!",
    gift: "@viewer123 · sent Rose × 5",
    like: "@viewer01 · ❤️ +25 Likes",
    share: "@viewer02 · shared your LIVE",
    subscribe: "@viewer02 · SUBSCRIBED!",
  };

  return (
    <div className="flex flex-col justify-between gap-4 rounded-xl border border-white/[0.08] bg-[#11131B] px-5 py-4 sm:flex-row sm:items-center">
      <div>
        <h3 className="font-display text-sm font-semibold text-white">
          Test Overlay
        </h3>
        <p className="mt-0.5 font-mono text-xs text-zinc-400">
          Sample payload: {sampleSummary[eventType]}
        </p>
      </div>

      <button
        type="button"
        onClick={onTriggerTest}
        className="inline-flex items-center justify-center gap-2 self-start rounded-lg bg-[#7C5CFF] px-4 py-2 text-xs font-medium text-white shadow-[0_0_20px_rgba(124,92,255,0.28)] transition-all hover:bg-[#6D4AFF] active:scale-[0.98] sm:self-auto whitespace-nowrap shrink-0 cursor-pointer"
      >
        {isTesting ? (
          <Play className="h-3.5 w-3.5" aria-hidden="true" />
        ) : (
          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
        )}
        <span>{meta.testButtonLabel}</span>
      </button>
    </div>
  );
}
