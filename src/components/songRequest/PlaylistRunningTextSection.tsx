import {
  Check,
  Copy,
  ExternalLink,
  Loader2,
  Pause,
  Play,
  Power,
  RotateCcw,
  Save,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { copyTextToClipboard } from "../overlays/OverlayUrlCard";
import {
  DEFAULT_SONG_PLAYLIST_OVERLAY_CONFIG,
  type PlaylistBackgroundMode,
  type PlaylistScrollDirection,
  type SongLibraryItem,
  type SongPlaylistOverlayConfig,
} from "../../types/songRequest";
import type { OverlayPosition } from "../../types/stream";
import { getSongPlaylistOverlayUrl } from "../../utils/overlayUrl";
import { PlaylistRunningTextRenderer } from "./PlaylistRunningTextRenderer";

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

const FONT_OPTIONS = [
  "Plus Jakarta Sans",
  "Poppins",
  "Montserrat",
  "Inter",
  "Roboto",
  "JetBrains Mono",
  "Arial",
];

interface PlaylistRunningTextSectionProps {
  config: SongPlaylistOverlayConfig;
  playlist: SongLibraryItem[];
  onSaveConfig: (patch: Partial<SongPlaylistOverlayConfig>) => Promise<void>;
}

export function PlaylistRunningTextSection({
  config,
  playlist,
  onSaveConfig,
}: PlaylistRunningTextSectionProps) {
  const [draft, setDraft] = useState<SongPlaylistOverlayConfig>(config);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [previewPaused, setPreviewPaused] = useState(false);
  const [backdrop, setBackdrop] = useState<"studio" | "transparent">("studio");

  useEffect(() => {
    setDraft(config);
  }, [config]);

  const overlayUrl = getSongPlaylistOverlayUrl(draft.id);
  const overlayPath = `/overlay/song-request/playlist/${encodeURIComponent(draft.id)}`;

  const hasUnsavedChanges = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(config),
    [draft, config]
  );

  const handleCopyUrl = async () => {
    await copyTextToClipboard(overlayUrl);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleToggleEnabled = async () => {
    const nextEnabled = !draft.enabled;
    setDraft((prev) => ({ ...prev, enabled: nextEnabled }));
    setSaving(true);
    try {
      await onSaveConfig({ ...draft, enabled: nextEnabled });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSettings = async () => {
    setSaving(true);
    try {
      await onSaveConfig(draft);
    } finally {
      setSaving(false);
    }
  };

  const handleResetStyle = async () => {
    const resetConfig: SongPlaylistOverlayConfig = {
      ...DEFAULT_SONG_PLAYLIST_OVERLAY_CONFIG,
      id: draft.id,
      enabled: draft.enabled,
    };
    setDraft(resetConfig);
    setSaving(true);
    try {
      await onSaveConfig(resetConfig);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5 rounded-xl border border-white/[0.08] bg-[#0B0D14] p-4 sm:p-5">
      {/* Header & Primary Controls */}
      <div className="flex flex-col justify-between gap-4 border-b border-white/[0.08] pb-4 lg:flex-row lg:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h4 className="font-display text-sm font-semibold text-white">
              Playlist Running Text Overlay
            </h4>
            <span className="text-xs text-zinc-400">
              · {draft.enabled ? "Aktif" : "Nonaktif"}
              {hasUnsavedChanges ? " · Perubahan belum disimpan" : ""}
            </span>
          </div>
          <p className="mt-1 text-xs text-zinc-400">
            Menampilkan seluruh lagu dari Song Library dalam daftar vertikal berjalan real-time untuk penonton TikTok LIVE.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleToggleEnabled()}
            disabled={saving}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              draft.enabled
                ? "border-emerald-500/35 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25"
                : "border-white/12 bg-white/[0.04] text-zinc-300 hover:bg-white/[0.08]"
            }`}
          >
            <Power className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{draft.enabled ? "Nonaktifkan Overlay" : "Aktifkan Overlay"}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleResetStyle()}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.04] px-3 py-2 text-xs font-medium text-zinc-200 hover:bg-white/[0.08] whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset Style</span>
          </button>

          <button
            type="button"
            onClick={() => void handleSaveSettings()}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#7C5CFF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#6D4AFF] disabled:opacity-50 whitespace-nowrap cursor-pointer"
          >
            {saving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>Save Settings</span>
          </button>
        </div>
      </div>

      {/* Overlay URL Row */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center rounded-lg border border-white/10 bg-[#090A0F] px-3 py-2.5">
        <span className="shrink-0 text-[11px] font-medium text-zinc-400">
          Browser Source URL:
        </span>
        <code className="min-w-0 flex-1 truncate font-mono text-xs text-zinc-200 select-all">
          {overlayUrl}
        </code>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => void handleCopyUrl()}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#7C5CFF]/20 px-3 py-1.5 text-xs font-medium text-[#C4B5FD] hover:bg-[#7C5CFF]/30 whitespace-nowrap cursor-pointer"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{copied ? "Tersalin" : "Copy Overlay URL"}</span>
          </button>
          <a
            href={overlayPath}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Buka Playlist Running Text Overlay"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/10 text-zinc-400 hover:bg-white/[0.06] hover:text-white"
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>

      {/* 2-Column Studio Grid: Settings Left + Live Preview Right */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 items-start">
        {/* Settings Form */}
        <div className="xl:col-span-6 space-y-5">
          {/* Title & Motion */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="sr-pl-title"
                className="block text-[11px] font-medium text-zinc-400"
              >
                Judul Overlay
              </label>
              <input
                id="sr-pl-title"
                type="text"
                maxLength={80}
                value={draft.title}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, title: e.target.value }))
                }
                className="mt-1 w-full rounded-md border border-white/12 bg-[#090A0F] px-2.5 py-1.5 text-xs text-white focus:border-[#7C5CFF] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="sr-pl-pos"
                className="block text-[11px] font-medium text-zinc-400"
              >
                Posisi Layar
              </label>
              <select
                id="sr-pl-pos"
                value={draft.position}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    position: e.target.value as OverlayPosition,
                  }))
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
                htmlFor="sr-pl-dir"
                className="block text-[11px] font-medium text-zinc-400"
              >
                Arah Gerakan
              </label>
              <select
                id="sr-pl-dir"
                value={draft.direction}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    direction: e.target.value as PlaylistScrollDirection,
                  }))
                }
                className="mt-1 w-full rounded-md border border-white/12 bg-[#090A0F] px-2.5 py-1.5 text-xs text-white focus:border-[#7C5CFF] focus:outline-none"
              >
                <option value="up">Bawah ke Atas (↑)</option>
                <option value="down">Atas ke Bawah (↓)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="sr-pl-speed"
                className="flex items-center justify-between text-[11px] font-medium text-zinc-400"
              >
                <span>Kecepatan Animasi</span>
                <span className="font-mono text-zinc-300 tabular-nums">
                  {draft.speed} px/s
                </span>
              </label>
              <input
                id="sr-pl-speed"
                type="range"
                min={8}
                max={120}
                value={draft.speed}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    speed: Math.max(8, Math.min(120, Number(e.target.value) || 28)),
                  }))
                }
                className="mt-2 w-full accent-[#7C5CFF] cursor-pointer"
              />
            </div>
          </div>

          {/* Typography & Colors */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 border-t border-white/[0.06] pt-4">
            <div>
              <label
                htmlFor="sr-pl-font"
                className="block text-[11px] font-medium text-zinc-400"
              >
                Jenis Font
              </label>
              <select
                id="sr-pl-font"
                value={draft.fontFamily}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, fontFamily: e.target.value }))
                }
                className="mt-1 w-full rounded-md border border-white/12 bg-[#090A0F] px-2.5 py-1.5 text-xs text-white focus:border-[#7C5CFF] focus:outline-none"
              >
                {FONT_OPTIONS.map((font) => (
                  <option key={font} value={font}>
                    {font}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="sr-pl-fontsize"
                className="flex items-center justify-between text-[11px] font-medium text-zinc-400"
              >
                <span>Ukuran Font</span>
                <span className="font-mono text-zinc-300 tabular-nums">
                  {draft.fontSize} px
                </span>
              </label>
              <input
                id="sr-pl-fontsize"
                type="range"
                min={10}
                max={42}
                value={draft.fontSize}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    fontSize: Math.max(10, Math.min(42, Number(e.target.value) || 15)),
                  }))
                }
                className="mt-2 w-full accent-[#7C5CFF] cursor-pointer"
              />
            </div>

            <div>
              <label
                htmlFor="sr-pl-textcolor"
                className="block text-[11px] font-medium text-zinc-400"
              >
                Warna Teks
              </label>
              <input
                id="sr-pl-textcolor"
                type="color"
                value={draft.textColor}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, textColor: e.target.value }))
                }
                className="mt-1 h-8 w-full cursor-pointer rounded border border-white/12 bg-[#090A0F] p-0.5"
              />
            </div>

            <div>
              <label
                htmlFor="sr-pl-titlecolor"
                className="block text-[11px] font-medium text-zinc-400"
              >
                Warna Judul & Nomor
              </label>
              <input
                id="sr-pl-titlecolor"
                type="color"
                value={draft.titleColor}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, titleColor: e.target.value }))
                }
                className="mt-1 h-8 w-full cursor-pointer rounded border border-white/12 bg-[#090A0F] p-0.5"
              />
            </div>

            <div>
              <label
                htmlFor="sr-pl-spacing"
                className="flex items-center justify-between text-[11px] font-medium text-zinc-400"
              >
                <span>Jarak Antarbaris</span>
                <span className="font-mono text-zinc-300 tabular-nums">
                  {draft.lineSpacing} px
                </span>
              </label>
              <input
                id="sr-pl-spacing"
                type="range"
                min={2}
                max={36}
                value={draft.lineSpacing}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    lineSpacing: Math.max(
                      2,
                      Math.min(36, Number(e.target.value) || 10)
                    ),
                  }))
                }
                className="mt-2 w-full accent-[#7C5CFF] cursor-pointer"
              />
            </div>

            <div>
              <label
                htmlFor="sr-pl-maxsongs"
                className="block text-[11px] font-medium text-zinc-400"
              >
                Maksimal Lagu Ditampilkan
              </label>
              <input
                id="sr-pl-maxsongs"
                type="number"
                min={1}
                max={200}
                value={draft.maxSongs}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    maxSongs: Math.max(1, Math.min(200, Number(e.target.value) || 50)),
                  }))
                }
                className="mt-1 w-full rounded-md border border-white/12 bg-[#090A0F] px-2.5 py-1.5 text-xs text-white tabular-nums focus:border-[#7C5CFF] focus:outline-none"
              />
            </div>
          </div>

          {/* Background & Dimensions */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 border-t border-white/[0.06] pt-4">
            <div>
              <label
                htmlFor="sr-pl-bgmode"
                className="block text-[11px] font-medium text-zinc-400"
              >
                Background Overlay
              </label>
              <select
                id="sr-pl-bgmode"
                value={draft.backgroundMode}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    backgroundMode: e.target.value as PlaylistBackgroundMode,
                  }))
                }
                className="mt-1 w-full rounded-md border border-white/12 bg-[#090A0F] px-2.5 py-1.5 text-xs text-white focus:border-[#7C5CFF] focus:outline-none"
              >
                <option value="transparent">Transparan (Default)</option>
                <option value="semi-transparent">Semi-Transparan</option>
                <option value="solid">Solid</option>
              </select>
            </div>

            {draft.backgroundMode !== "transparent" && (
              <div>
                <label
                  htmlFor="sr-pl-bgcolor"
                  className="block text-[11px] font-medium text-zinc-400"
                >
                  Warna Background
                </label>
                <input
                  id="sr-pl-bgcolor"
                  type="color"
                  value={draft.backgroundColor}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      backgroundColor: e.target.value,
                    }))
                  }
                  className="mt-1 h-8 w-full cursor-pointer rounded border border-white/12 bg-[#090A0F] p-0.5"
                />
              </div>
            )}

            {draft.backgroundMode === "semi-transparent" && (
              <div className="sm:col-span-2">
                <label
                  htmlFor="sr-pl-bgopacity"
                  className="flex items-center justify-between text-[11px] font-medium text-zinc-400"
                >
                  <span>Opasitas Background</span>
                  <span className="font-mono text-zinc-300 tabular-nums">
                    {draft.backgroundOpacity}%
                  </span>
                </label>
                <input
                  id="sr-pl-bgopacity"
                  type="range"
                  min={10}
                  max={95}
                  value={draft.backgroundOpacity}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      backgroundOpacity: Math.max(
                        10,
                        Math.min(95, Number(e.target.value) || 80)
                      ),
                    }))
                  }
                  className="mt-1.5 w-full accent-[#7C5CFF] cursor-pointer"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="sr-pl-width"
                className="block text-[11px] font-medium text-zinc-400"
              >
                Lebar Area Overlay (px)
              </label>
              <input
                id="sr-pl-width"
                type="number"
                min={220}
                max={1200}
                value={draft.width}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    width: Math.max(220, Math.min(1200, Number(e.target.value) || 420)),
                  }))
                }
                className="mt-1 w-full rounded-md border border-white/12 bg-[#090A0F] px-2.5 py-1.5 text-xs text-white tabular-nums focus:border-[#7C5CFF] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="sr-pl-height"
                className="block text-[11px] font-medium text-zinc-400"
              >
                Tinggi Area Overlay (px)
              </label>
              <input
                id="sr-pl-height"
                type="number"
                min={160}
                max={1000}
                value={draft.height}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    height: Math.max(160, Math.min(1000, Number(e.target.value) || 360)),
                  }))
                }
                className="mt-1 w-full rounded-md border border-white/12 bg-[#090A0F] px-2.5 py-1.5 text-xs text-white tabular-nums focus:border-[#7C5CFF] focus:outline-none"
              />
            </div>
          </div>

          {/* Feature Toggles */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 border-t border-white/[0.06] pt-4">
            {(
              [
                { key: "animationEnabled", label: "Aktifkan Animasi Berjalan" },
                { key: "animationPaused", label: "Hentikan Sementara (Pause)" },
                { key: "showNumbers", label: "Tampilkan Nomor Urut" },
                { key: "showArtist", label: "Tampilkan Nama Penyanyi" },
                { key: "showThumbnail", label: "Tampilkan Thumbnail" },
                { key: "showSongCount", label: "Tampilkan Jumlah Lagu" },
                { key: "showMusicIcon", label: "Tampilkan Ikon Musik" },
                { key: "showEmptyState", label: "Tampilkan Pesan Saat Kosong" },
              ] as const
            ).map((opt) => (
              <label
                key={opt.key}
                className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={Boolean(draft[opt.key])}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, [opt.key]: e.target.checked }))
                  }
                  className="h-4 w-4 accent-[#7C5CFF]"
                />
                <span>{opt.label}</span>
              </label>
            ))}

            {draft.showEmptyState && (
              <div className="sm:col-span-2 mt-1">
                <input
                  type="text"
                  value={draft.emptyMessage}
                  maxLength={120}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, emptyMessage: e.target.value }))
                  }
                  aria-label="Pesan saat playlist kosong"
                  className="w-full rounded-md border border-white/12 bg-[#090A0F] px-2.5 py-1.5 text-xs text-white focus:border-[#7C5CFF] focus:outline-none"
                />
              </div>
            )}
          </div>
        </div>

        {/* Live Preview Stage */}
        <div className="xl:col-span-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h5 className="text-xs font-semibold text-white">Live Preview</h5>
              <p className="font-mono text-[11px] text-zinc-400 tabular-nums">
                {draft.width}×{draft.height}px · {draft.direction === "up" ? "Bawah → Atas" : "Atas → Bawah"} · {draft.speed} px/s
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPreviewPaused((p) => !p)}
                disabled={!draft.animationEnabled}
                className="inline-flex items-center gap-1 rounded-md border border-white/12 bg-[#090A0F] px-2.5 py-1 text-[11px] font-medium text-zinc-200 hover:bg-white/[0.06] disabled:opacity-40 cursor-pointer"
              >
                {previewPaused || draft.animationPaused ? (
                  <>
                    <Play className="h-3 w-3" aria-hidden="true" />
                    <span>Lanjut</span>
                  </>
                ) : (
                  <>
                    <Pause className="h-3 w-3" aria-hidden="true" />
                    <span>Jeda</span>
                  </>
                )}
              </button>

              <div className="inline-flex rounded-md border border-white/12 bg-[#090A0F] p-0.5">
                <button
                  type="button"
                  onClick={() => setBackdrop("studio")}
                  className={`rounded px-2 py-0.5 text-[11px] font-medium cursor-pointer ${
                    backdrop === "studio"
                      ? "bg-white/10 text-white"
                      : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  Studio
                </button>
                <button
                  type="button"
                  onClick={() => setBackdrop("transparent")}
                  className={`rounded px-2 py-0.5 text-[11px] font-medium cursor-pointer ${
                    backdrop === "transparent"
                      ? "bg-white/10 text-white"
                      : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  Transparan
                </button>
              </div>
            </div>
          </div>

          <div
            className="relative h-[440px] w-full overflow-hidden rounded-xl border border-white/[0.1]"
            style={
              backdrop === "transparent"
                ? {
                    backgroundColor: "#0c0f17",
                    backgroundImage:
                      "linear-gradient(45deg, rgba(255,255,255,0.04) 25%, transparent 25%), linear-gradient(-45deg, rgba(255,255,255,0.04) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(255,255,255,0.04) 75%), linear-gradient(-45deg, transparent 75%, rgba(255,255,255,0.04) 75%)",
                    backgroundSize: "20px 20px",
                    backgroundPosition: "0 0, 0 10px, 10px -10px, -10px 0px",
                  }
                : {
                    background:
                      "radial-gradient(circle at top left, rgba(124, 92, 255, 0.16), transparent 45%), #07080D",
                  }
            }
          >
            <PlaylistRunningTextRenderer
              playlist={playlist}
              config={draft}
              pausedOverride={previewPaused}
              isPreview
            />
          </div>

          {playlist.length === 0 ? (
            <p className="text-[11px] text-zinc-400">
              Song Library masih kosong — tambahkan lagu YouTube di tab Song Library agar daftar lagu tampil otomatis tanpa data dummy.
            </p>
          ) : (
            <p className="text-[11px] text-zinc-400 tabular-nums">
              Menampilkan {Math.min(playlist.length, draft.maxSongs)} dari {playlist.length} lagu di Song Library secara real-time.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
