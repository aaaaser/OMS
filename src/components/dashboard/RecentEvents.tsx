import {
  ArrowRight,
  Gift,
  Heart,
  MessageSquare,
  Share2,
  Sparkles,
  Star,
  UserPlus,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useStreamWorkspace } from "../../context/StreamWorkspaceContext";
import { OverlayType } from "../../types/stream";

const EVENT_TYPE_META: Record<
  OverlayType,
  { label: string; icon: typeof UserPlus; colorClass: string }
> = {
  follow: {
    label: "New follower",
    icon: UserPlus,
    colorClass: "text-[#A78BFA] bg-[#7C5CFF]/15 border-[#7C5CFF]/25",
  },
  gift: {
    label: "Gift received",
    icon: Gift,
    colorClass: "text-amber-300 bg-amber-500/12 border-amber-500/25",
  },
  comment: {
    label: "New comment",
    icon: MessageSquare,
    colorClass: "text-sky-300 bg-sky-500/12 border-sky-500/25",
  },
  like: {
    label: "Like",
    icon: Heart,
    colorClass: "text-rose-300 bg-rose-500/12 border-rose-500/25",
  },
  share: {
    label: "Share",
    icon: Share2,
    colorClass: "text-emerald-300 bg-emerald-500/12 border-emerald-500/25",
  },
  subscriber: {
    label: "Subscriber",
    icon: Star,
    colorClass: "text-violet-300 bg-violet-500/12 border-violet-500/25",
  },
  custom: {
    label: "Custom event",
    icon: Sparkles,
    colorClass: "text-zinc-300 bg-white/5 border-white/15",
  },
};

function formatGiftTimestamp(timestamp: number): string {
  const parsed = new Date(timestamp);
  if (Number.isNaN(parsed.getTime())) return "--:--:--";
  return parsed.toLocaleTimeString("en-GB", {
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export function RecentEvents() {
  const navigate = useNavigate();
  const { events, tikTokGiftEvents } = useStreamWorkspace();
  const recentGiftEvents = tikTokGiftEvents.slice(0, 20);
  const hasLiveGifts = recentGiftEvents.length > 0;
  const recentFallback = events.slice(0, 4);

  return (
    <section className="flex flex-col justify-between rounded-xl border border-white/[0.08] bg-[#11131B] p-5 lg:p-6">
      <div>
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-base font-semibold text-white">
            Recent Events
          </h2>
          <span className="font-mono text-xs text-zinc-500 tabular-nums">
            {hasLiveGifts ? `${recentGiftEvents.length} / 20 gifts` : "Latest 4"}
          </span>
        </div>

        {hasLiveGifts ? (
          <ul className="mt-4 max-h-[320px] divide-y divide-white/[0.06] overflow-y-auto pr-1">
            {recentGiftEvents.map((giftEvent) => {
              const displayUser = giftEvent.username.startsWith("@")
                ? giftEvent.username
                : `@${giftEvent.username}`;

              return (
                <li
                  key={giftEvent.id}
                  className="flex items-start gap-3 py-3 first:pt-1 last:pb-1"
                >
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-amber-500/25 bg-amber-500/12 text-amber-300">
                    <Gift className="h-3.5 w-3.5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="truncate text-sm font-medium text-zinc-100">
                        🎁 {displayUser}
                      </p>
                      <div className="flex shrink-0 items-center gap-1.5">
                        {giftEvent.source === "test" && (
                          <span className="rounded border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-medium text-amber-300">
                            Test
                          </span>
                        )}
                        <span className="font-mono text-[11px] text-zinc-500 tabular-nums">
                          {formatGiftTimestamp(giftEvent.timestamp)}
                        </span>
                      </div>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-zinc-400">
                      {giftEvent.giftName} × {giftEvent.quantity}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <ul className="mt-4 divide-y divide-white/[0.06]">
            {recentFallback.map((event) => {
              const meta = EVENT_TYPE_META[event.type];
              const Icon = meta.icon;
              const detailText =
                event.type === "follow"
                  ? event.username
                  : event.type === "comment"
                    ? `${event.username}: ${event.message ?? ""}`
                    : `${event.username} ${event.message ?? ""}`;

              return (
                <li
                  key={event.id}
                  className="flex items-start gap-3 py-3 first:pt-1 last:pb-1"
                >
                  <div
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${meta.colorClass}`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="text-sm font-medium text-zinc-100">
                        {meta.label}
                      </p>
                      <span className="shrink-0 text-[11px] text-zinc-500">
                        {event.relativeTime}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-zinc-400">
                      {detailText}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <button
        type="button"
        onClick={() => navigate("/events")}
        className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-4 py-2 text-xs font-medium text-zinc-200 transition-colors hover:border-white/20 hover:bg-white/[0.07] hover:text-white whitespace-nowrap cursor-pointer"
      >
        <span>View All Events</span>
        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </section>
  );
}
