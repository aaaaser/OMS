import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Check,
  Disc3,
  ExternalLink,
  ListMusic,
  Loader2,
  Music2,
  Pencil,
  Plus,
  Radio,
  Search,
  Settings2,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { RequestQueueTab } from "../components/songRequest/RequestQueueTab";
import { SongRequestOverlaySection } from "../components/songRequest/SongRequestOverlaySection";
import { SongRequestSettingsTab } from "../components/songRequest/SongRequestSettingsTab";
import { YouTubePlayerPanel } from "../components/songRequest/YouTubePlayerPanel";
import { useStreamWorkspace } from "../context/StreamWorkspaceContext";
import { subscribeDashboardFeed } from "../services/overlayRealtime";
import {
  songRequestService,
  type ResolvedPreviewResponse,
} from "../services/songRequestService";
import type {
  SongLibraryItem,
  SongRequestStateSnapshot,
} from "../types/songRequest";

type SongRequestTab = "library" | "queue" | "player" | "overlays" | "settings";

export function SongRequestPage() {
  const { showToast } = useStreamWorkspace();
  const [activeTab, setActiveTab] = useState<SongRequestTab>("library");
  const [snapshot, setSnapshot] = useState<SongRequestStateSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Add YouTube URL state
  const [urlInput, setUrlInput] = useState("");
  const [resolving, setResolving] = useState(false);
  const [adding, setAdding] = useState(false);
  const [urlError, setUrlError] = useState<string | null>(null);
  const [preview, setPreview] = useState<ResolvedPreviewResponse | null>(null);
  const [customTitleInput, setCustomTitleInput] = useState("");
  const [customChannelInput, setCustomChannelInput] = useState("");

  // Library search, inline edit, delete confirmation
  const [searchQuery, setSearchQuery] = useState("");
  const [editingSongId, setEditingSongId] = useState<string | null>(null);
  const [editTitleValue, setEditTitleValue] = useState("");
  const [editChannelValue, setEditChannelValue] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<SongLibraryItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchSnapshot = useCallback(async () => {
    try {
      setLoadError(null);
      const data = await songRequestService.getState();
      setSnapshot(data);
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : "Gagal memuat data Song Request."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchSnapshot();
  }, [fetchSnapshot]);

  useEffect(() => {
    const unsub = subscribeDashboardFeed({
      onSongRequestState: (liveSnapshot) => {
        setSnapshot(liveSnapshot);
        setLoading(false);
        if (liveSnapshot.recentNotice?.message) {
          showToast(liveSnapshot.recentNotice.message);
        }
      },
    });
    return unsub;
  }, [showToast]);

  const filteredPlaylist = useMemo(() => {
    const items = snapshot?.playlist ?? [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.channel.toLowerCase().includes(q) ||
        item.videoId.toLowerCase().includes(q)
    );
  }, [snapshot?.playlist, searchQuery]);

  const handleResolveUrl = async () => {
    if (!urlInput.trim()) {
      setUrlError("Masukkan URL YouTube terlebih dahulu.");
      return;
    }
    setResolving(true);
    setUrlError(null);
    try {
      const { preview: resolved } = await songRequestService.resolveYouTubeUrl(
        urlInput.trim()
      );
      setPreview(resolved);
      setCustomTitleInput(resolved.title);
      setCustomChannelInput(resolved.channel);
      if (resolved.alreadyInPlaylist) {
        setUrlError("Lagu ini sudah ada di Song Library.");
      }
    } catch (err) {
      setPreview(null);
      setUrlError(
        err instanceof Error ? err.message : "URL YouTube tidak valid."
      );
    } finally {
      setResolving(false);
    }
  };

  const handleAddSong = async (e: FormEvent) => {
    e.preventDefault();
    if (!urlInput.trim()) {
      setUrlError("Masukkan URL YouTube terlebih dahulu.");
      return;
    }

    setAdding(true);
    setUrlError(null);
    try {
      const { song, snapshot: nextSnapshot } =
        await songRequestService.addPlaylistSong({
          youtubeUrl: urlInput.trim(),
          title: customTitleInput.trim() || undefined,
          channel: customChannelInput.trim() || undefined,
        });
      setSnapshot(nextSnapshot);
      setUrlInput("");
      setPreview(null);
      setCustomTitleInput("");
      setCustomChannelInput("");
      showToast(`"${song.title}" ditambahkan ke Song Library`);
    } catch (err) {
      setUrlError(
        err instanceof Error
          ? err.message
          : "Gagal menambahkan lagu ke Song Library."
      );
    } finally {
      setAdding(false);
    }
  };

  const startEditing = (song: SongLibraryItem) => {
    setEditingSongId(song.id);
    setEditTitleValue(song.title);
    setEditChannelValue(song.channel);
  };

  const cancelEditing = () => {
    setEditingSongId(null);
    setEditTitleValue("");
    setEditChannelValue("");
  };

  const handleSaveEdit = async (songId: string) => {
    if (!editTitleValue.trim()) {
      showToast("Judul lagu tidak boleh kosong");
      return;
    }
    setSavingEdit(true);
    try {
      const { snapshot: nextSnapshot } =
        await songRequestService.updatePlaylistSong(songId, {
          title: editTitleValue.trim(),
          channel: editChannelValue.trim() || undefined,
        });
      setSnapshot(nextSnapshot);
      cancelEditing();
      showToast("Judul lagu diperbarui & tersimpan");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal memperbarui judul lagu"
      );
    } finally {
      setSavingEdit(false);
    }
  };

  const handleMoveSong = async (index: number, direction: -1 | 1) => {
    if (!snapshot || searchQuery.trim()) return;
    const list = snapshot.playlist;
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= list.length) return;

    const reordered = [...list];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);

    try {
      const { snapshot: nextSnapshot } =
        await songRequestService.reorderPlaylist(reordered.map((s) => s.id));
      setSnapshot(nextSnapshot);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal mengubah urutan lagu"
      );
    }
  };

  const confirmDeleteSong = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const { snapshot: nextSnapshot } =
        await songRequestService.deletePlaylistSong(deleteTarget.id);
      setSnapshot(nextSnapshot);
      showToast(`"${deleteTarget.title}" dihapus dari Song Library`);
      setDeleteTarget(null);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal menghapus lagu"
      );
    } finally {
      setDeleting(false);
    }
  };

  const handleEnqueueSong = async (song: SongLibraryItem) => {
    try {
      const { snapshot: nextSnapshot } = await songRequestService.enqueueSong(
        song.id,
        "Host"
      );
      setSnapshot(nextSnapshot);
      showToast(`"${song.title}" masuk ke antrean`);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal menambahkan ke antrean"
      );
    }
  };

  const handlePlayNext = async (requestId?: string) => {
    try {
      const { snapshot: nextSnapshot } = await songRequestService.playNext(requestId);
      setSnapshot(nextSnapshot);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Gagal memutar lagu berikutnya");
    }
  };

  const handleApproveRequest = async (requestId: string) => {
    try {
      const { snapshot: nextSnapshot } = await songRequestService.approveRequest(requestId);
      setSnapshot(nextSnapshot);
      showToast("Permintaan lagu disetujui");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Gagal menyetujui permintaan");
    }
  };

  const handleSkipRequest = async (requestId: string) => {
    try {
      const { snapshot: nextSnapshot } = await songRequestService.skipRequest(requestId);
      setSnapshot(nextSnapshot);
      showToast("Lagu dilewati");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Gagal melewati lagu");
    }
  };

  const handleRejectRequest = async (requestId: string) => {
    try {
      const { snapshot: nextSnapshot } = await songRequestService.rejectRequest(requestId);
      setSnapshot(nextSnapshot);
      showToast("Permintaan lagu ditolak");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Gagal menolak permintaan");
    }
  };

  const handleRemoveQueueItem = async (requestId: string) => {
    try {
      const { snapshot: nextSnapshot } = await songRequestService.removeQueueItem(requestId);
      setSnapshot(nextSnapshot);
      showToast("Item dihapus dari antrean");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Gagal menghapus item antrean");
    }
  };

  const handleClearQueue = async (includeCurrent: boolean) => {
    try {
      const { snapshot: nextSnapshot } = await songRequestService.clearQueue(includeCurrent);
      setSnapshot(nextSnapshot);
      showToast("Antrean lagu dikosongkan");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Gagal mengosongkan antrean");
    }
  };

  const handleReorderQueue = async (orderedIds: string[]) => {
    try {
      const { snapshot: nextSnapshot } = await songRequestService.reorderQueue(orderedIds);
      setSnapshot(nextSnapshot);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Gagal mengubah urutan antrean");
    }
  };

  const handleClearHistory = async () => {
    try {
      const { snapshot: nextSnapshot } = await songRequestService.clearHistory();
      setSnapshot(nextSnapshot);
      showToast("Riwayat permintaan lagu dihapus");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Gagal menghapus riwayat");
    }
  };

  const handleSaveSettings = async (patch: Partial<SongRequestStateSnapshot["settings"]>) => {
    try {
      const { snapshot: nextSnapshot } = await songRequestService.updateSettings(patch);
      setSnapshot(nextSnapshot);
      showToast("Pengaturan Song Request tersimpan");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Gagal menyimpan pengaturan");
    }
  };

  const handleDismissUnmatched = async (id: string) => {
    try {
      const { snapshot: nextSnapshot } = await songRequestService.dismissUnmatched(id);
      setSnapshot(nextSnapshot);
    } catch {
      // Ignore dismiss failure
    }
  };

  const handleReportPlayerState = useCallback(
    async (
      input: Parameters<typeof songRequestService.reportPlayerState>[0]
    ) => {
      try {
        const { snapshot: nextSnapshot } =
          await songRequestService.reportPlayerState(input);
        setSnapshot(nextSnapshot);
      } catch {
        // Non-fatal player heartbeat failure
      }
    },
    []
  );

  const handleTrackEnded = useCallback(async (requestId?: string) => {
    try {
      const { snapshot: nextSnapshot } =
        await songRequestService.notifyTrackEnded(requestId);
      setSnapshot(nextSnapshot);
    } catch {
      // Ignore transient advance error
    }
  }, []);

  const handlePlayerPrevious = useCallback(async () => {
    try {
      const { snapshot: nextSnapshot } = await songRequestService.playPrevious();
      setSnapshot(nextSnapshot);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Belum ada lagu sebelumnya"
      );
    }
  }, [showToast]);

  const handleUpdateOverlays = async (
    patch: Parameters<typeof songRequestService.updateOverlayConfigs>[0]
  ) => {
    try {
      const { snapshot: nextSnapshot } =
        await songRequestService.updateOverlayConfigs(patch);
      setSnapshot(nextSnapshot);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal menyimpan tampilan overlay"
      );
    }
  };

  const playlistCount = snapshot?.playlist.length ?? 0;
  const pendingQueueCount =
    snapshot?.queue.filter(
      (q) => q.status === "Pending" || q.status === "AwaitingApproval"
    ).length ?? 0;

  return (
    <div className="space-y-6">
      {/* Page Header & Tab Bar */}
      <section className="rounded-xl border border-white/[0.08] bg-[#11141E] p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#7C5CFF]/35 bg-[#7C5CFF]/15 text-[#9B82FF]">
                <Music2 className="h-4.5 w-4.5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-display text-lg font-semibold text-white">
                  Song Request System
                </h2>
                <p className="text-xs text-zinc-400">
                  Kelola playlist YouTube lokal, antrean request penonton TikTok LIVE, dan pemutar terintegrasi.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-400 tabular-nums">
            <span>
              Playlist:{" "}
              <strong className="font-medium text-white">{playlistCount} lagu</strong>
            </span>
            <span className="text-zinc-600">·</span>
            <span>
              Antrean:{" "}
              <strong className="font-medium text-white">{pendingQueueCount} lagu</strong>
            </span>
            <span className="text-zinc-600">·</span>
            <span>
              Prefix:{" "}
              <code className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-zinc-200">
                {snapshot?.settings.prefix ?? "!sr"}
              </code>
            </span>
          </div>
        </div>

        {/* 4 Studio Tabs */}
        <div
          role="tablist"
          aria-label="Navigasi Song Request"
          className="mt-5 inline-flex flex-wrap items-center gap-1 rounded-lg border border-white/[0.08] bg-[#0B0D14] p-1"
        >
          {(
            [
              { id: "library", label: "Song Library", icon: Music2 },
              { id: "queue", label: "Request Queue", icon: ListMusic },
              { id: "player", label: "Player", icon: Disc3 },
              { id: "overlays", label: "Overlays", icon: Radio },
              { id: "settings", label: "Settings", icon: Settings2 },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? "bg-[#7C5CFF] text-white shadow-sm"
                    : "text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-100"
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {snapshot && snapshot.unmatchedRequests.length > 0 && (
        <section className="rounded-xl border border-amber-500/25 bg-amber-500/[0.06] px-5 py-4">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-semibold text-amber-200">
                Permintaan Penonton Belum Ada di Playlist ({snapshot.unmatchedRequests.length})
              </p>
              <p className="mt-0.5 text-[11px] text-zinc-400">
                Tambahkan URL YouTube lagu ini ke Song Library agar penonton dapat memintanya.
              </p>
            </div>
          </div>
          <ul className="mt-3 space-y-2">
            {snapshot.unmatchedRequests.slice(0, 4).map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/[0.08] bg-[#0B0D14] px-3 py-2 text-xs"
              >
                <div className="min-w-0 flex-1">
                  <span className="font-medium text-white">"{item.queryText}"</span>
                  <span className="ml-2 text-zinc-400">
                    oleh @{item.requesterUsername}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab("library");
                      setCustomTitleInput(item.queryText);
                      showToast(`Siapkan URL YouTube untuk "${item.queryText}" di tab Song Library`);
                    }}
                    className="rounded-md border border-[#7C5CFF]/35 bg-[#7C5CFF]/15 px-2.5 py-1 text-[11px] font-medium text-[#C4B5FD] hover:bg-[#7C5CFF]/25 cursor-pointer"
                  >
                    Tambah ke Playlist
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDismissUnmatched(item.id)}
                    aria-label="Tutup saran lagu"
                    className="rounded-md p-1 text-zinc-500 hover:bg-white/[0.06] hover:text-zinc-200 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {loading ? (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-white/[0.08] bg-[#11141E] py-16 text-sm text-zinc-400">
          <Loader2 className="h-4 w-4 animate-spin text-[#9B82FF]" aria-hidden="true" />
          <span>Memuat data Song Request lokal...</span>
        </div>
      ) : loadError ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-red-500/30 bg-red-500/10 px-6 py-10 text-center">
          <AlertTriangle className="h-6 w-6 text-red-300" aria-hidden="true" />
          <p className="text-sm font-medium text-red-200">{loadError}</p>
          <button
            type="button"
            onClick={() => void fetchSnapshot()}
            className="rounded-lg border border-white/15 bg-white/10 px-4 py-2 text-xs font-medium text-white hover:bg-white/15 cursor-pointer"
          >
            Coba Lagi
          </button>
        </div>
      ) : activeTab === "library" ? (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Left Column: Add YouTube Song Form */}
          <section className="xl:col-span-5 rounded-xl border border-white/[0.08] bg-[#11141E] p-5 sm:p-6 self-start">
            <h3 className="font-display text-base font-semibold text-white">
              Tambah Lagu dari YouTube
            </h3>
            <p className="mt-1 text-xs text-zinc-400">
              Tempel URL video YouTube (`watch?v=`, `youtu.be/`, atau `shorts/`). Penonton hanya dapat meminta lagu yang tersedia di daftar ini.
            </p>

            <form onSubmit={handleAddSong} className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="sr-youtube-url"
                  className="block text-xs font-medium text-zinc-300"
                >
                  URL YouTube
                </label>
                <div className="mt-1.5 flex gap-2">
                  <input
                    id="sr-youtube-url"
                    type="url"
                    value={urlInput}
                    onChange={(e) => {
                      setUrlInput(e.target.value);
                      if (urlError) setUrlError(null);
                    }}
                    placeholder="https://www.youtube.com/watch?v=..."
                    className="min-w-0 flex-1 rounded-lg border border-white/12 bg-[#090A0F] px-3 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-[#7C5CFF] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => void handleResolveUrl()}
                    disabled={resolving || adding}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.04] px-3 py-2 text-xs font-medium text-zinc-200 transition-colors hover:bg-white/[0.08] disabled:opacity-50 cursor-pointer"
                  >
                    {resolving ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>Pratinjau</span>
                  </button>
                </div>
              </div>

              {urlError && (
                <p
                  role="alert"
                  className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-200"
                >
                  {urlError}
                </p>
              )}

              {preview && (
                <div className="space-y-3 rounded-lg border border-white/[0.08] bg-[#0B0D14] p-3.5">
                  <div className="flex items-start gap-3">
                    <img
                      src={preview.thumbnail}
                      alt={preview.title}
                      className="h-14 w-24 shrink-0 rounded-md border border-white/10 object-cover bg-black"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium text-white">
                        {preview.title}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-zinc-400">
                        {preview.channel} · ID {preview.videoId}
                      </p>
                      {preview.offlineFallbackReason && (
                        <p className="mt-1 text-[11px] text-amber-300">
                          {preview.offlineFallbackReason}
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="sr-custom-title"
                      className="block text-[11px] font-medium text-zinc-400"
                    >
                      Judul Lagu (dapat diedit manual)
                    </label>
                    <input
                      id="sr-custom-title"
                      type="text"
                      value={customTitleInput}
                      onChange={(e) => setCustomTitleInput(e.target.value)}
                      maxLength={160}
                      className="mt-1 w-full rounded-md border border-white/12 bg-[#090A0F] px-2.5 py-1.5 text-xs text-white focus:border-[#7C5CFF] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="sr-custom-channel"
                      className="block text-[11px] font-medium text-zinc-400"
                    >
                      Channel / Artis
                    </label>
                    <input
                      id="sr-custom-channel"
                      type="text"
                      value={customChannelInput}
                      onChange={(e) => setCustomChannelInput(e.target.value)}
                      maxLength={80}
                      className="mt-1 w-full rounded-md border border-white/12 bg-[#090A0F] px-2.5 py-1.5 text-xs text-white focus:border-[#7C5CFF] focus:outline-none"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={adding || resolving}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#7C5CFF] px-4 py-2.5 text-xs font-semibold text-white shadow-[0_0_18px_rgba(124,92,255,0.28)] transition-colors hover:bg-[#6D4AFF] disabled:opacity-50 cursor-pointer"
              >
                {adding ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Plus className="h-4 w-4" aria-hidden="true" />
                )}
                <span>Tambah ke Song Library</span>
              </button>
            </form>
          </section>

          {/* Right Column: Song Library List */}
          <section className="xl:col-span-7 rounded-xl border border-white/[0.08] bg-[#11141E] p-5 sm:p-6">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h3 className="font-display text-base font-semibold text-white">
                  Daftar Lagu Host ({playlistCount})
                </h3>
                <p className="mt-0.5 text-xs text-zinc-400">
                  Tersimpan otomatis ke JSON lokal di luar folder instalasi OMS.
                </p>
              </div>

              <div className="relative w-full sm:w-64">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari judul atau channel..."
                  aria-label="Cari lagu di Song Library"
                  className="w-full rounded-lg border border-white/12 bg-[#090A0F] py-2 pr-3 pl-8 text-xs text-white placeholder:text-zinc-500 focus:border-[#7C5CFF] focus:outline-none"
                />
              </div>
            </div>

            {filteredPlaylist.length === 0 ? (
              <div className="mt-5 rounded-xl border border-dashed border-white/10 bg-[#0B0D14] px-6 py-12 text-center">
                <Music2 className="mx-auto h-7 w-7 text-zinc-600" aria-hidden="true" />
                <p className="mt-3 text-sm font-medium text-zinc-200">
                  {playlistCount === 0
                    ? "Song Library masih kosong"
                    : "Tidak ada lagu yang cocok dengan pencarian"}
                </p>
                <p className="mt-1 text-xs text-zinc-500">
                  {playlistCount === 0
                    ? "Tambahkan URL YouTube pertama Anda di panel sebelah kiri agar penonton dapat meminta lagu."
                    : "Coba kata kunci judul atau nama channel yang berbeda."}
                </p>
              </div>
            ) : (
              <ul className="mt-4 divide-y divide-white/[0.06] rounded-xl border border-white/[0.08] bg-[#0B0D14]">
                {filteredPlaylist.map((song, idx) => {
                  const isEditing = editingSongId === song.id;
                  const canReorder = !searchQuery.trim();
                  return (
                    <li
                      key={song.id}
                      className="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex min-w-0 flex-1 items-start gap-3">
                        <span className="mt-1 w-5 shrink-0 text-right font-mono text-xs text-zinc-500 tabular-nums">
                          {song.order + 1}
                        </span>
                        <img
                          src={song.thumbnail}
                          alt={song.title}
                          className="h-12 w-20 shrink-0 rounded-md border border-white/10 object-cover bg-black"
                        />

                        {isEditing ? (
                          <div className="min-w-0 flex-1 space-y-2">
                            <input
                              type="text"
                              value={editTitleValue}
                              onChange={(e) => setEditTitleValue(e.target.value)}
                              maxLength={160}
                              aria-label="Edit judul lagu"
                              className="w-full rounded-md border border-[#7C5CFF]/60 bg-[#090A0F] px-2.5 py-1 text-xs text-white focus:outline-none"
                            />
                            <input
                              type="text"
                              value={editChannelValue}
                              onChange={(e) => setEditChannelValue(e.target.value)}
                              maxLength={80}
                              aria-label="Edit nama channel"
                              placeholder="Channel / Artis"
                              className="w-full rounded-md border border-white/12 bg-[#090A0F] px-2.5 py-1 text-xs text-zinc-300 focus:outline-none"
                            />
                          </div>
                        ) : (
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-white">
                              {song.title}
                            </p>
                            <p className="mt-0.5 truncate text-xs text-zinc-400">
                              {song.channel} ·{" "}
                              <span className="font-mono text-[11px] text-zinc-500">
                                {song.videoId}
                              </span>
                              {!song.metadataAvailable && " · Judul manual"}
                            </p>
                          </div>
                        )}
                      </div>

                      <div className="flex shrink-0 items-center justify-end gap-1.5">
                        {isEditing ? (
                          <>
                            <button
                              type="button"
                              onClick={() => void handleSaveEdit(song.id)}
                              disabled={savingEdit}
                              aria-label="Simpan perubahan judul"
                              className="inline-flex h-8 items-center gap-1 rounded-md bg-emerald-600/90 px-2.5 text-xs font-medium text-white hover:bg-emerald-500 cursor-pointer"
                            >
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Simpan</span>
                            </button>
                            <button
                              type="button"
                              onClick={cancelEditing}
                              aria-label="Batal edit"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/10 text-zinc-400 hover:bg-white/[0.06] hover:text-white cursor-pointer"
                            >
                              <X className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => void handleEnqueueSong(song)}
                              title="Masukkan ke antrean"
                              className="inline-flex h-8 items-center gap-1 rounded-md border border-[#7C5CFF]/35 bg-[#7C5CFF]/15 px-2.5 text-xs font-medium text-[#C4B5FD] hover:bg-[#7C5CFF]/25 cursor-pointer"
                            >
                              <Plus className="h-3 w-3" aria-hidden="true" />
                              <span>Antre</span>
                            </button>
                            {canReorder && (
                              <>
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={() => void handleMoveSong(idx, -1)}
                                  title="Geser ke atas"
                                  aria-label={`Geser ${song.title} ke atas`}
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/10 text-zinc-400 hover:bg-white/[0.06] hover:text-white disabled:opacity-30 cursor-pointer"
                                >
                                  <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === filteredPlaylist.length - 1}
                                  onClick={() => void handleMoveSong(idx, 1)}
                                  title="Geser ke bawah"
                                  aria-label={`Geser ${song.title} ke bawah`}
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/10 text-zinc-400 hover:bg-white/[0.06] hover:text-white disabled:opacity-30 cursor-pointer"
                                >
                                  <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                              </>
                            )}
                            <a
                              href={song.youtubeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="Buka video di YouTube"
                              aria-label={`Buka ${song.title} di YouTube`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/10 text-zinc-400 hover:bg-white/[0.06] hover:text-white"
                            >
                              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                            </a>
                            <button
                              type="button"
                              onClick={() => startEditing(song)}
                              title="Edit judul lagu"
                              aria-label={`Edit judul ${song.title}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/10 text-zinc-400 hover:bg-white/[0.06] hover:text-white cursor-pointer"
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(song)}
                              title="Hapus lagu"
                              aria-label={`Hapus ${song.title}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/10 text-zinc-400 hover:border-red-500/40 hover:bg-red-500/15 hover:text-red-300 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      ) : activeTab === "queue" && snapshot ? (
        <RequestQueueTab
          currentSong={snapshot.currentSong}
          queue={snapshot.queue}
          history={snapshot.history}
          playerState={snapshot.playerState}
          onPlayNext={handlePlayNext}
          onApprove={handleApproveRequest}
          onSkip={handleSkipRequest}
          onReject={handleRejectRequest}
          onRemove={handleRemoveQueueItem}
          onClearQueue={handleClearQueue}
          onReorderQueue={handleReorderQueue}
          onClearHistory={handleClearHistory}
        />
      ) : activeTab === "overlays" && snapshot ? (
        <SongRequestOverlaySection
          overlayConfigs={snapshot.overlayConfigs}
          playlist={snapshot.playlist}
          onUpdateOverlays={handleUpdateOverlays}
        />
      ) : activeTab === "settings" && snapshot ? (
        <SongRequestSettingsTab
          settings={snapshot.settings}
          overlayConfigs={snapshot.overlayConfigs}
          playlist={snapshot.playlist}
          storageInfo={snapshot.storageInfo}
          onSaveSettings={handleSaveSettings}
          onUpdateOverlays={handleUpdateOverlays}
        />
      ) : null}

      {/* Keep YouTube IFrame Player mounted across all 4 tabs so music stays uninterrupted */}
      {!loading && !loadError && snapshot && (
        <YouTubePlayerPanel
          mode={activeTab === "player" ? "full" : "mini"}
          currentSong={snapshot.currentSong}
          pendingCount={
            snapshot.queue.filter((q) => q.status === "Pending").length
          }
          onReportState={handleReportPlayerState}
          onTrackEnded={handleTrackEnded}
          onNext={() =>
            snapshot.currentSong
              ? handleSkipRequest(snapshot.currentSong.requestId)
              : handlePlayNext()
          }
          onPrevious={handlePlayerPrevious}
          onStartQueue={() => handlePlayNext()}
          onOpenPlayerTab={() => setActiveTab("player")}
        />
      )}

      {/* Confirmation Modal for Song Deletion */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="sr-delete-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-xl border border-white/12 bg-[#11141E] p-5 shadow-2xl">
            <h4
              id="sr-delete-modal-title"
              className="font-display text-base font-semibold text-white"
            >
              Hapus Lagu dari Song Library?
            </h4>
            <p className="mt-2 text-xs leading-relaxed text-zinc-400">
              Lagu{" "}
              <span className="font-medium text-white">"{deleteTarget.title}"</span>{" "}
              akan dihapus dari playlist host dan tidak bisa diminta penonton lagi sampai ditambahkan ulang.
            </p>
            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="rounded-lg border border-white/12 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-zinc-300 hover:bg-white/[0.08] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => void confirmDeleteSong()}
                disabled={deleting}
                className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-500 disabled:opacity-50 cursor-pointer"
              >
                {deleting && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                <span>Ya, Hapus Lagu</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
