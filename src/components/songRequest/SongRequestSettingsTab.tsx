import { Loader2, RotateCcw, Save } from "lucide-react";
import { FormEvent, useEffect, useState } from "react";
import {
  DEFAULT_SONG_REQUEST_SETTINGS,
  type SongLibraryItem,
  type SongNowPlayingOverlayConfig,
  type SongPlaylistOverlayConfig,
  type SongQueueOverlayConfig,
  type SongRequestOverlayConfigs,
  type SongRequestSettings,
  type SongRequestStorageInfo,
} from "../../types/songRequest";
import { SongRequestOverlaySection } from "./SongRequestOverlaySection";

interface SongRequestSettingsTabProps {
  settings: SongRequestSettings;
  overlayConfigs: SongRequestOverlayConfigs;
  playlist: SongLibraryItem[];
  storageInfo: SongRequestStorageInfo;
  onSaveSettings: (patch: Partial<SongRequestSettings>) => Promise<void>;
  onUpdateOverlays: (patch: {
    nowPlaying?: Partial<SongNowPlayingOverlayConfig>;
    queue?: Partial<SongQueueOverlayConfig>;
    playlist?: Partial<SongPlaylistOverlayConfig>;
  }) => Promise<void>;
}

export function SongRequestSettingsTab({
  settings,
  overlayConfigs,
  playlist,
  storageInfo,
  onSaveSettings,
  onUpdateOverlays,
}: SongRequestSettingsTabProps) {
  const [form, setForm] = useState<SongRequestSettings>(settings);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleToggle = async (key: keyof SongRequestSettings, value: boolean) => {
    const next = { ...form, [key]: value };
    setForm(next);
    await onSaveSettings({ [key]: value });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveSettings(form);
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaults = async () => {
    setSaving(true);
    try {
      setForm(DEFAULT_SONG_REQUEST_SETTINGS);
      await onSaveSettings(DEFAULT_SONG_REQUEST_SETTINGS);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      <form
        onSubmit={handleSubmit}
        className="xl:col-span-8 space-y-6 rounded-xl border border-white/[0.08] bg-[#11141E] p-5 sm:p-6"
      >
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h3 className="font-display text-base font-semibold text-white">
              Pengaturan Song Request
            </h3>
            <p className="mt-0.5 text-xs text-zinc-400">
              Atur prefix komentar TikTok LIVE, batas antrean, cooldown penonton, dan mode moderasi.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void handleResetDefaults()}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-zinc-300 hover:bg-white/[0.08] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset Default</span>
          </button>
        </div>

        {/* Toggle Switches */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {(
            [
              {
                key: "enabled",
                title: "Aktifkan Song Request",
                desc: "Terima perintah request lagu dari komentar TikTok LIVE.",
              },
              {
                key: "playlistOnly",
                title: "Playlist Only",
                desc: "Hanya izinkan lagu yang sudah ada di Song Library host.",
              },
              {
                key: "allowDuplicateSongs",
                title: "Izinkan Lagu Duplikat",
                desc: "Penonton boleh meminta lagu yang sedang ada di antrean.",
              },
              {
                key: "moderationMode",
                title: "Mode Moderasi",
                desc: "Tahan permintaan penonton agar disetujui host lebih dulu.",
              },
              {
                key: "clearQueueOnStreamEnd",
                title: "Kosongkan Saat Live Berakhir",
                desc: "Bersihkan antrean menunggu otomatis saat stream TikTok offline.",
              },
              {
                key: "saveHistory",
                title: "Simpan Riwayat Lagu",
                desc: "Catat lagu selesai, dilewati, dan ditolak ke history.json.",
              },
            ] as const
          ).map((item) => {
            const checked = Boolean(form[item.key]);
            return (
              <label
                key={item.key}
                className="flex cursor-pointer items-start justify-between gap-3 rounded-lg border border-white/[0.08] bg-[#0B0D14] p-3.5 transition-colors hover:border-white/15"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-white">{item.title}</p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-zinc-400">
                    {item.desc}
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(e) => void handleToggle(item.key, e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-[#7C5CFF] cursor-pointer"
                />
              </label>
            );
          })}
        </div>

        {/* Numeric & Prefix Inputs */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="sr-setting-prefix"
              className="block text-xs font-medium text-zinc-300"
            >
              Prefix Perintah Komentar
            </label>
            <input
              id="sr-setting-prefix"
              type="text"
              value={form.prefix}
              maxLength={10}
              onChange={(e) => setForm({ ...form, prefix: e.target.value })}
              className="mt-1.5 w-full rounded-lg border border-white/12 bg-[#090A0F] px-3 py-2 font-mono text-xs text-white focus:border-[#7C5CFF] focus:outline-none"
            />
            <p className="mt-1 text-[11px] text-zinc-500">
              Contoh: <code className="text-zinc-300">!sr judul lagu</code> (tanpa spasi di prefix).
            </p>
          </div>

          <div>
            <label
              htmlFor="sr-setting-cooldown"
              className="block text-xs font-medium text-zinc-300"
            >
              Cooldown per Penonton (detik)
            </label>
            <input
              id="sr-setting-cooldown"
              type="number"
              min={0}
              max={3600}
              value={form.cooldownSeconds}
              onChange={(e) =>
                setForm({
                  ...form,
                  cooldownSeconds: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="mt-1.5 w-full rounded-lg border border-white/12 bg-[#090A0F] px-3 py-2 text-xs text-white tabular-nums focus:border-[#7C5CFF] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="sr-setting-max-user"
              className="block text-xs font-medium text-zinc-300"
            >
              Maksimal Request per Penonton
            </label>
            <input
              id="sr-setting-max-user"
              type="number"
              min={1}
              max={50}
              value={form.maxRequestsPerUser}
              onChange={(e) =>
                setForm({
                  ...form,
                  maxRequestsPerUser: Math.max(1, Number(e.target.value) || 1),
                })
              }
              className="mt-1.5 w-full rounded-lg border border-white/12 bg-[#090A0F] px-3 py-2 text-xs text-white tabular-nums focus:border-[#7C5CFF] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="sr-setting-max-queue"
              className="block text-xs font-medium text-zinc-300"
            >
              Maksimal Total Antrean
            </label>
            <input
              id="sr-setting-max-queue"
              type="number"
              min={1}
              max={200}
              value={form.maxQueueSize}
              onChange={(e) =>
                setForm({
                  ...form,
                  maxQueueSize: Math.max(1, Number(e.target.value) || 1),
                })
              }
              className="mt-1.5 w-full rounded-lg border border-white/12 bg-[#090A0F] px-3 py-2 text-xs text-white tabular-nums focus:border-[#7C5CFF] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-[#7C5CFF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#6D4AFF] disabled:opacity-50 cursor-pointer"
          >
            {saving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>Simpan Pengaturan</span>
          </button>
        </div>
      </form>

      {/* Local Storage Info Card */}
      <aside className="xl:col-span-4 space-y-4 rounded-xl border border-white/[0.08] bg-[#11141E] p-5 sm:p-6 self-start">
        <h3 className="font-display text-base font-semibold text-white">
          Penyimpanan Lokal JSON
        </h3>
        <p className="text-xs leading-relaxed text-zinc-400">
          Seluruh playlist, antrean, riwayat, dan pengaturan disimpan di direktori data eksternal agar tetap aman saat aplikasi OMS diperbarui.
        </p>

        <div className="space-y-2 rounded-lg border border-white/[0.08] bg-[#0B0D14] p-3.5 text-[11px] font-mono text-zinc-400 break-all">
          <p className="text-zinc-300 font-sans text-xs font-medium">
            Direktori Aktif:
          </p>
          <p>{storageInfo.songRequestDir}</p>
        </div>
      </aside>
      </div>

      <SongRequestOverlaySection
        overlayConfigs={overlayConfigs}
        playlist={playlist}
        onUpdateOverlays={onUpdateOverlays}
      />
    </div>
  );
}
