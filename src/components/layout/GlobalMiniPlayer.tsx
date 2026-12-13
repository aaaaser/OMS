import {
  Disc3,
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
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useMusicPlayer } from "../../context/MusicPlayerContext";

function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function GlobalMiniPlayer() {
  const navigate = useNavigate();
  const location = useLocation();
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
    nextTrack,
    previousTrack,
    seekTo,
    setVolume,
    toggleMute,
    cycleRepeatMode,
    toggleShuffleMode,
  } = useMusicPlayer();

  const [thumbFailed, setThumbFailed] = useState(false);

  useEffect(() => {
    setThumbFailed(false);
  }, [currentSong?.videoId]);

  const statusText =
    playbackStatus === "playing"
      ? "Playing"
      : playbackStatus === "paused"
        ? "Paused"
        : playbackStatus === "loading"
          ? "Memuat..."
          : playbackStatus === "autoplay-blocked"
            ? "Autoplay Diblokir"
            : playbackStatus === "error"
              ? "Playback Bermasalah"
              : "Idle";

  const statusColorClass =
    playbackStatus === "playing"
      ? "text-emerald-400"
      : playbackStatus === "autoplay-blocked" || playbackStatus === "error"
        ? "text-amber-300"
        : "text-zinc-400";

  const onPlayerPage =
    location.pathname === "/song-request" &&
    new URLSearchParams(location.search).get("tab") === "player";

  const safeDuration = Math.max(1, duration);
  const clampedTime = Math.min(currentTime, safeDuration);

  const repeatLabel =
    repeatMode === "one"
      ? "Repeat Lagu Ini (1)"
      : repeatMode === "all"
        ? "Repeat Antrean (All)"
        : "Repeat Nonaktif";

  return (
    <footer
      aria-label="Global Persistent Music Player"
      data-testid="global-mini-player"
      className="shrink-0 border-t border-white/[0.08] bg-[#0E111A]"
    >
      {/* Top Edge Thin Progress Scrubber */}
      <div className="relative flex h-2 items-center bg-white/[0.04]">
        <div
          className="pointer-events-none h-full bg-[#7C5CFF] transition-[width] duration-200"
          style={{
            width: currentSong && duration > 0 ? `${(clampedTime / safeDuration) * 100}%` : "0%",
          }}
        />
        <input
          type="range"
          min={0}
          max={safeDuration}
          value={currentSong ? clampedTime : 0}
          disabled={!currentSong || duration <= 0}
          onChange={(e) => seekTo(Number(e.target.value))}
          aria-label="Posisi pemutaran lagu"
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-default"
        />
      </div>

      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 lg:px-6">
        {/* Track Info */}
        <div className="flex min-w-0 flex-1 items-center gap-3 basis-48">
          {currentSong && currentSong.thumbnail && !thumbFailed ? (
            <img
              src={currentSong.thumbnail}
              alt={currentSong.title}
              onError={() => setThumbFailed(true)}
              className="h-10 w-16 shrink-0 rounded-md border border-white/10 object-cover bg-black"
            />
          ) : (
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-white/[0.08] bg-[#141724] text-zinc-500">
              <Music2 className="h-4 w-4" aria-hidden="true" />
            </div>
          )}

          <div className="min-w-0 flex-1">
            {currentSong ? (
              <>
                <p className="truncate text-xs font-semibold text-white">
                  {currentSong.title}
                </p>
                <p className="mt-0.5 truncate text-[11px] text-zinc-400">
                  <span>{currentSong.channel || "YouTube"}</span>
                  <span className="mx-1.5 text-zinc-600">·</span>
                  <span className="text-[#C4B5FD]">
                    @{currentSong.requesterUsername}
                  </span>
                  <span className="mx-1.5 text-zinc-600">·</span>
                  <span className={`font-medium ${statusColorClass}`}>
                    {statusText}
                  </span>
                  {(apiError || errorMessage) && (
                    <span className="ml-1.5 text-amber-300">
                      — {apiError || errorMessage}
                    </span>
                  )}
                </p>
              </>
            ) : (
              <>
                <p className="truncate text-xs font-medium text-zinc-200">
                  Belum ada lagu aktif
                </p>
                <p className="mt-0.5 truncate text-[11px] text-zinc-500">
                  <span className={statusColorClass}>{statusText}</span>
                  <span className="mx-1.5 text-zinc-600">·</span>
                  <span>
                    {pendingCount > 0
                      ? `${pendingCount} lagu siap diputar di antrean`
                      : "Tambahkan atau request lagu untuk memutar"}
                  </span>
                </p>
              </>
            )}
          </div>
        </div>

        {/* Center Transport Controls + Time */}
        <div className="flex items-center gap-1 sm:gap-2">
          <button
            type="button"
            onClick={toggleShuffleMode}
            title={shuffleMode ? "Shuffle Aktif" : "Shuffle Nonaktif"}
            aria-label={shuffleMode ? "Matikan shuffle" : "Aktifkan shuffle"}
            aria-pressed={shuffleMode}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-md border transition-colors cursor-pointer ${
              shuffleMode
                ? "border-[#7C5CFF]/50 bg-[#7C5CFF]/20 text-[#C4B5FD]"
                : "border-transparent text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-200"
            }`}
          >
            <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => void previousTrack()}
            title="Lagu Sebelumnya"
            aria-label="Lagu Sebelumnya"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/10 bg-white/[0.03] text-zinc-200 hover:bg-white/[0.08] cursor-pointer"
          >
            <SkipBack className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            disabled={!currentSong && pendingCount === 0}
            onClick={togglePlayPause}
            aria-label={
              playbackStatus === "playing" ? "Jeda lagu" : "Putar lagu"
            }
            className="inline-flex h-9 min-w-9 items-center justify-center gap-1.5 rounded-lg bg-[#7C5CFF] px-3 text-xs font-semibold text-white shadow-[0_0_16px_rgba(124,92,255,0.28)] transition-colors hover:bg-[#6D4AFF] disabled:opacity-40 cursor-pointer"
          >
            {playbackStatus === "playing" ? (
              <Pause className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">
              {playbackStatus === "playing" ? "Pause" : "Play"}
            </span>
          </button>

          <button
            type="button"
            disabled={!currentSong && pendingCount === 0}
            onClick={() => void nextTrack()}
            title="Lagu Berikutnya"
            aria-label="Lagu Berikutnya"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/10 bg-white/[0.03] text-zinc-200 hover:bg-white/[0.08] disabled:opacity-40 cursor-pointer"
          >
            <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={cycleRepeatMode}
            title={repeatLabel}
            aria-label={repeatLabel}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-md border transition-colors cursor-pointer ${
              repeatMode !== "off"
                ? "border-[#7C5CFF]/50 bg-[#7C5CFF]/20 text-[#C4B5FD]"
                : "border-transparent text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-200"
            }`}
          >
            {repeatMode === "one" ? (
              <Repeat1 className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Repeat className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>

          <span className="ml-1 hidden font-mono text-[11px] text-zinc-400 tabular-nums md:inline">
            {formatDuration(currentTime)} / {formatDuration(duration)}
          </span>
        </div>

        {/* Right Volume + Open Full Player */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? "Aktifkan suara" : "Bisukan suara"}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/10 bg-white/[0.03] text-zinc-300 hover:text-white md:hidden cursor-pointer"
          >
            {muted || volume === 0 ? (
              <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>

          <div className="hidden items-center gap-2 rounded-lg border border-white/[0.08] bg-[#090A0F] px-2.5 py-1.5 md:flex">
            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? "Aktifkan suara" : "Bisukan suara"}
              className="text-zinc-300 hover:text-white cursor-pointer"
            >
              {muted || volume === 0 ? (
                <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={100}
              value={muted ? 0 : volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              aria-label="Volume pemutar"
              className="w-20 accent-[#7C5CFF] cursor-pointer"
            />
            <span className="w-7 text-right font-mono text-[11px] text-zinc-400 tabular-nums">
              {muted ? 0 : volume}%
            </span>
          </div>

          <button
            type="button"
            onClick={() => navigate("/song-request?tab=player")}
            className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors cursor-pointer ${
              onPlayerPage
                ? "border-[#7C5CFF]/50 bg-[#7C5CFF]/15 text-[#C4B5FD]"
                : "border-white/12 bg-white/[0.04] text-zinc-200 hover:bg-white/[0.08]"
            }`}
          >
            <Disc3 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Buka Player</span>
            <span className="sm:hidden">Player</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
