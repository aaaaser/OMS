import {
  ArrowDown,
  ArrowUp,
  Ban,
  Check,
  History,
  ListMusic,
  Play,
  SkipForward,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import type {
  SongRequestHistoryItem,
  SongRequestPlayerState,
  SongRequestQueueItem,
} from "../../types/songRequest";

interface RequestQueueTabProps {
  currentSong: SongRequestQueueItem | null;
  queue: SongRequestQueueItem[];
  history: SongRequestHistoryItem[];
  playerState: SongRequestPlayerState;
  onPlayNext: (requestId?: string) => Promise<void>;
  onApprove: (requestId: string) => Promise<void>;
  onSkip: (requestId: string) => Promise<void>;
  onReject: (requestId: string) => Promise<void>;
  onRemove: (requestId: string) => Promise<void>;
  onClearQueue: (includeCurrent: boolean) => Promise<void>;
  onReorderQueue: (orderedIds: string[]) => Promise<void>;
  onClearHistory: () => Promise<void>;
}

function formatClockTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export function RequestQueueTab({
  currentSong,
  queue,
  history,
  playerState,
  onPlayNext,
  onApprove,
  onSkip,
  onReject,
  onRemove,
  onClearQueue,
  onReorderQueue,
  onClearHistory,
}: RequestQueueTabProps) {
  const [confirmClearQueue, setConfirmClearQueue] = useState(false);
  const [confirmClearHistory, setConfirmClearHistory] = useState(false);

  const awaitingItems = queue.filter((q) => q.status === "AwaitingApproval");
  const pendingItems = queue.filter((q) => q.status === "Pending");

  const handleMovePending = async (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= pendingItems.length) return;
    const nextPending = [...pendingItems];
    const [moved] = nextPending.splice(index, 1);
    nextPending.splice(targetIdx, 0, moved);
    const orderedIds = [...nextPending, ...awaitingItems].map(
      (q) => q.requestId
    );
    await onReorderQueue(orderedIds);
  };

  return (
    <div className="space-y-6">
      {/* Now Selected / Current Track */}
      <section className="rounded-xl border border-white/[0.08] bg-[#11141E] p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h3 className="font-display text-base font-semibold text-white">
              Lagu Aktif Saat Ini
            </h3>
            <p className="mt-0.5 text-xs text-zinc-400">
              Status hanya menjadi{" "}
              <span className="text-emerald-300 font-medium">Playing</span> saat pemutar YouTube benar-benar berjalan.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={pendingItems.length === 0}
              onClick={() => void onPlayNext()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#7C5CFF] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#6D4AFF] disabled:opacity-40 cursor-pointer"
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Play Next</span>
            </button>
            {currentSong && (
              <button
                type="button"
                onClick={() => void onSkip(currentSong.requestId)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-zinc-200 hover:bg-white/[0.08] cursor-pointer"
              >
                <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Skip Song</span>
              </button>
            )}
          </div>
        </div>

        {currentSong ? (
          <div className="mt-4 flex flex-col gap-4 rounded-xl border border-[#7C5CFF]/30 bg-[#0B0D14] p-4 sm:flex-row sm:items-center">
            <img
              src={currentSong.thumbnail}
              alt={currentSong.title}
              className="h-16 w-28 shrink-0 rounded-lg border border-white/10 object-cover bg-black"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">
                {currentSong.title}
              </p>
              <p className="mt-1 truncate text-xs text-zinc-400">
                {currentSong.channel} · Diminta oleh{" "}
                <span className="font-medium text-[#C4B5FD]">
                  @{currentSong.requesterUsername}
                </span>{" "}
                · {formatClockTime(currentSong.requestedAt)}
              </p>
              <p className="mt-1.5 text-xs text-zinc-300">
                Status Pemutar:{" "}
                <span
                  className={
                    currentSong.status === "Playing"
                      ? "font-semibold text-emerald-400"
                      : playerState.status === "autoplay-blocked"
                        ? "font-semibold text-amber-300"
                        : "font-medium text-zinc-200"
                  }
                >
                  {currentSong.status === "Playing"
                    ? "Playing"
                    : playerState.status === "autoplay-blocked"
                      ? "Menunggu Klik Play Manual"
                      : playerState.status === "loading"
                        ? "Memuat di Player"
                        : currentSong.status}
                </span>
              </p>
            </div>
          </div>
        ) : (
          <div className="mt-4 rounded-xl border border-dashed border-white/10 bg-[#0B0D14] px-5 py-7 text-center">
            <p className="text-sm font-medium text-zinc-300">
              Belum ada lagu yang aktif diputar
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              Klik Play Next jika sudah ada lagu di antrean menunggu.
            </p>
          </div>
        )}
      </section>

      {/* Moderation Approval Queue (if moderationMode enabled or items waiting) */}
      {awaitingItems.length > 0 && (
        <section className="rounded-xl border border-amber-500/25 bg-[#11141E] p-5 sm:p-6">
          <h3 className="font-display text-base font-semibold text-amber-200">
            Menunggu Persetujuan Host ({awaitingItems.length})
          </h3>
          <p className="mt-0.5 text-xs text-zinc-400">
            Mode moderasi aktif. Setujui permintaan agar masuk ke antrean pemutaran.
          </p>

          <ul className="mt-4 divide-y divide-white/[0.06] rounded-xl border border-white/[0.08] bg-[#0B0D14]">
            {awaitingItems.map((item) => (
              <li
                key={item.requestId}
                className="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <img
                    src={item.thumbnail}
                    alt={item.title}
                    className="h-11 w-18 shrink-0 rounded border border-white/10 object-cover bg-black"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-white">
                      {item.title}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-zinc-400">
                      @{item.requesterUsername} · {formatClockTime(item.requestedAt)}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void onApprove(item.requestId)}
                    className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-500 cursor-pointer"
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Setujui</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void onReject(item.requestId)}
                    className="inline-flex items-center gap-1 rounded-md border border-red-500/35 bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-300 hover:bg-red-500/20 cursor-pointer"
                  >
                    <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Tolak</span>
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Pending Queue */}
      <section className="rounded-xl border border-white/[0.08] bg-[#11141E] p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h3 className="font-display text-base font-semibold text-white">
              Antrean Menunggu ({pendingItems.length})
            </h3>
            <p className="mt-0.5 text-xs text-zinc-400">
              Urutan lagu yang akan diputar berikutnya di player dan tampil di Request Queue Overlay.
            </p>
          </div>

          {queue.length > 0 && (
            <button
              type="button"
              onClick={() => setConfirmClearQueue(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-300 hover:bg-red-500/20 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear Queue</span>
            </button>
          )}
        </div>

        {pendingItems.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-white/10 bg-[#0B0D14] px-6 py-12 text-center">
            <ListMusic className="mx-auto h-7 w-7 text-zinc-600" aria-hidden="true" />
            <p className="mt-3 text-sm font-medium text-zinc-200">
              Antrean menunggu masih kosong
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              Penonton dapat meminta lagu di TikTok LIVE atau host dapat menambahkan dari tab Song Library.
            </p>
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-white/[0.06] rounded-xl border border-white/[0.08] bg-[#0B0D14]">
            {pendingItems.map((item, idx) => (
              <li
                key={item.requestId}
                className="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <span className="w-6 shrink-0 font-mono text-xs font-semibold text-[#9B82FF] tabular-nums">
                    #{idx + 1}
                  </span>
                  <img
                    src={item.thumbnail}
                    alt={item.title}
                    className="h-11 w-18 shrink-0 rounded border border-white/10 object-cover bg-black"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-white">
                      {item.title}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-zinc-400">
                      @{item.requesterUsername} · {formatClockTime(item.requestedAt)} ·{" "}
                      <span className="text-zinc-500">{item.status}</span>
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => void handleMovePending(idx, -1)}
                    title="Naikkan urutan"
                    aria-label={`Naikkan ${item.title}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/10 text-zinc-400 hover:bg-white/[0.06] hover:text-white disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === pendingItems.length - 1}
                    onClick={() => void handleMovePending(idx, 1)}
                    title="Turunkan urutan"
                    aria-label={`Turunkan ${item.title}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/10 text-zinc-400 hover:bg-white/[0.06] hover:text-white disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void onPlayNext(item.requestId)}
                    title="Putar lagu ini sekarang"
                    className="inline-flex h-8 items-center gap-1 rounded-md border border-[#7C5CFF]/35 bg-[#7C5CFF]/15 px-2.5 text-xs font-medium text-[#C4B5FD] hover:bg-[#7C5CFF]/25 cursor-pointer"
                  >
                    <Play className="h-3 w-3" aria-hidden="true" />
                    <span>Putar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void onSkip(item.requestId)}
                    title="Lewati permintaan"
                    aria-label={`Lewati ${item.title}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/10 text-zinc-400 hover:bg-white/[0.06] hover:text-white cursor-pointer"
                  >
                    <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void onReject(item.requestId)}
                    title="Tolak permintaan"
                    aria-label={`Tolak ${item.title}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/10 text-zinc-400 hover:border-amber-500/40 hover:bg-amber-500/15 hover:text-amber-300 cursor-pointer"
                  >
                    <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void onRemove(item.requestId)}
                    title="Hapus dari antrean"
                    aria-label={`Hapus ${item.title}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/10 text-zinc-400 hover:border-red-500/40 hover:bg-red-500/15 hover:text-red-300 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Request History */}
      <section className="rounded-xl border border-white/[0.08] bg-[#11141E] p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-zinc-400" aria-hidden="true" />
            <h3 className="font-display text-base font-semibold text-white">
              Riwayat Permintaan ({history.length})
            </h3>
          </div>
          {history.length > 0 && (
            <button
              type="button"
              onClick={() => setConfirmClearHistory(true)}
              className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-zinc-300 hover:bg-white/[0.07] cursor-pointer"
            >
              Bersihkan Riwayat
            </button>
          )}
        </div>

        {history.length === 0 ? (
          <p className="mt-3 text-xs text-zinc-500">
            Belum ada riwayat lagu yang selesai, dilewati, atau ditolak.
          </p>
        ) : (
          <ul className="mt-4 max-h-72 divide-y divide-white/[0.06] overflow-y-auto rounded-xl border border-white/[0.08] bg-[#0B0D14]">
            {history.slice(0, 40).map((item) => (
              <li
                key={item.historyId}
                className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-zinc-200">{item.title}</p>
                  <p className="mt-0.5 truncate text-[11px] text-zinc-500">
                    @{item.requesterUsername} · {formatClockTime(item.resolvedAt)}
                    {item.reason ? ` · ${item.reason}` : ""}
                  </p>
                </div>
                <span
                  className={`shrink-0 font-medium ${
                    item.status === "Completed"
                      ? "text-emerald-400"
                      : item.status === "Skipped"
                        ? "text-amber-300"
                        : "text-red-300"
                  }`}
                >
                  {item.status}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Clear Queue Confirmation */}
      {confirmClearQueue && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="sr-clear-queue-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-xl border border-white/12 bg-[#11141E] p-5 shadow-2xl">
            <h4
              id="sr-clear-queue-title"
              className="font-display text-base font-semibold text-white"
            >
              Kosongkan Semua Antrean?
            </h4>
            <p className="mt-2 text-xs leading-relaxed text-zinc-400">
              Seluruh permintaan lagu yang sedang menunggu di antrean akan dihapus. Tindakan ini tidak dapat dibatalkan.
            </p>
            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmClearQueue(false)}
                className="rounded-lg border border-white/12 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-zinc-300 hover:bg-white/[0.08] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmClearQueue(false);
                  void onClearQueue(false);
                }}
                className="rounded-lg bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-500 cursor-pointer"
              >
                Kosongkan Antrean
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Clear History Confirmation */}
      {confirmClearHistory && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="sr-clear-history-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-xl border border-white/12 bg-[#11141E] p-5 shadow-2xl">
            <h4
              id="sr-clear-history-title"
              className="font-display text-base font-semibold text-white"
            >
              Hapus Semua Riwayat?
            </h4>
            <p className="mt-2 text-xs leading-relaxed text-zinc-400">
              Catatan riwayat permintaan lagu pada file history.json akan dihapus permanen.
            </p>
            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmClearHistory(false)}
                className="rounded-lg border border-white/12 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-zinc-300 hover:bg-white/[0.08] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmClearHistory(false);
                  void onClearHistory();
                }}
                className="rounded-lg bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-500 cursor-pointer"
              >
                Ya, Hapus Riwayat
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
