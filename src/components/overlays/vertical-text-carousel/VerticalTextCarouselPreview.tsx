import {
  Monitor,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Smartphone,
  Sparkles,
} from "lucide-react";
import { useState } from "react";
import { STREAM_ASSETS } from "../../../data/mockData";
import { VerticalTextCarouselConfig } from "../../../types/overlay";
import { VerticalTextCarouselRenderer } from "./VerticalTextCarousel";

type VerticalTextCarouselPreviewProps = {
  config: VerticalTextCarouselConfig;
  isPlaying: boolean;
  virtualStep: number;
  onStepChange: (nextStep: number) => void;
  onPlay: () => void;
  onPause: () => void;
  onReset: () => void;
  onTestCarousel: () => void;
  onNext: () => void;
};

export function VerticalTextCarouselPreview({
  config,
  isPlaying,
  virtualStep,
  onStepChange,
  onPlay,
  onPause,
  onReset,
  onTestCarousel,
  onNext,
}: VerticalTextCarouselPreviewProps) {
  const [stageBackdrop, setStageBackdrop] = useState<"studio" | "alpha">(
    "studio"
  );
  const [viewportRatio, setViewportRatio] = useState<"16:9" | "9:16">("16:9");
  const [imgError, setImgError] = useState(false);

  const itemsCount = Math.max(1, config.items.length);
  const activeDisplayIndex =
    (((virtualStep % itemsCount) + itemsCount) % itemsCount) + 1;

  return (
    <section className="flex flex-col gap-4 rounded-xl border border-white/[0.08] bg-[#11131B] p-5 lg:p-6">
      {/* Preview Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-semibold text-white">
            Live Preview
          </h2>
          <p className="mt-0.5 font-mono text-xs text-zinc-400 tabular-nums">
            Active item {activeDisplayIndex} / {itemsCount} ·{" "}
            {config.animation.interval.toFixed(1)}s interval
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Aspect ratio switcher for 1920x1080 / 1080x1920 responsiveness testing */}
          <div className="inline-flex items-center rounded-lg border border-white/10 bg-[#090A0F] p-0.5">
            <button
              type="button"
              onClick={() => setViewportRatio("16:9")}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                viewportRatio === "16:9"
                  ? "bg-white/10 text-white"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
              title="Landscape 1920×1080 / 1280×720"
            >
              <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
              <span>16:9</span>
            </button>
            <button
              type="button"
              onClick={() => setViewportRatio("9:16")}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                viewportRatio === "9:16"
                  ? "bg-white/10 text-white"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
              title="Portrait 1080×1920 / 720×1280"
            >
              <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
              <span>9:16</span>
            </button>
          </div>

          {/* Canvas backdrop switcher */}
          <div className="inline-flex items-center rounded-lg border border-white/10 bg-[#090A0F] p-0.5">
            <button
              type="button"
              onClick={() => setStageBackdrop("studio")}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                stageBackdrop === "studio"
                  ? "bg-white/10 text-white"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Studio
            </button>
            <button
              type="button"
              onClick={() => setStageBackdrop("alpha")}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                stageBackdrop === "alpha"
                  ? "bg-white/10 text-white"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Transparent
            </button>
          </div>
        </div>
      </div>

      {/* Stage Viewport */}
      <div className="flex w-full items-center justify-center rounded-xl border border-white/[0.08] bg-[#07080C] p-3 sm:p-4">
        <div
          className={`relative overflow-hidden rounded-lg border border-white/[0.1] bg-[#08090D] transition-all duration-200 ${
            viewportRatio === "16:9"
              ? "aspect-video w-full"
              : "aspect-[9/16] w-full max-w-[340px]"
          }`}
        >
          {stageBackdrop === "studio" ? (
            <>
              {!imgError ? (
                <img
                  src={STREAM_ASSETS.stageBackdropUrl}
                  alt="Stream stage background"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="h-full w-full object-cover opacity-35"
                />
              ) : (
                <div className="h-full w-full bg-[radial-gradient(circle_at_30%_30%,rgba(124,92,255,0.18),transparent_60%),linear-gradient(135deg,#0B0D14,#141826)]" />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#08090D]/80 via-[#08090D]/25 to-[#08090D]/55" />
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

          {/* Live Overlay Renderer */}
          <div className="absolute inset-0">
            <VerticalTextCarouselRenderer
              config={config}
              isPlaying={isPlaying}
              virtualStep={virtualStep}
              onStepChange={onStepChange}
            />
          </div>

          {/* Top-left subtle resolution badge */}
          <div className="pointer-events-none absolute top-3 left-3 rounded-md border border-white/10 bg-[#0C0E14]/80 px-2.5 py-1 font-mono text-[10px] tracking-[0.14em] text-zinc-300 backdrop-blur-sm">
            {viewportRatio === "16:9" ? "1920×1080" : "1080×1920"}
          </div>
        </div>
      </div>

      {/* Playback & Test Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-4">
        <div className="flex flex-wrap items-center gap-2">
          {isPlaying ? (
            <button
              type="button"
              onClick={onPause}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.05] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-white/[0.1] whitespace-nowrap cursor-pointer"
            >
              <Pause className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Pause</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onPlay}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/15 px-3.5 py-2 text-xs font-medium text-emerald-300 transition-colors hover:bg-emerald-500/25 whitespace-nowrap cursor-pointer"
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Play</span>
            </button>
          )}

          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.03] px-3.5 py-2 text-xs font-medium text-zinc-200 transition-colors hover:bg-white/[0.08] hover:text-white whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>

          <button
            type="button"
            onClick={onNext}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.03] px-3.5 py-2 text-xs font-medium text-zinc-200 transition-colors hover:bg-white/[0.08] hover:text-white whitespace-nowrap cursor-pointer"
          >
            <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Next</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onTestCarousel}
          className="inline-flex items-center gap-2 rounded-lg bg-[#7C5CFF] px-4 py-2 text-xs font-medium text-white shadow-[0_0_20px_rgba(124,92,255,0.28)] transition-all hover:bg-[#6D4AFF] active:scale-[0.98] whitespace-nowrap cursor-pointer"
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Test Carousel</span>
        </button>
      </div>
    </section>
  );
}
