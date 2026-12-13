import { Check, Copy, ExternalLink } from "lucide-react";
import { useState } from "react";
import { copyTextToClipboard } from "../overlays/OverlayUrlCard";
import type {
  SongLibraryItem,
  SongNowPlayingOverlayConfig,
  SongPlaylistOverlayConfig,
  SongQueueOverlayConfig,
  SongRequestOverlayConfigs,
} from "../../types/songRequest";
import type { OverlayPosition } from "../../types/stream";
import { getSongRequestOverlayUrl } from "../../utils/overlayUrl";
import { PlaylistRunningTextSection } from "./PlaylistRunningTextSection";

const POSITIONS: OverlayPosition[] = [
  "Top Left",
  "Top Center",
  "Top Right",
  "Center Left",
  "Center",
  "Center Right",
  "Bottom Left",
  "Bottom Center",
  "Bottom Right",
];

interface SongRequestOverlaySectionProps {
  overlayConfigs: SongRequestOverlayConfigs;
  playlist: SongLibraryItem[];
  onUpdateOverlays: (patch: {
    nowPlaying?: Partial<SongNowPlayingOverlayConfig>;
    queue?: Partial<SongQueueOverlayConfig>;
    playlist?: Partial<SongPlaylistOverlayConfig>;
  }) => Promise<void>;
}

