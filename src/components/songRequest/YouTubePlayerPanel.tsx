import {
  AlertTriangle,
  ExternalLink,
  Music2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useEffect, useRef } from "react";
import { useMusicPlayer } from "../../context/MusicPlayerContext";

function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function YouTubePlayerPanel() {
  const {
    currentSong,
    pendingCount,
    playbackStatus,
    apiError,
    errorMessage,
    currentTime,
    duration,
    volume,
    muted,
    repeatMode,
    shuffleMode,
    togglePlayPause,
    startQueue,
    nextTrack,
    previousTrack,
    seekTo,
    setVolume,
    toggleMute,
    cycleRepeatMode,
    toggleShuffleMode,
    registerPlayerStage,
  } = useMusicPlayer();

  const stageRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = stageRef.current;
    registerPlayerStage(el);
    return () => {
      registerPlayerStage(null);
    };
  }, [registerPlayerStage]);

  const statusText =
    playbackStatus === "playing"
      ? "Playing"
      : playbackStatus === "paused"
        ? "Paused"
        : playbackStatus === "loading"
          ? "Memuat Video..."
          : playbackStatus === "autoplay-blocked"
            ? "Autoplay Diblokir Browser"
            : playbackStatus === "error"
              ? "Playback Bermasalah"
              : "Idle";

  const repeatLabel =
    repeatMode === "one"
      ? "Repeat Lagu Ini (1)"
      : repeatMode === "all"
        ? "Repeat Antrean (All)"
        : "Repeat Nonaktif";

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      {/* Stage Slot: Global persistent YouTube iframe overlays here while Player tab is visible */}
      <div className="xl:col-span-7 overflow-hidden rounded-xl border border-white/[0.08] bg-[#0B0D14]">
        <div
          ref={stageRef}
          data-testid="yt-player-stage-slot"
          className="relative aspect-video w-full bg-black"
        >
          {(!currentSong || apiError) && (
            <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#090A0F]/95 px-6 text-center">
              <Music2 className="h-9 w-9 text-zinc-600" aria-hidden="true" />
              <p className="mt-3 text-sm font-medium text-zinc-200">
                {apiError ? "Pemutar YouTube Tidak Tersedia" : "Belum ada lagu yang dimuat"}
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                {apiError
                  ? apiError
                  : pendingCount > 0
                    ? `Ada ${pendingCount} lagu di antrean menunggu.`
                    : "Tambahkan lagu dari tab Song Library atau tunggu request penonton."}
              </p>
              {!apiError && pendingCount > 0 && (
                <button
                  type="button"
                  onClick={() => void startQueue()}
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

      {/* Controls Stage */}
      <section className="xl:col-span-5 flex flex-col justify-between rounded-xl border border-white/[0.08] bg-[#11141E] p-5 sm:p-6">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-zinc-400">
              Status Pemutaran
            </span>
            <span
              className={`text-xs font-semibold ${
                playbackStatus === "playing"
                  ? "text-emerald-400"
                  : playbackStatus === "autoplay-blocked" ||
                      playbackStatus === "error"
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

          {(apiError ||
            errorMessage ||
            playbackStatus === "autoplay-blocked") && (
            <div
              role="alert"
              className="mt-4 space-y-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200"
            >
              <div className="flex items-start gap-2">
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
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
              onChange={(e) => seekTo(Number(e.target.value))}
              aria-label="Posisi waktu lagu"
              className="w-full accent-[#7C5CFF] cursor-pointer disabled:opacity-40"
            />
            <div className="mt-1 flex justify-between font-mono text-[11px] text-zinc-400 tabular-nums">
              <span>{formatDuration(currentTime)}</span>
              <span>{formatDuration(duration)}</span>
            </div>
          </div>

          {/* Playback Buttons */}
          <div className="flex items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={toggleShuffleMode}
              title={shuffleMode ? "Shuffle Aktif" : "Shuffle Nonaktif"}
              aria-label={shuffleMode ? "Matikan shuffle" : "Aktifkan shuffle"}
              aria-pressed={shuffleMode}
              className={`inline-flex h-10 w-10 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                shuffleMode
                  ? "border-[#7C5CFF]/50 bg-[#7C5CFF]/20 text-[#C4B5FD]"
                  : "border-white/12 bg-white/[0.04] text-zinc-300 hover:bg-white/[0.08]"
              }`}
            >
              <Shuffle className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => void previousTrack()}
              title="Lagu Sebelumnya"
              aria-label="Lagu Sebelumnya"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/12 bg-white/[0.04] text-zinc-200 hover:bg-white/[0.08] cursor-pointer"
            >
              <SkipBack className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              disabled={!currentSong && pendingCount === 0}
              onClick={togglePlayPause}
              aria-label={
                playbackStatus === "playing" ? "Jeda lagu" : "Putar lagu"
              }
              className="inline-flex h-11 min-w-28 items-center justify-center gap-2 rounded-lg bg-[#7C5CFF] px-5 text-xs font-semibold text-white shadow-[0_0_18px_rgba(124,92,255,0.28)] hover:bg-[#6D4AFF] disabled:opacity-40 cursor-pointer"
            >
              {playbackStatus === "playing" ? (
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
              onClick={() => void nextTrack()}
              title="Lagu Berikutnya"
              aria-label="Lagu Berikutnya"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/12 bg-white/[0.04] text-zinc-200 hover:bg-white/[0.08] disabled:opacity-40 cursor-pointer"
            >
              <SkipForward className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={cycleRepeatMode}
              title={repeatLabel}
              aria-label={repeatLabel}
              className={`inline-flex h-10 w-10 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                repeatMode !== "off"
                  ? "border-[#7C5CFF]/50 bg-[#7C5CFF]/20 text-[#C4B5FD]"
                  : "border-white/12 bg-white/[0.04] text-zinc-300 hover:bg-white/[0.08]"
              }`}
            >
              {repeatMode === "one" ? (
                <Repeat1 className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Repeat className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>

          {/* Volume Control */}
          <div className="flex items-center gap-3 rounded-lg border border-white/[0.08] bg-[#0B0D14] px-3.5 py-2.5">
            <button
              type="button"
              onClick={toggleMute}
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
              onChange={(e) => setVolume(Number(e.target.value))}
              aria-label="Volume pemutar"
              className="flex-1 accent-[#7C5CFF] cursor-pointer"
            />
            <span className="w-9 text-right font-mono text-xs text-zinc-400 tabular-nums">
              {muted ? 0 : volume}%
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}
