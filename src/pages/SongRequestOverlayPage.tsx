import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Disc3, ListMusic, Music2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { PlaylistRunningTextRenderer } from "../components/songRequest/PlaylistRunningTextRenderer";
import {
  onOverlayRealtimeStatusChange,
  subscribeSongRequestOverlay,
} from "../services/overlayRealtime";
import { songRequestService } from "../services/songRequestService";
import {
  DEFAULT_SONG_NOW_PLAYING_OVERLAY_CONFIG,
  DEFAULT_SONG_PLAYLIST_OVERLAY_CONFIG,
  DEFAULT_SONG_QUEUE_OVERLAY_CONFIG,
  type SongNowPlayingOverlayConfig,
  type SongQueueOverlayConfig,
  type SongRequestOverlaySnapshot,
} from "../types/songRequest";
import type { OverlayPosition } from "../types/stream";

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

export function SongNowPlayingRenderer({
  overlay,
}: {
  overlay: SongRequestOverlaySnapshot | null;
}) {
  const prefersReducedMotion = useReducedMotion();
  const cfg: SongNowPlayingOverlayConfig =
    overlay?.overlayConfigs?.nowPlaying ?? DEFAULT_SONG_NOW_PLAYING_OVERLAY_CONFIG;

  if (!cfg.enabled) {
    return <div className="h-full w-full bg-transparent" />;
  }

  const track = overlay?.nowPlaying ?? null;
  const posClass =
    POSITION_CLASSES[cfg.position] ?? POSITION_CLASSES["Bottom Left"];
  const cardBg = hexToRgba(cfg.backgroundColor, cfg.backgroundOpacity);

  return (
    <div
      className={`flex h-full w-full bg-transparent p-6 sm:p-10 ${posClass}`}
      style={{ fontFamily: cfg.fontFamily }}
    >
      <AnimatePresence mode="wait">
        {track ? (
          <motion.div
            key={track.requestId}
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.96 }}
            animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -12, scale: 0.97 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="flex w-full max-w-md items-center gap-3.5 rounded-2xl border p-3.5 shadow-2xl backdrop-blur-md"
            style={{
              backgroundColor: cardBg,
              borderColor: hexToRgba(cfg.accentColor, 45),
              color: cfg.textColor,
            }}
          >
            {cfg.showThumbnail ? (
              <div className="relative h-14 w-20 shrink-0 overflow-hidden rounded-xl border border-white/15 bg-black">
                <img
                  src={track.thumbnail}
                  alt={track.title}
                  className="h-full w-full object-cover"
                />
              </div>
            ) : (
              <div
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/15"
                style={{ backgroundColor: hexToRgba(cfg.accentColor, 20) }}
              >
                <Disc3
                  className={`h-5 w-5 ${
                    overlay?.playerStatus === "playing" && !prefersReducedMotion
                      ? "animate-spin"
                      : ""
                  }`}
                  style={{ color: cfg.accentColor }}
                  aria-hidden="true"
                />
              </div>
            )}

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide uppercase">
                <span
                  className="inline-block h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: cfg.accentColor }}
                  aria-hidden="true"
                />
                <span style={{ color: cfg.accentColor }}>
                  {overlay?.playerStatus === "playing" ? "Now Playing" : "Track Ready"}
                </span>
              </div>
              <p className="mt-0.5 truncate text-sm font-bold leading-snug">
                {track.title}
              </p>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs opacity-75">
                {cfg.showChannel && <span className="truncate">{track.channel}</span>}
                {cfg.showChannel && cfg.showRequester && <span>·</span>}
                {cfg.showRequester && (
                  <span className="truncate font-medium">
                    Request @{track.requesterUsername}
                  </span>
                )}
              </div>
            </div>
          </motion.div>
        ) : cfg.showEmptyState ? (
          <motion.div
            key="now-playing-empty"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex items-center gap-2.5 rounded-xl border px-4 py-2.5 text-xs font-medium backdrop-blur-md"
            style={{
              backgroundColor: cardBg,
              borderColor: "rgba(255,255,255,0.12)",
              color: cfg.textColor,
            }}
          >
            <Music2 className="h-4 w-4 opacity-70" aria-hidden="true" />
            <span>{cfg.emptyMessage}</span>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

export function SongQueueRenderer({
  overlay,
}: {
  overlay: SongRequestOverlaySnapshot | null;
}) {
  const prefersReducedMotion = useReducedMotion();
  const cfg: SongQueueOverlayConfig =
    overlay?.overlayConfigs?.queue ?? DEFAULT_SONG_QUEUE_OVERLAY_CONFIG;

  if (!cfg.enabled) {
    return <div className="h-full w-full bg-transparent" />;
  }

  const items = (overlay?.queue ?? []).slice(0, cfg.maxVisibleItems);
  const posClass =
    POSITION_CLASSES[cfg.position] ?? POSITION_CLASSES["Top Right"];
  const cardBg = hexToRgba(cfg.backgroundColor, cfg.backgroundOpacity);

  return (
    <div
      className={`flex h-full w-full bg-transparent p-6 sm:p-10 ${posClass}`}
      style={{ fontFamily: cfg.fontFamily }}
    >
      <AnimatePresence mode="wait">
        {items.length > 0 ? (
          <motion.div
            key="song-queue-card"
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 16 }}
            animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-sm rounded-2xl border p-4 shadow-2xl backdrop-blur-md"
            style={{
              backgroundColor: cardBg,
              borderColor: hexToRgba(cfg.accentColor, 40),
              color: cfg.textColor,
            }}
          >
            <div className="mb-2.5 flex items-center justify-between gap-2 border-b border-white/10 pb-2">
              <div className="flex items-center gap-2 text-xs font-bold tracking-wide uppercase">
                <ListMusic
                  className="h-3.5 w-3.5"
                  style={{ color: cfg.accentColor }}
                  aria-hidden="true"
                />
                <span>Song Request Queue</span>
              </div>
              <span className="font-mono text-[11px] opacity-70 tabular-nums">
                {overlay?.queue.length ?? items.length} lagu
              </span>
            </div>

            <ul className="space-y-2">
              <AnimatePresence initial={false}>
                {items.map((item, idx) => (
                  <motion.li
                    key={item.requestId}
                    layout={!prefersReducedMotion}
                    initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: 10 }}
                    animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, x: 0 }}
                    exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: -10 }}
                    transition={{ duration: 0.2 }}
                    className="flex items-center justify-between gap-2.5 rounded-lg bg-white/[0.04] px-2.5 py-2"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-2.5">
                      {cfg.showPositionNumbers && (
                        <span
                          className="w-5 shrink-0 font-mono text-xs font-bold tabular-nums"
                          style={{ color: cfg.accentColor }}
                        >
                          #{idx + 1}
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold leading-tight">
                          {item.title}
                        </p>
                        {cfg.showRequester && (
                          <p className="mt-0.5 truncate text-[11px] opacity-70">
                            @{item.requesterUsername}
                          </p>
                        )}
                      </div>
                    </div>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          </motion.div>
        ) : cfg.showEmptyState ? (
          <motion.div
            key="song-queue-empty"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-medium backdrop-blur-md"
            style={{
              backgroundColor: cardBg,
              borderColor: "rgba(255,255,255,0.12)",
              color: cfg.textColor,
            }}
          >
            <ListMusic className="h-4 w-4 opacity-70" aria-hidden="true" />
            <span>{cfg.emptyMessage}</span>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

/**
 * Standalone Browser Source Renderer for Song Request Now Playing and Request Queue overlays.
 * Transparent background, zero dashboard UI, zero dummy data.
 */
export function SongRequestOverlayPage({
  type,
}: {
  type: "song-now-playing" | "song-queue" | "song-playlist";
}) {
  const { id } = useParams<{ id: string }>();
  const [overlayState, setOverlayState] =
    useState<SongRequestOverlaySnapshot | null>(null);

  useEffect(() => {
    const htmlEl = document.documentElement;
    const bodyEl = document.body;
    const prevHtmlBg = htmlEl.style.backgroundColor;
    const prevBodyBg = bodyEl.style.backgroundColor;

    htmlEl.style.backgroundColor = "transparent";
    bodyEl.style.backgroundColor = "transparent";

    return () => {
      htmlEl.style.backgroundColor = prevHtmlBg;
      bodyEl.style.backgroundColor = prevBodyBg;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    const refreshState = () => {
      void songRequestService
        .getOverlayState()
        .then((initial) => {
          if (!cancelled) {
            setOverlayState(initial);
          }
        })
        .catch(() => {
          // Keep last available overlay data while disconnected; reconnect handles recovery
        });
    };

    refreshState();

    const unsub = subscribeSongRequestOverlay(id || type, type, (nextOverlay) => {
      setOverlayState(nextOverlay);
    });

    const unsubStatus = onOverlayRealtimeStatusChange((status) => {
      if (status === "connected") {
        refreshState();
      }
    });

    return () => {
      cancelled = true;
      unsubStatus();
      unsub();
    };
  }, [id, type]);

  return (
    <div className="h-screen w-screen overflow-hidden bg-transparent">
      {type === "song-now-playing" ? (
        <SongNowPlayingRenderer overlay={overlayState} />
      ) : type === "song-queue" ? (
        <SongQueueRenderer overlay={overlayState} />
      ) : (
        <PlaylistRunningTextRenderer
          playlist={overlayState?.playlist ?? []}
          config={
            overlayState?.overlayConfigs?.playlist ??
            DEFAULT_SONG_PLAYLIST_OVERLAY_CONFIG
          }
        />
      )}
    </div>
  );
}