export function SongRequestOverlaySection({
  overlayConfigs,
  playlist,
  onUpdateOverlays,
}: SongRequestOverlaySectionProps) {
  const [copiedType, setCopiedType] = useState<string | null>(null);
  const nowPlayingUrl = getSongRequestOverlayUrl("song-now-playing");
  const queueUrl = getSongRequestOverlayUrl("song-queue");

  const handleCopy = async (key: string, url: string) => {
    await copyTextToClipboard(url);
    setCopiedType(key);
    window.setTimeout(() => setCopiedType(null), 1800);
  };

  return (
    <section className="rounded-xl border border-white/[0.08] bg-[#11141E] p-5 sm:p-6 space-y-6">
      <div>
        <h3 className="font-display text-base font-semibold text-white">
          Browser Source Overlay (OBS / TikTok LIVE Studio)
        </h3>
        <p className="mt-1 text-xs text-zinc-400">
          Salin URL terpisah untuk menampilkan lagu yang sedang diputar dan daftar antrean secara real-time dengan latar transparan.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Now Playing Overlay Card */}
        <div className="space-y-4 rounded-xl border border-white/[0.08] bg-[#0B0D14] p-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h4 className="text-sm font-semibold text-white">
                Now Playing Overlay
              </h4>
              <p className="text-[11px] text-zinc-400">
                Menampilkan lagu aktif, channel, thumbnail, dan username peminta.
              </p>
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={overlayConfigs.nowPlaying.enabled}
                onChange={(e) =>
                  void onUpdateOverlays({
                    nowPlaying: { enabled: e.target.checked },
                  })
                }
                className="h-4 w-4 accent-[#7C5CFF]"
              />
              <span>Aktif</span>
            </label>
          </div>

          <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-[#090A0F] px-3 py-2">
            <code className="min-w-0 flex-1 truncate font-mono text-[11px] text-zinc-300">
              {nowPlayingUrl}
            </code>
            <button
              type="button"
              onClick={() => void handleCopy("now-playing", nowPlayingUrl)}
              className="inline-flex shrink-0 items-center gap-1 rounded bg-[#7C5CFF]/20 px-2.5 py-1 text-[11px] font-medium text-[#C4B5FD] hover:bg-[#7C5CFF]/30 cursor-pointer"
            >
              {copiedType === "now-playing" ? (
                <Check className="h-3 w-3" aria-hidden="true" />
              ) : (
                <Copy className="h-3 w-3" aria-hidden="true" />
              )}
              <span>{copiedType === "now-playing" ? "Tersalin" : "Salin"}</span>
            </button>
            <a
              href="/overlay/song-now-playing"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Buka Now Playing Overlay"
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded border border-white/10 text-zinc-400 hover:text-white"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="sr-np-pos"
                className="block text-[11px] font-medium text-zinc-400"
              >
                Posisi Layar
              </label>
              <select
                id="sr-np-pos"
                value={overlayConfigs.nowPlaying.position}
                onChange={(e) =>
                  void onUpdateOverlays({
                    nowPlaying: { position: e.target.value as OverlayPosition },
                  })
                }
                className="mt-1 w-full rounded-md border border-white/12 bg-[#090A0F] px-2.5 py-1.5 text-xs text-white focus:border-[#7C5CFF] focus:outline-none"
              >
                {POSITIONS.map((pos) => (
                  <option key={pos} value={pos}>
                    {pos}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="sr-np-accent"
                className="block text-[11px] font-medium text-zinc-400"
              >
                Warna Aksen
              </label>
              <input
                id="sr-np-accent"
                type="color"
                value={overlayConfigs.nowPlaying.accentColor}
                onChange={(e) =>
                  void onUpdateOverlays({
                    nowPlaying: { accentColor: e.target.value },
                  })
                }
                className="mt-1 h-8 w-full cursor-pointer rounded border border-white/12 bg-[#090A0F] p-0.5"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
            <input
              type="checkbox"
              checked={overlayConfigs.nowPlaying.showEmptyState}
              onChange={(e) =>
                void onUpdateOverlays({
                  nowPlaying: { showEmptyState: e.target.checked },
                })
              }
              className="h-4 w-4 accent-[#7C5CFF]"
            />
            <span>Tampilkan pesan saat kosong (jika mati = transparan penuh)</span>
          </label>

          {overlayConfigs.nowPlaying.showEmptyState && (
            <input
              type="text"
              value={overlayConfigs.nowPlaying.emptyMessage}
              maxLength={120}
              onChange={(e) =>
                void onUpdateOverlays({
                  nowPlaying: { emptyMessage: e.target.value },
                })
              }
              aria-label="Pesan kosong Now Playing"
              className="w-full rounded-md border border-white/12 bg-[#090A0F] px-2.5 py-1.5 text-xs text-white focus:border-[#7C5CFF] focus:outline-none"
            />
          )}
        </div>

        {/* Request Queue Overlay Card */}
        <div className="space-y-4 rounded-xl border border-white/[0.08] bg-[#0B0D14] p-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h4 className="text-sm font-semibold text-white">
                Request Queue Overlay
              </h4>
              <p className="text-[11px] text-zinc-400">
                Menampilkan daftar antrean lagu menunggu beserta requester.
              </p>
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={overlayConfigs.queue.enabled}
                onChange={(e) =>
                  void onUpdateOverlays({
                    queue: { enabled: e.target.checked },
                  })
                }
                className="h-4 w-4 accent-[#7C5CFF]"
              />
              <span>Aktif</span>
            </label>
          </div>

          <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-[#090A0F] px-3 py-2">
            <code className="min-w-0 flex-1 truncate font-mono text-[11px] text-zinc-300">
              {queueUrl}
            </code>
            <button
              type="button"
              onClick={() => void handleCopy("queue", queueUrl)}
              className="inline-flex shrink-0 items-center gap-1 rounded bg-[#7C5CFF]/20 px-2.5 py-1 text-[11px] font-medium text-[#C4B5FD] hover:bg-[#7C5CFF]/30 cursor-pointer"
            >
              {copiedType === "queue" ? (
                <Check className="h-3 w-3" aria-hidden="true" />
              ) : (
                <Copy className="h-3 w-3" aria-hidden="true" />
              )}
              <span>{copiedType === "queue" ? "Tersalin" : "Salin"}</span>
            </button>
            <a
              href="/overlay/song-queue"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Buka Request Queue Overlay"
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded border border-white/10 text-zinc-400 hover:text-white"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="sr-q-pos"
                className="block text-[11px] font-medium text-zinc-400"
              >
                Posisi Layar
              </label>
              <select
                id="sr-q-pos"
                value={overlayConfigs.queue.position}
                onChange={(e) =>
                  void onUpdateOverlays({
                    queue: { position: e.target.value as OverlayPosition },
                  })
                }
                className="mt-1 w-full rounded-md border border-white/12 bg-[#090A0F] px-2.5 py-1.5 text-xs text-white focus:border-[#7C5CFF] focus:outline-none"
              >
                {POSITIONS.map((pos) => (
                  <option key={pos} value={pos}>
                    {pos}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="sr-q-max"
                className="block text-[11px] font-medium text-zinc-400"
              >
                Maksimal Tampil di Overlay
              </label>
              <input
                id="sr-q-max"
                type="number"
                min={1}
                max={10}
                value={overlayConfigs.queue.maxVisibleItems}
                onChange={(e) =>
                  void onUpdateOverlays({
                    queue: {
                      maxVisibleItems: Math.max(
                        1,
                        Math.min(10, Number(e.target.value) || 5)
                      ),
                    },
                  })
                }
                className="mt-1 w-full rounded-md border border-white/12 bg-[#090A0F] px-2.5 py-1.5 text-xs text-white tabular-nums focus:border-[#7C5CFF] focus:outline-none"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
            <input
              type="checkbox"
              checked={overlayConfigs.queue.showEmptyState}
              onChange={(e) =>
                void onUpdateOverlays({
                  queue: { showEmptyState: e.target.checked },
                })
              }
              className="h-4 w-4 accent-[#7C5CFF]"
            />
            <span>Tampilkan pesan saat kosong (jika mati = transparan penuh)</span>
          </label>

          {overlayConfigs.queue.showEmptyState && (
            <input
              type="text"
              value={overlayConfigs.queue.emptyMessage}
              maxLength={120}
              onChange={(e) =>
                void onUpdateOverlays({
                  queue: { emptyMessage: e.target.value },
                })
              }
              aria-label="Pesan kosong Request Queue"
              className="w-full rounded-md border border-white/12 bg-[#090A0F] px-2.5 py-1.5 text-xs text-white focus:border-[#7C5CFF] focus:outline-none"
            />
          )}
        </div>
      </div>

      <PlaylistRunningTextSection
        config={overlayConfigs.playlist}
        playlist={playlist}
        onSaveConfig={(patch) => onUpdateOverlays({ playlist: patch })}
      />
    </section>
  );
}
