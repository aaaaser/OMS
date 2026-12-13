import { useReducedMotion } from "motion/react";
import { Music2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type {
  SongLibraryItem,
  SongPlaylistOverlayConfig,
} from "../../types/songRequest";
import type { OverlayPosition } from "../../types/stream";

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

function hexToRgba(hex: string, opacityPct: number): string {
  const clean = hex.replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) {
    return `rgba(9, 10, 15, ${Math.max(0, Math.min(1, opacityPct / 100))})`;
  }
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  const alpha = Math.max(0, Math.min(1, opacityPct / 100));
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function resolveFontFamilyCss(family: string): string {
  switch (family) {
    case "Plus Jakarta Sans":
      return '"Plus Jakarta Sans", sans-serif';
    case "Poppins":
      return '"Poppins", sans-serif';
    case "Montserrat":
      return '"Montserrat", sans-serif';
    case "Inter":
      return '"Inter", sans-serif';
    case "Roboto":
      return '"Roboto", sans-serif';
    case "JetBrains Mono":
      return '"JetBrains Mono", monospace';
    case "Arial":
      return "Arial, Helvetica, sans-serif";
    default:
      return family || '"Plus Jakarta Sans", sans-serif';
  }
}

export interface PlaylistRunningTextRendererProps {
  playlist: SongLibraryItem[];
  config: SongPlaylistOverlayConfig;
  pausedOverride?: boolean;
  isPreview?: boolean;
  className?: string;
}

export function PlaylistRunningTextRenderer({
  playlist,
  config,
  pausedOverride = false,
  isPreview = false,
  className = "",
}: PlaylistRunningTextRendererProps) {
  const prefersReducedMotion = useReducedMotion();
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const sequenceRef = useRef<HTMLDivElement | null>(null);
  const offsetRef = useRef<number>(0);

  const [viewportHeight, setViewportHeight] = useState<number>(280);
  const [sequenceHeight, setSequenceHeight] = useState<number>(0);

  const visibleSongs = useMemo(
    () => playlist.slice(0, Math.max(1, config.maxSongs)),
    [playlist, config.maxSongs]
  );

  useEffect(() => {
    if (typeof ResizeObserver === "undefined") return;

    const measure = () => {
      if (viewportRef.current) {
        setViewportHeight(viewportRef.current.clientHeight);
      }
      if (sequenceRef.current) {
        setSequenceHeight(sequenceRef.current.offsetHeight);
      }
    };

    measure();
    const observer = new ResizeObserver(measure);
    if (viewportRef.current) observer.observe(viewportRef.current);
    if (sequenceRef.current) observer.observe(sequenceRef.current);

    return () => observer.disconnect();
  }, [
    visibleSongs,
    config.fontSize,
    config.fontFamily,
    config.lineSpacing,
    config.showNumbers,
    config.showArtist,
    config.showThumbnail,
    config.width,
    config.height,
    config.title,
    config.showMusicIcon,
    config.showSongCount,
  ]);

  const overflows = sequenceHeight > viewportHeight + 2;
  const isPaused = Boolean(config.animationPaused || pausedOverride);
  const shouldScroll =
    config.enabled &&
    config.animationEnabled &&
    !isPaused &&
    !prefersReducedMotion &&
    visibleSongs.length > 0 &&
    overflows;

  // Reset scroll position when switching to fully static mode or when playlist shrinks to fit
  useEffect(() => {
    if (!config.animationEnabled || !overflows) {
      offsetRef.current = 0;
      if (trackRef.current) {
        trackRef.current.style.transform = "translate3d(0, 0, 0)";
      }
    }
  }, [config.animationEnabled, overflows, visibleSongs.length]);

  useEffect(() => {
    if (!trackRef.current) return;

    const applyTransform = () => {
      if (!trackRef.current) return;
      if (!config.animationEnabled || !overflows || sequenceHeight <= 0) {
        trackRef.current.style.transform = "translate3d(0, 0, 0)";
        return;
      }

      const modOffset =
        ((offsetRef.current % sequenceHeight) + sequenceHeight) % sequenceHeight;
      const y =
        config.direction === "up"
          ? -modOffset
          : -sequenceHeight + modOffset;
      trackRef.current.style.transform = `translate3d(0, ${y}px, 0)`;
    };

    applyTransform();

    if (!shouldScroll || sequenceHeight <= 0) {
      return;
    }

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;

      offsetRef.current = (offsetRef.current + config.speed * dt) % sequenceHeight;
      applyTransform();
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [
    shouldScroll,
    config.animationEnabled,
    config.direction,
    config.speed,
    overflows,
    sequenceHeight,
  ]);

  if (!config.enabled) {
    return <div className="h-full w-full bg-transparent" />;
  }

  if (visibleSongs.length === 0) {
    if (!config.showEmptyState) {
      return <div className="h-full w-full bg-transparent" />;
    }
    const emptyBg =
      config.backgroundMode === "transparent"
        ? "rgba(9, 10, 15, 0.72)"
        : config.backgroundMode === "solid"
          ? hexToRgba(config.backgroundColor, 100)
          : hexToRgba(config.backgroundColor, config.backgroundOpacity);

    const posClass =
      POSITION_CLASSES[config.position] ?? POSITION_CLASSES["Center Left"];

    return (
      <div
        className={`flex h-full w-full bg-transparent ${
          isPreview ? "p-3" : "p-6 sm:p-10"
        } ${posClass} ${className}`}
        style={{ fontFamily: resolveFontFamilyCss(config.fontFamily) }}
      >
        <div
          className="flex items-center gap-2.5 rounded-xl border border-white/15 px-4 py-2.5 text-xs font-medium backdrop-blur-md"
          style={{
            backgroundColor: emptyBg,
            color: config.textColor,
          }}
        >
          {config.showMusicIcon && (
            <Music2
              className="h-4 w-4 shrink-0"
              style={{ color: config.titleColor }}
              aria-hidden="true"
            />
          )}
          <span>{config.emptyMessage}</span>
        </div>
      </div>
    );
  }

  // Only render duplicate copy when list overflows and animation is enabled so short lists never duplicate visually
  const renderCopies = config.animationEnabled && overflows ? 2 : 1;

  const containerBgStyle =
    config.backgroundMode === "solid"
      ? {
          backgroundColor: hexToRgba(config.backgroundColor, 100),
          borderColor: "rgba(255, 255, 255, 0.12)",
        }
      : config.backgroundMode === "semi-transparent"
        ? {
            backgroundColor: hexToRgba(
              config.backgroundColor,
              config.backgroundOpacity
            ),
            borderColor: "rgba(255, 255, 255, 0.14)",
          }
        : {
            backgroundColor: "transparent",
            borderColor: "transparent",
          };

  const posClass =
    POSITION_CLASSES[config.position] ?? POSITION_CLASSES["Center Left"];
  const titleFontSize = Math.max(13, Math.round(config.fontSize * 1.05));
  const textShadow =
    config.backgroundMode === "transparent"
      ? "0 2px 10px rgba(0, 0, 0, 0.85), 0 1px 3px rgba(0, 0, 0, 0.9)"
      : "none";

  const renderSongSequence = (copyIdx: number) => (
    <div
      key={copyIdx}
      ref={copyIdx === 0 ? sequenceRef : undefined}
      aria-hidden={copyIdx > 0 ? true : undefined}
      style={{
        display: "flex",
        flexDirection: "column",
        gap: `${config.lineSpacing}px`,
        paddingBottom: `${config.lineSpacing}px`,
      }}
    >
      {visibleSongs.map((song, idx) => {
        const numLabel = String(idx + 1).padStart(2, "0");
        return (
          <div
            key={`${copyIdx}-${song.id}`}
            className="flex items-center gap-2.5 min-w-0"
            style={{
              fontSize: `${config.fontSize}px`,
              color: config.textColor,
              lineHeight: 1.35,
              textShadow,
            }}
          >
            {config.showThumbnail && (
              <img
                src={song.thumbnail}
                alt={song.title}
                referrerPolicy="no-referrer"
                className="h-7 w-11 shrink-0 rounded object-cover border border-white/15 bg-black/50"
              />
            )}

            <div className="min-w-0 flex-1 flex items-baseline gap-2">
              {config.showNumbers && (
                <span
                  className="shrink-0 font-mono font-semibold opacity-80 tabular-nums"
                  style={{
                    color: config.titleColor,
                    fontSize: `${Math.max(11, Math.round(config.fontSize * 0.88))}px`,
                  }}
                >
                  {numLabel}.
                </span>
              )}
              <span className="min-w-0 truncate font-medium">
                {song.title}
                {config.showArtist && song.channel ? (
                  <span className="opacity-75 font-normal">
                    {" "}
                    - {song.channel}
                  </span>
                ) : null}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );

  return (
    <div
      className={`flex h-full w-full bg-transparent ${
        isPreview ? "p-3" : "p-6 sm:p-10"
      } ${posClass} ${className}`}
      style={{ fontFamily: resolveFontFamilyCss(config.fontFamily) }}
    >
      <div
        className={`flex flex-col overflow-hidden rounded-2xl border ${
          config.backgroundMode === "semi-transparent" ? "backdrop-blur-md shadow-2xl" : ""
        } ${config.backgroundMode === "solid" ? "shadow-2xl" : ""}`}
        style={{
          ...containerBgStyle,
          width: isPreview ? `min(100%, ${config.width}px)` : `${config.width}px`,
          maxWidth: "100%",
          height: isPreview ? `min(100%, ${config.height}px)` : `${config.height}px`,
          maxHeight: "100%",
          padding: config.backgroundMode === "transparent" ? "6px 8px" : "14px 18px",
        }}
      >
        {/* Header */}
        <div
          className="mb-2.5 flex shrink-0 items-center justify-between gap-3 border-b pb-2"
          style={{
            borderColor:
              config.backgroundMode === "transparent"
                ? "rgba(255, 255, 255, 0.16)"
                : "rgba(255, 255, 255, 0.1)",
            textShadow,
          }}
        >
          <div className="flex min-w-0 items-center gap-2">
            {config.showMusicIcon && (
              <Music2
                className="shrink-0"
                style={{
                  width: `${Math.max(14, titleFontSize)}px`,
                  height: `${Math.max(14, titleFontSize)}px`,
                  color: config.titleColor,
                }}
                aria-hidden="true"
              />
            )}
            <h2
              className="truncate font-bold tracking-wide uppercase"
              style={{
                color: config.titleColor,
                fontSize: `${titleFontSize}px`,
              }}
            >
              {config.title}
            </h2>
          </div>

          {config.showSongCount && (
            <span
              className="shrink-0 font-mono text-xs opacity-80 tabular-nums"
              style={{ color: config.textColor }}
            >
              {visibleSongs.length}
              {playlist.length > visibleSongs.length
                ? ` / ${playlist.length}`
                : ""}{" "}
              lagu
            </span>
          )}
        </div>

        {/* Vertical Marquee Viewport */}
        <div
          ref={viewportRef}
          className="relative min-h-0 flex-1 overflow-hidden"
          style={
            shouldScroll
              ? {
                  WebkitMaskImage:
                    "linear-gradient(to bottom, transparent 0%, black 7%, black 93%, transparent 100%)",
                  maskImage:
                    "linear-gradient(to bottom, transparent 0%, black 7%, black 93%, transparent 100%)",
                }
              : undefined
          }
        >
          <div ref={trackRef} className="will-change-transform select-none">
            {Array.from({ length: renderCopies }).map((_, copyIdx) =>
              renderSongSequence(copyIdx)
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
