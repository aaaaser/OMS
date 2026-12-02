import { AnimatePresence, motion } from "motion/react";
import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { STREAM_ASSETS } from "../../data/mockData";
import {
  OverlayAnimationType,
  OverlayConfig,
  OverlayPosition,
  OverlayStyle,
  OverlayTriggerPayload,
} from "../../types/stream";
import { OverlayAlertRenderer } from "./OverlayAlertRenderer";

type OverlayPreviewProps = {
  config: OverlayConfig;
  style: OverlayStyle;
  activePayload: OverlayTriggerPayload | null;
  triggerKey: number;
  alwaysShowSample?: boolean;
};

const POSITION_CLASSES: Record<OverlayPosition, string> = {
  "Top Left": "items-start justify-start",
  "Top Center": "items-start justify-center",
  "Top Right": "items-start justify-end",
  "Center Left": "items-center justify-start",
  Center: "items-center justify-center",
  "Center Right": "items-center justify-end",
  "Bottom Left": "items-end justify-start",
  "Bottom Center": "items-end justify-center",
  "Bottom Right": "items-end justify-end",
};

function getMotionVariants(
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
    initial: initialMap[entrance],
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
      ...exitMap[exit],
      transition: { duration: 0.2, ease: "easeIn" as const },
    },
  };
}

export function OverlayPreview({
  config,
  style,
  activePayload,
  triggerKey,
  alwaysShowSample = true,
}: OverlayPreviewProps) {
  const [backdropMode, setBackdropMode] = useState<"studio" | "alpha">(
    "studio"
  );
  const [imgError, setImgError] = useState(false);

  const shouldRenderAlert = Boolean(activePayload) || alwaysShowSample;
  const motionSpec = getMotionVariants(
    config.animation.entrance,
    config.animation.exit
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="font-mono text-xs font-medium tracking-[0.16em] text-zinc-300">
            OVERLAY PREVIEW
          </span>
          <span className="text-zinc-600" aria-hidden="true">
            ·
          </span>
          <span className="text-xs text-zinc-400">
            Style: <span className="text-zinc-200">{style.name}</span>
          </span>
          <span className="text-zinc-600" aria-hidden="true">
            ·
          </span>
          <span className="text-xs text-zinc-400">
            Position: <span className="text-zinc-200">{config.position}</span>
          </span>
        </div>

        <div className="inline-flex items-center rounded-lg border border-white/10 bg-[#090A0F] p-0.5">
          <button
            type="button"
            onClick={() => setBackdropMode("studio")}
            className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
              backdropMode === "studio"
                ? "bg-white/10 text-white"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            Live Canvas
          </button>
          <button
            type="button"
            onClick={() => setBackdropMode("alpha")}
            className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
              backdropMode === "alpha"
                ? "bg-white/10 text-white"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            Transparent
          </button>
        </div>
      </div>

      {/* 16:9 Simulation Stage */}
      <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-white/[0.1] bg-[#08090D]">
        {backdropMode === "studio" ? (
          <>
            {!imgError ? (
              <img
                src={STREAM_ASSETS.stageBackdropUrl}
                alt="Simulated broadcast studio backdrop"
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="h-full w-full object-cover opacity-40"
              />
            ) : (
              <div className="h-full w-full bg-[radial-gradient(circle_at_30%_30%,rgba(124,92,255,0.18),transparent_60%),linear-gradient(135deg,#0B0D14,#141826)]" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#08090D]/80 via-transparent to-[#08090D]/40" />
          </>
        ) : (
          <div
            className="h-full w-full opacity-45"
            style={{
              backgroundImage:
                "linear-gradient(45deg, #161925 25%, transparent 25%), linear-gradient(-45deg, #161925 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #161925 75%), linear-gradient(-45deg, transparent 75%, #161925 75%)",
              backgroundSize: "24px 24px",
              backgroundPosition: "0 0, 0 12px, 12px -12px, -12px 0",
            }}
          />
        )}

        {/* Top-left LIVE PREVIEW Watermark-free Status Readout */}
        <div className="absolute top-3.5 left-3.5 flex items-center gap-2 rounded-md border border-white/10 bg-[#0C0E14]/85 px-2.5 py-1 backdrop-blur-sm">
          <span className="font-mono text-[10px] font-medium tracking-[0.18em] text-zinc-200">
            LIVE PREVIEW
          </span>
          <span className="font-mono text-[10px] text-zinc-500 tabular-nums">
            1920×1080
          </span>
        </div>

        {/* Disabled indicator if user toggled overlay off */}
        {!config.enabled && (
          <div className="absolute top-3.5 right-3.5 flex items-center gap-1.5 rounded-md border border-amber-500/30 bg-amber-500/15 px-2.5 py-1 text-[11px] font-medium text-amber-300">
            <EyeOff className="h-3 w-3" aria-hidden="true" />
            <span>Overlay Disabled</span>
          </div>
        )}

        {config.enabled && (
          <div className="pointer-events-none absolute top-3.5 right-3.5 flex items-center gap-1.5 rounded-md border border-white/10 bg-[#0C0E14]/75 px-2.5 py-1 text-[11px] text-zinc-400">
            <Eye className="h-3 w-3 text-emerald-400" aria-hidden="true" />
            <span className="font-mono tabular-nums">
              {config.animation.duration}s
            </span>
          </div>
        )}

        {/* Positioned Alert Container */}
        <div
          className={`absolute inset-0 flex p-6 sm:p-8 ${
            POSITION_CLASSES[config.position]
          }`}
        >
          <AnimatePresence mode="wait">
            {shouldRenderAlert && (
              <motion.div
                key={`${style.id}-${triggerKey}`}
                initial={motionSpec.initial}
                animate={motionSpec.animate}
                exit={motionSpec.exit}
                className={config.enabled ? "opacity-100" : "opacity-40"}
              >
                <OverlayAlertRenderer
                  style={style}
                  config={config}
                  payload={activePayload}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
