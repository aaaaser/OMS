import {
  AlertTriangle,
  ExternalLink,
  Music2,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import type {
  PlayerRuntimeStatus,
  SongRequestQueueItem,
} from "../../types/songRequest";

interface YouTubePlayerInstance {
  loadVideoById(videoId: string): void;
  playVideo(): void;
  pauseVideo(): void;
  stopVideo(): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  setVolume(volume: number): void;
  getCurrentTime(): number;
  getDuration(): number;
  getPlayerState(): number;
  destroy(): void;
}

interface YouTubeNamespace {
  Player: new (
    elementId: string | HTMLElement,
    options: {
      height?: string;
      width?: string;
      videoId?: string;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (event: { target: YouTubePlayerInstance }) => void;
        onStateChange?: (event: {
          data: number;
          target: YouTubePlayerInstance;
        }) => void;
        onError?: (event: { data: number }) => void;
      };
    }
  ) => YouTubePlayerInstance;
  PlayerState?: {
    UNSTARTED: number;
    ENDED: number;
    PLAYING: number;
    PAUSED: number;
    BUFFERING: number;
    CUED: number;
  };
}

declare global {
  interface Window {
    YT?: YouTubeNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

const YOUTUBE_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;

let ytApiPromise: Promise<YouTubeNamespace> | null = null;

function loadYouTubeIframeApi(): Promise<YouTubeNamespace> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Browser runtime unavailable"));
  }
  if (window.YT && typeof window.YT.Player === "function") {
    return Promise.resolve(window.YT);
  }
  if (ytApiPromise) {
    return ytApiPromise;
  }

  ytApiPromise = new Promise<YouTubeNamespace>((resolve, reject) => {
    const timeout = window.setTimeout(() => {
      ytApiPromise = null;
      reject(new Error("YouTube IFrame API timeout (mode offline atau koneksi diblokir)."));
    }, 8000);

    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      window.clearTimeout(timeout);
      if (typeof prevReady === "function") {
        prevReady();
      }
      if (window.YT && typeof window.YT.Player === "function") {
        resolve(window.YT);
      } else {
        ytApiPromise = null;
        reject(new Error("YouTube IFrame API gagal diinisialisasi."));
      }
    };

    const existing = document.querySelector(
      'script[src="https://www.youtube.com/iframe_api"]'
    );
    if (!existing) {
      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;
      script.onerror = () => {
        window.clearTimeout(timeout);
        ytApiPromise = null;
        reject(
          new Error(
            "Tidak dapat memuat YouTube IFrame API (periksa koneksi internet)."
          )
        );
      };
      document.head.appendChild(script);
    }
  });

  return ytApiPromise;
}

function mapYouTubeErrorCode(code: number): string {
  switch (code) {
    case 2:
      return "ID video YouTube tidak valid.";
    case 5:
      return "Terjadi kesalahan pemutaran HTML5 di browser.";
    case 100:
      return "Video tidak ditemukan atau bersifat pribadi.";
    case 101:
    case 150:
      return "Pemilik video menonaktifkan pemutaran tersemat (embed).";
    default:
      return `Pemutaran YouTube gagal (kode ${code}).`;
  }
}

function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

interface YouTubePlayerPanelProps {
  mode: "full" | "mini";
  currentSong: SongRequestQueueItem | null;
  pendingCount: number;
  onReportState: (input: {
    requestId?: string | null;
    status: PlayerRuntimeStatus;
    currentSeconds?: number;
    durationSeconds?: number;
    volume?: number;
    errorMessage?: string | null;
  }) => Promise<void>;
  onTrackEnded: (requestId?: string) => Promise<void>;
  onNext: () => Promise<void>;
  onPrevious: () => Promise<void>;
  onStartQueue: () => Promise<void>;
  onOpenPlayerTab: () => void;
}

