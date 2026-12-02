import { AnimatePresence, motion } from "motion/react";
import {
  Gift,
  Heart,
  Layers,
  MessageSquare,
  Share2,
  Sparkles,
  Star,
  UserPlus,
} from "lucide-react";
import { useState } from "react";
import { STREAM_ASSETS } from "../../data/mockData";
import { Overlay, OverlayType, StreamEvent } from "../../types/stream";

type OverlayPreviewProps = {
  overlay: Overlay;
  activeAlert: StreamEvent | null;
  backdropMode: "studio" | "transparent";
};

const ALERT_STYLES: Record<
  OverlayType,
  {
    title: string;
    icon: typeof UserPlus;
    badgeBg: string;
    border: string;
  }
> = {
  follow: {
    title: "New Follower",
    icon: UserPlus,
    badgeBg: "bg-[#7C5CFF]/25 text-[#C4B5FD]",
    border: "border-[#7C5CFF]/50",
  },
  gift: {
    title: "Gift Received",
    icon: Gift,
    badgeBg: "bg-amber-500/20 text-amber-300",
    border: "border-amber-400/45",
  },
  comment: {
    title: "Live Comment",
    icon: MessageSquare,
    badgeBg: "bg-sky-500/20 text-sky-300",
    border: "border-sky-400/45",
  },
  like: {
    title: "Stream Likes",
    icon: Heart,
    badgeBg: "bg-rose-500/20 text-rose-300",
    border: "border-rose-400/45",
  },
  share: {
    title: "Stream Shared",
    icon: Share2,
    badgeBg: "bg-emerald-500/20 text-emerald-300",
    border: "border-emerald-400/45",
  },
  subscriber: {
    title: "New Subscriber",
    icon: Star,
    badgeBg: "bg-violet-500/20 text-violet-300",
    border: "border-violet-400/45",
  },
  custom: {
    title: "Custom Alert",
    icon: Sparkles,
    badgeBg: "bg-white/15 text-white",
    border: "border-white/30",
  },
};

export function OverlayPreview({
  overlay,
  activeAlert,
  backdropMode,
}: OverlayPreviewProps) {
  const [imgError, setImgError] = useState(false);

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-white/[0.1] bg-[#08090D]">
      {/* Background Stage */}
      {backdropMode === "studio" ? (
        <>
          {!imgError ? (
            <img
              src={STREAM_ASSETS.stageBackdropUrl}
              alt="Simulated broadcast stage"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="h-full w-full object-cover opacity-50"
            />
          ) : (
            <div className="h-full w-full bg-[radial-gradient(circle_at_30%_30%,rgba(124,92,255,0.2),transparent_60%),linear-gradient(135deg,#0B0D14,#141826)]" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#08090D]/85 via-transparent to-[#08090D]/40" />
        </>
      ) : (
        <div
          className="h-full w-full opacity-40"
          style={{
            backgroundImage:
              "linear-gradient(45deg, #161925 25%, transparent 25%), linear-gradient(-45deg, #161925 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #161925 75%), linear-gradient(-45deg, transparent 75%, #161925 75%)",
            backgroundSize: "24px 24px",
            backgroundPosition: "0 0, 0 12px, 12px -12px, -12px 0",
          }}
        />
      )}

      {/* Subtle Top-Left Scene Label */}
      <div className="absolute top-4 left-4 flex items-center gap-2 rounded-md border border-white/10 bg-[#0C0E14]/80 px-3 py-1.5 backdrop-blur-sm">
        <Layers className="h-3.5 w-3.5 text-[#A78BFA]" aria-hidden="true" />
        <span className="text-xs font-medium text-zinc-200">
          {overlay.name}
        </span>
        <span className="font-mono text-[11px] text-zinc-500 tabular-nums">
          {overlay.resolution}
        </span>
      </div>

      {/* Center Placeholder Text when no alert is animating */}
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-4 text-center">
        <p className="font-mono text-xs font-medium tracking-[0.26em] text-zinc-300/75">
          LIVE PREVIEW
        </p>
        <p className="mt-2 font-mono text-[11px] tracking-[0.14em] text-zinc-500">
          FOLLOW / GIFT / COMMENT
        </p>
      </div>

      {/* Animated Simulated Alert Notification */}
      <AnimatePresence mode="wait">
        {activeAlert && (
          <motion.div
            key={activeAlert.id}
            initial={{ opacity: 0, y: 18, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.96 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="absolute inset-x-0 bottom-7 flex justify-center px-4"
          >
            {(() => {
              const style = ALERT_STYLES[activeAlert.type];
              const Icon = style.icon;
              return (
                <div
                  className={`flex max-w-md items-center gap-3.5 rounded-xl border ${style.border} bg-[#11131B]/95 px-5 py-3.5 shadow-[0_18px_45px_rgba(0,0,0,0.65)] backdrop-blur-md`}
                >
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${style.badgeBg}`}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold tracking-wide text-zinc-300">
                      {style.title}
                    </p>
                    <p className="mt-0.5 truncate font-display text-base font-semibold text-white">
                      {activeAlert.username}{" "}
                      <span className="font-sans text-sm font-normal text-zinc-300">
                        {activeAlert.message}
                      </span>
                    </p>
                  </div>
                </div>
              );
            })()}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