export function YouTubePlayerPanel({
  mode,
  currentSong,
  pendingCount,
  onReportState,
  onTrackEnded,
  onNext,
  onPrevious,
  onStartQueue,
  onOpenPlayerTab,
}: YouTubePlayerPanelProps) {
  const containerId = useId().replace(/:/g, "");
  const playerRef = useRef<YouTubePlayerInstance | null>(null);
  const playerReadyRef = useRef(false);
  const activeVideoRef = useRef<string | null>(null);
  const currentSongRef = useRef<SongRequestQueueItem | null>(currentSong);
  currentSongRef.current = currentSong;

  const [apiError, setApiError] = useState<string | null>(null);
  const [localStatus, setLocalStatus] = useState<PlayerRuntimeStatus>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(80);
  const [muted, setMuted] = useState(false);

  const autoplayTimerRef = useRef<number | null>(null);

  const clearAutoplayTimer = useCallback(() => {
    if (autoplayTimerRef.current !== null) {
      window.clearTimeout(autoplayTimerRef.current);
      autoplayTimerRef.current = null;
    }
  }, []);

  // Initialize official YouTube IFrame Player once while mounted
  useEffect(() => {
    let cancelled = false;

    void loadYouTubeIframeApi()
      .then((YT) => {
        if (cancelled) return;
        const mountEl = document.getElementById(`yt-player-frame-${containerId}`);
        if (!mountEl) return;

        const initialId =
          currentSongRef.current &&
          YOUTUBE_ID_REGEX.test(currentSongRef.current.videoId)
            ? currentSongRef.current.videoId
            : undefined;

        playerRef.current = new YT.Player(mountEl, {
          width: "100%",
          height: "100%",
          ...(initialId ? { videoId: initialId } : {}),
          playerVars: {
            autoplay: initialId ? 1 : 0,
            controls: 1,
            rel: 0,
            modestbranding: 1,
            playsinline: 1,
            origin: window.location.origin,
          },
          events: {
            onReady: ({ target }) => {
              if (cancelled) return;
              playerReadyRef.current = true;
              target.setVolume(muted ? 0 : volume);
              if (currentSongRef.current && YOUTUBE_ID_REGEX.test(currentSongRef.current.videoId)) {
                activeVideoRef.current = currentSongRef.current.videoId;
                target.loadVideoById(currentSongRef.current.videoId);
              }
            },
            onStateChange: ({ data, target }) => {
              if (cancelled) return;
              const song = currentSongRef.current;
              const d = Number(target.getDuration?.() ?? 0);
              const t = Number(target.getCurrentTime?.() ?? 0);
              if (d > 0) setDuration(Math.round(d));
              if (t >= 0) setCurrentTime(Math.round(t));

              if (data === 1) {
                // PLAYING
                clearAutoplayTimer();
                setLocalStatus("playing");
                setErrorMessage(null);
                void onReportState({
                  requestId: song?.requestId ?? null,
                  status: "playing",
                  currentSeconds: Math.round(t),
                  durationSeconds: Math.round(d),
                  volume: muted ? 0 : volume,
                  errorMessage: null,
                });
              } else if (data === 2) {
                // PAUSED
                clearAutoplayTimer();
                setLocalStatus("paused");
                void onReportState({
                  requestId: song?.requestId ?? null,
                  status: "paused",
                  currentSeconds: Math.round(t),
                  durationSeconds: Math.round(d),
                  volume: muted ? 0 : volume,
                });
              } else if (data === 3) {
                // BUFFERING
                setLocalStatus("loading");
              } else if (data === 0) {
                // ENDED
                clearAutoplayTimer();
                setLocalStatus("ended");
                void onTrackEnded(song?.requestId);
              }
            },
            onError: ({ data }) => {
              if (cancelled) return;
              clearAutoplayTimer();
              const msg = mapYouTubeErrorCode(data);
              setLocalStatus("error");
              setErrorMessage(msg);
              void onReportState({
                requestId: currentSongRef.current?.requestId ?? null,
                status: "error",
                errorMessage: msg,
              });
            },
          },
        });
      })
      .catch((err) => {
        if (!cancelled) {
          setApiError(
            err instanceof Error
              ? err.message
              : "Pemutar YouTube tidak tersedia saat ini."
          );
          setLocalStatus("error");
        }
      });

    return () => {
      cancelled = true;
      clearAutoplayTimer();
      playerReadyRef.current = false;
      if (playerRef.current) {
        try {
          playerRef.current.stopVideo();
          playerRef.current.destroy();
        } catch {
          // Ignore destroy errors
        }
        playerRef.current = null;
      }
    };
    // Mount once for the lifetime of SongRequestPage so switching tabs preserves playback
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [containerId]);

  // Load new track when currentSong changes
  useEffect(() => {
    clearAutoplayTimer();
    if (!currentSong) {
      activeVideoRef.current = null;
      setLocalStatus("idle");
      setCurrentTime(0);
      setDuration(0);
      setErrorMessage(null);
      if (playerReadyRef.current && playerRef.current) {
        try {
          playerRef.current.stopVideo();
        } catch {
          // Ignore
        }
      }
      return;
    }

    if (!YOUTUBE_ID_REGEX.test(currentSong.videoId)) {
      setLocalStatus("error");
      setErrorMessage("Video ID YouTube tidak valid.");
      return;
    }

    if (activeVideoRef.current !== currentSong.videoId) {
      activeVideoRef.current = currentSong.videoId;
      setCurrentTime(0);
      setDuration(currentSong.durationSeconds ?? 0);
      setErrorMessage(null);
      setLocalStatus("loading");

      if (playerReadyRef.current && playerRef.current) {
        try {
          playerRef.current.loadVideoById(currentSong.videoId);
        } catch {
          setLocalStatus("error");
          setErrorMessage("Gagal memuat video ke YouTube IFrame Player.");
          return;
        }
      }

      // Detect browser autoplay block honestly if PLAYING hasn't started within 2.8s
      autoplayTimerRef.current = window.setTimeout(() => {
        const player = playerRef.current;
        const state = player?.getPlayerState?.();
        if (state !== 1 && state !== 3 && currentSongRef.current?.requestId === currentSong.requestId) {
          setLocalStatus("autoplay-blocked");
          void onReportState({
            requestId: currentSong.requestId,
            status: "autoplay-blocked",
          });
        }
      }, 2800);
    }
  }, [clearAutoplayTimer, currentSong, onReportState]);

  // Poll progress cleanly while playing
  useEffect(() => {
    if (localStatus !== "playing") return;
    const timer = window.setInterval(() => {
      const player = playerRef.current;
      if (!player) return;
      try {
        const t = Number(player.getCurrentTime?.() ?? 0);
        const d = Number(player.getDuration?.() ?? 0);
        if (Number.isFinite(t)) setCurrentTime(Math.round(t));
        if (Number.isFinite(d) && d > 0) setDuration(Math.round(d));
      } catch {
        // Ignore transient poll error
      }
    }, 800);

    return () => window.clearInterval(timer);
  }, [localStatus]);

  const handleTogglePlayPause = () => {
    const player = playerRef.current;
    if (!player || !currentSong) return;
    clearAutoplayTimer();
    if (localStatus === "playing") {
      player.pauseVideo();
    } else {
      player.playVideo();
    }
  };

  const handleSeek = (nextSec: number) => {
    const player = playerRef.current;
    if (!player || !currentSong) return;
    player.seekTo(nextSec, true);
    setCurrentTime(nextSec);
  };

  const handleVolumeChange = (nextVol: number) => {
    setVolume(nextVol);
    setMuted(nextVol === 0);
    if (playerReadyRef.current && playerRef.current) {
      playerRef.current.setVolume(nextVol);
    }
  };

  const handleToggleMute = () => {
    const nextMuted = !muted;
    setMuted(nextMuted);
    if (playerReadyRef.current && playerRef.current) {
      playerRef.current.setVolume(nextMuted ? 0 : volume);
    }
  };

  const statusText =
    localStatus === "playing"
      ? "Playing"
      : localStatus === "paused"
        ? "Paused"
        : localStatus === "loading"
          ? "Memuat Video..."
          : localStatus === "autoplay-blocked"
            ? "Autoplay Diblokir Browser"
            : localStatus === "error"
              ? "Playback Bermasalah"
              : "Idle";

  return (
    <div
      className={
        mode === "full"
          ? "grid grid-cols-1 gap-6 xl:grid-cols-12"
          : "rounded-xl border border-white/[0.08] bg-[#11141E] p-3.5"
      }
    >
      {/* Persistent IFrame Container (kept mounted across tabs) */}
      <div
        className={
          mode === "full"
            ? "xl:col-span-7 overflow-hidden rounded-xl border border-white/[0.08] bg-[#0B0D14]"
            : "fixed -left-[9999px] top-0 h-[180px] w-[320px] overflow-hidden opacity-0 pointer-events-none"
        }
      >
        <div className="relative aspect-video w-full bg-black">
          <div id={`yt-player-frame-${containerId}`} className="h-full w-full" />
          {!currentSong && !apiError && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#090A0F]/95 px-6 text-center">
              <Music2 className="h-9 w-9 text-zinc-600" aria-hidden="true" />
              <p className="mt-3 text-sm font-medium text-zinc-200">
                Belum ada lagu yang dimuat
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                {pendingCount > 0
                  ? `Ada ${pendingCount} lagu di antrean menunggu.`
                  : "Tambahkan lagu dari tab Song Library atau tunggu request penonton."}
              </p>
              {pendingCount > 0 && (
                <button
                  type="button"
                  onClick={() => void onStartQueue()}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#7C5CFF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#6D4AFF] cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Mulai Putar Antrean</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Controls Stage (Full mode or Mini bar) */}
      {mode === "full" ? (
        <section className="xl:col-span-5 flex flex-col justify-between rounded-xl border border-white/[0.08] bg-[#11141E] p-5 sm:p-6">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-zinc-400">
                Status Pemutaran
              </span>
              <span
                className={`text-xs font-semibold ${
                  localStatus === "playing"
                    ? "text-emerald-400"
                    : localStatus === "autoplay-blocked" || localStatus === "error"
                      ? "text-amber-300"
                      : "text-zinc-300"
                }`}
              >
                {statusText}
              </span>
            </div>

            {currentSong ? (
              <div className="mt-4 flex items-start gap-3.5 rounded-xl border border-white/[0.08] bg-[#0B0D14] p-3.5">
                <img
                  src={currentSong.thumbnail}
                  alt={currentSong.title}
                  className="h-14 w-24 shrink-0 rounded-md border border-white/10 object-cover bg-black"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-white">
                    {currentSong.title}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-zinc-400">
                    {currentSong.channel}
                  </p>
                  <p className="mt-1 text-xs text-[#C4B5FD]">
                    Request oleh @{currentSong.requesterUsername}
                  </p>
                </div>
              </div>
            ) : (
              <div className="mt-4 rounded-xl border border-dashed border-white/10 bg-[#0B0D14] px-4 py-6 text-center text-xs text-zinc-400">
                Tidak ada lagu aktif. Pilih lagu di antrean untuk memutar.
              </div>
            )}

            {(apiError || errorMessage || localStatus === "autoplay-blocked") && (
              <div
                role="alert"
                className="mt-4 space-y-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200"
              >
                <div className="flex items-start gap-2">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <p>
                    {apiError ||
                      errorMessage ||
                      "Browser memblokir autoplay otomatis. Klik tombol Play manual di bawah untuk memulai pemutaran."}
                  </p>
                </div>
                {currentSong && (
                  <a
                    href={currentSong.youtubeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-white underline"
                  >
                    <span>Buka langsung di YouTube</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                )}
              </div>
            )}
          </div>

          <div className="mt-6 space-y-4">
            {/* Progress Slider */}
            <div>
              <input
                type="range"
                min={0}
                max={Math.max(1, duration)}
                value={Math.min(currentTime, Math.max(1, duration))}
                disabled={!currentSong || duration <= 0}
                onChange={(e) => handleSeek(Number(e.target.value))}
                aria-label="Posisi waktu lagu"
                className="w-full accent-[#7C5CFF] cursor-pointer disabled:opacity-40"
              />
              <div className="mt-1 flex justify-between font-mono text-[11px] text-zinc-400 tabular-nums">
                <span>{formatDuration(currentTime)}</span>
                <span>{formatDuration(duration)}</span>
              </div>
            </div>

            {/* Playback Buttons */}
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => void onPrevious()}
                title="Lagu Sebelumnya"
                aria-label="Lagu Sebelumnya"
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/12 bg-white/[0.04] text-zinc-200 hover:bg-white/[0.08] cursor-pointer"
              >
                <SkipBack className="h-4 w-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                disabled={!currentSong && pendingCount === 0}
                onClick={() => {
                  if (!currentSong && pendingCount > 0) {
                    void onStartQueue();
                  } else {
                    handleTogglePlayPause();
                  }
                }}
                aria-label={localStatus === "playing" ? "Jeda lagu" : "Putar lagu"}
                className="inline-flex h-11 min-w-28 items-center justify-center gap-2 rounded-lg bg-[#7C5CFF] px-5 text-xs font-semibold text-white shadow-[0_0_18px_rgba(124,92,255,0.28)] hover:bg-[#6D4AFF] disabled:opacity-40 cursor-pointer"
              >
                {localStatus === "playing" ? (
                  <>
                    <Pause className="h-4 w-4" aria-hidden="true" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4" aria-hidden="true" />
                    <span>Play</span>
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={!currentSong && pendingCount === 0}
                onClick={() => void onNext()}
                title="Lagu Berikutnya"
                aria-label="Lagu Berikutnya"
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/12 bg-white/[0.04] text-zinc-200 hover:bg-white/[0.08] disabled:opacity-40 cursor-pointer"
              >
                <SkipForward className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Volume Control */}
            <div className="flex items-center gap-3 rounded-lg border border-white/[0.08] bg-[#0B0D14] px-3.5 py-2.5">
              <button
                type="button"
                onClick={handleToggleMute}
                aria-label={muted ? "Aktifkan suara" : "Bisukan suara"}
                className="text-zinc-300 hover:text-white cursor-pointer"
              >
                {muted || volume === 0 ? (
                  <VolumeX className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
              <input
                type="range"
                min={0}
                max={100}
                value={muted ? 0 : volume}
                onChange={(e) => handleVolumeChange(Number(e.target.value))}
                aria-label="Volume pemutar"
                className="flex-1 accent-[#7C5CFF] cursor-pointer"
              />
              <span className="w-9 text-right font-mono text-xs text-zinc-400 tabular-nums">
                {muted ? 0 : volume}%
              </span>
            </div>
          </div>
        </section>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            {currentSong ? (
              <>
                <img
                  src={currentSong.thumbnail}
                  alt={currentSong.title}
                  className="h-10 w-16 shrink-0 rounded border border-white/10 object-cover bg-black"
                />
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-white">
                    {currentSong.title}
                  </p>
                  <p className="truncate text-[11px] text-zinc-400">
                    @{currentSong.requesterUsername} · {statusText} ·{" "}
                    <span className="font-mono tabular-nums">
                      {formatDuration(currentTime)} / {formatDuration(duration)}
                    </span>
                  </p>
                </div>
              </>
            ) : (
              <p className="text-xs text-zinc-400">
                Player idle ·{" "}
                {pendingCount > 0
                  ? `${pendingCount} lagu siap diputar di antrean`
                  : "Belum ada lagu aktif"}
              </p>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {(currentSong || pendingCount > 0) && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    if (!currentSong && pendingCount > 0) {
                      void onStartQueue();
                    } else {
                      handleTogglePlayPause();
                    }
                  }}
                  aria-label={localStatus === "playing" ? "Jeda lagu" : "Putar lagu"}
                  className="inline-flex h-8 items-center gap-1 rounded-md bg-[#7C5CFF] px-3 text-xs font-medium text-white hover:bg-[#6D4AFF] cursor-pointer"
                >
                  {localStatus === "playing" ? (
                    <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{localStatus === "playing" ? "Pause" : "Play"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void onNext()}
                  aria-label="Lagu Berikutnya"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/12 text-zinc-300 hover:bg-white/[0.06] cursor-pointer"
                >
                  <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onOpenPlayerTab}
              className="rounded-md border border-white/12 bg-white/[0.04] px-2.5 py-1.5 text-xs font-medium text-zinc-200 hover:bg-white/[0.08] cursor-pointer"
            >
              Buka Player
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
