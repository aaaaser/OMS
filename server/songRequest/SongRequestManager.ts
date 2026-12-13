import crypto from "node:crypto";
import type {
  PlayerRuntimeStatus,
  RepeatMode,
  SongLibraryItem,
  SongRequestHistoryItem,
  SongRequestNotice,
  SongRequestOverlayConfigs,
  SongRequestOverlaySnapshot,
  SongRequestPlayerState,
  SongRequestQueueItem,
  SongRequestSettings,
  SongRequestStateSnapshot,
  SongRequestUnmatchedItem,
} from "../../src/types/songRequest.ts";
import { OmsSongRequestStore } from "../storage/songRequestStore.ts";
import {
  parseYouTubeUrl,
  resolveYouTubeMetadata,
  type ResolvedYouTubeMetadata,
} from "./youtubeResolver.ts";

export class SongRequestError extends Error {
  readonly statusCode: number;
  constructor(message: string, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}

function nowIso(): string {
  return new Date().toISOString();
}

function createId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`;
}

function sanitizeText(raw: unknown, maxLength: number): string {
  if (typeof raw !== "string") return "";
  return raw.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, maxLength);
}

export class SongRequestManager {
  readonly store: OmsSongRequestStore;
  private listeners = new Set<(snapshot: SongRequestStateSnapshot) => void>();

  private playlist: SongLibraryItem[] = [];
  private currentSong: SongRequestQueueItem | null = null;
  private queue: SongRequestQueueItem[] = [];
  private history: SongRequestHistoryItem[] = [];
  private unmatchedRequests: SongRequestUnmatchedItem[] = [];
  private settings: SongRequestSettings;
  private overlayConfigs: SongRequestOverlayConfigs;
  private playerState: SongRequestPlayerState;
  private previousTracks: SongRequestQueueItem[] = [];
  private recentNotice: SongRequestNotice | null = null;
  private updatedAt: string = nowIso();

  constructor(appRoot: string) {
    this.store = new OmsSongRequestStore(appRoot);
    this.playlist = this.store.getPlaylist();
    const q = this.store.getQueueState();
    this.currentSong = q.currentSong;
    this.queue = q.items;
    this.history = this.store.getHistory();
    this.settings = this.store.getSettings();
    this.overlayConfigs = this.store.getOverlayConfigs();
    this.playerState = {
      status: "idle",
      currentRequestId: this.currentSong?.requestId ?? null,
      currentVideoId: this.currentSong?.videoId ?? null,
      currentSeconds: 0,
      durationSeconds: this.currentSong?.durationSeconds ?? 0,
      volume: 80,
      muted: false,
      repeatMode: "off",
      shuffleMode: false,
      autoplayBlocked: false,
      errorMessage: null,
      updatedAt: nowIso(),
    };
  }

  subscribe(listener: (snapshot: SongRequestStateSnapshot) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emitChange(): void {
    this.updatedAt = nowIso();
    const snapshot = this.getSnapshot();
    for (const listener of this.listeners) {
      try {
        listener(snapshot);
      } catch {
        // Ignore subscriber error
      }
    }
  }

  private setNotice(
    level: SongRequestNotice["level"],
    message: string,
    extra?: { requesterUsername?: string; songTitle?: string }
  ): void {
    this.recentNotice = {
      id: createId("notice"),
      level,
      message,
      ...(extra?.requesterUsername ? { requesterUsername: extra.requesterUsername } : {}),
      ...(extra?.songTitle ? { songTitle: extra.songTitle } : {}),
      createdAt: nowIso(),
    };
  }

  getSnapshot(): SongRequestStateSnapshot {
    return {
      playlist: this.playlist.map((item) => ({ ...item })),
      currentSong: this.currentSong ? { ...this.currentSong } : null,
      queue: this.queue.map((item) => ({ ...item })),
      history: this.history.map((item) => ({ ...item })),
      unmatchedRequests: this.unmatchedRequests.map((item) => ({ ...item })),
      settings: { ...this.settings },
      overlayConfigs: {
        nowPlaying: { ...this.overlayConfigs.nowPlaying },
        queue: { ...this.overlayConfigs.queue },
        playlist: { ...this.overlayConfigs.playlist },
      },
      playerState: { ...this.playerState },
      recentNotice: this.recentNotice ? { ...this.recentNotice } : null,
      storageInfo: this.store.getStorageInfo(),
      updatedAt: this.updatedAt,
    };
  }

  getOverlaySnapshot(): SongRequestOverlaySnapshot {
    return {
      nowPlaying: this.currentSong ? { ...this.currentSong } : null,
      queue: this.queue
        .filter((q) => q.status === "Pending")
        .map((item) => ({ ...item })),
      playlist: this.playlist.map((item) => ({ ...item })),
      playerStatus: this.playerState.status,
      overlayConfigs: {
        nowPlaying: { ...this.overlayConfigs.nowPlaying },
        queue: { ...this.overlayConfigs.queue },
        playlist: { ...this.overlayConfigs.playlist },
      },
      updatedAt: this.updatedAt,
    };
  }

  async resolveYouTubeUrlPreview(
    rawUrl: string,
    fetchImpl?: typeof fetch
  ): Promise<ResolvedYouTubeMetadata & { alreadyInPlaylist: boolean }> {
    const parsed = parseYouTubeUrl(rawUrl);
    if (!parsed.valid) {
      throw new SongRequestError(parsed.error, 400);
    }

    const metadata = await resolveYouTubeMetadata(parsed.canonicalUrl, {
      fetchImpl,
    });
    const alreadyInPlaylist = this.playlist.some(
      (song) => song.videoId === metadata.videoId
    );
    return {
      ...metadata,
      alreadyInPlaylist,
    };
  }

  async addSongToPlaylist(
    input: {
      youtubeUrl: string;
      title?: string;
      channel?: string;
      durationSeconds?: number | null;
    },
    fetchImpl?: typeof fetch
  ): Promise<SongLibraryItem> {
    const parsed = parseYouTubeUrl(input.youtubeUrl);
    if (!parsed.valid) {
      throw new SongRequestError(parsed.error, 400);
    }

    if (this.playlist.some((item) => item.videoId === parsed.videoId)) {
      throw new SongRequestError("Lagu YouTube ini sudah ada di Song Library.", 409);
    }

    const resolved = await resolveYouTubeMetadata(parsed.canonicalUrl, {
      fetchImpl,
    });
    const customTitle = sanitizeText(input.title, 160);
    const customChannel = sanitizeText(input.channel, 80);
    const now = nowIso();

    const newItem: SongLibraryItem = {
      id: createId("song"),
      videoId: resolved.videoId,
      youtubeUrl: resolved.canonicalUrl,
      title: customTitle || resolved.title,
      channel: customChannel || resolved.channel,
      thumbnail: resolved.thumbnail,
      durationSeconds:
        typeof input.durationSeconds === "number" &&
        Number.isFinite(input.durationSeconds) &&
        input.durationSeconds >= 0
          ? Math.round(input.durationSeconds)
          : resolved.durationSeconds,
      metadataAvailable: resolved.metadataAvailable || Boolean(customTitle),
      customTitleEdited: Boolean(customTitle),
      order: this.playlist.length,
      addedAt: now,
      updatedAt: now,
    };

    this.playlist = this.store.savePlaylist([...this.playlist, newItem]);
    this.setNotice("success", `Lagu "${newItem.title}" ditambahkan ke Song Library.`, {
      songTitle: newItem.title,
    });
    this.emitChange();
    return newItem;
  }

  updatePlaylistSong(
    songId: string,
    patch: { title?: string; channel?: string }
  ): SongLibraryItem {
    const idx = this.playlist.findIndex((item) => item.id === songId);
    if (idx === -1) {
      throw new SongRequestError("Lagu tidak ditemukan di Song Library.", 404);
    }

    const nextTitle = sanitizeText(patch.title, 160);
    const nextChannel = sanitizeText(patch.channel, 80);
    if (patch.title !== undefined && !nextTitle) {
      throw new SongRequestError("Judul lagu tidak boleh kosong.", 400);
    }

    const updated: SongLibraryItem = {
      ...this.playlist[idx],
      ...(nextTitle ? { title: nextTitle, customTitleEdited: true, metadataAvailable: true } : {}),
      ...(nextChannel ? { channel: nextChannel } : {}),
      updatedAt: nowIso(),
    };

    const nextList = [...this.playlist];
    nextList[idx] = updated;
    this.playlist = this.store.savePlaylist(nextList);

    // Sync active queue metadata if queued
    let queueDirty = false;
    if (this.currentSong && this.currentSong.songId === songId) {
      this.currentSong = {
        ...this.currentSong,
        title: updated.title,
        channel: updated.channel,
      };
      queueDirty = true;
    }
    this.queue = this.queue.map((q) => {
      if (q.songId !== songId) return q;
      queueDirty = true;
      return { ...q, title: updated.title, channel: updated.channel };
    });
    if (queueDirty) {
      this.store.saveQueueState(this.currentSong, this.queue);
    }

    this.setNotice("info", `Judul lagu diperbarui menjadi "${updated.title}".`, {
      songTitle: updated.title,
    });
    this.emitChange();
    return updated;
  }

  reorderPlaylist(orderedIds: string[]): SongLibraryItem[] {
    if (!Array.isArray(orderedIds) || orderedIds.length !== this.playlist.length) {
      throw new SongRequestError("Urutan ID playlist tidak sesuai.", 400);
    }
    const byId = new Map(this.playlist.map((item) => [item.id, item]));
    const nextList: SongLibraryItem[] = [];
    for (const id of orderedIds) {
      const found = byId.get(id);
      if (!found || nextList.some((x) => x.id === id)) {
        throw new SongRequestError("Daftar ID reorder playlist tidak valid.", 400);
      }
      nextList.push({ ...found, order: nextList.length, updatedAt: nowIso() });
    }

    this.playlist = this.store.savePlaylist(nextList);
    this.emitChange();
    return this.getSnapshot().playlist;
  }

  deletePlaylistSong(songId: string): void {
    const target = this.playlist.find((item) => item.id === songId);
    if (!target) {
      throw new SongRequestError("Lagu tidak ditemukan di Song Library.", 404);
    }

    const nextList = this.playlist
      .filter((item) => item.id !== songId)
      .map((item, idx) => ({ ...item, order: idx }));
    this.playlist = this.store.savePlaylist(nextList);

    this.setNotice("info", `Lagu "${target.title}" dihapus dari Song Library.`, {
      songTitle: target.title,
    });
    this.emitChange();
  }

  private appendHistoryRecord(
    item: Omit<
      Pick<
        SongRequestQueueItem,
        | "requestId"
        | "title"
        | "channel"
        | "youtubeUrl"
        | "thumbnail"
        | "requesterUsername"
        | "requestedAt"
      >,
      never
    > & { songId: string | null; videoId: string | null },
    status: "Completed" | "Skipped" | "Rejected",
    reason?: string,
    queryText?: string
  ): void {
    if (!this.settings.saveHistory) return;
    const entry: SongRequestHistoryItem = {
      historyId: createId("hist"),
      requestId: item.requestId,
      songId: item.songId,
      videoId: item.videoId,
      title: item.title,
      channel: item.channel,
      youtubeUrl: item.youtubeUrl,
      thumbnail: item.thumbnail,
      requesterUsername: item.requesterUsername,
      requestedAt: item.requestedAt,
      resolvedAt: nowIso(),
      status,
      ...(reason ? { reason } : {}),
      ...(queryText ? { queryText } : {}),
    };
    this.history = this.store.appendHistory(entry);
  }

  private persistQueue(): void {
    this.store.saveQueueState(this.currentSong, this.queue);
  }

  enqueueLibrarySong(
    songId: string,
    requesterUsername = "Host",
    source: SongRequestQueueItem["source"] = "host",
    options?: { sourceEventId?: string }
  ): SongRequestQueueItem {
    const song = this.playlist.find((s) => s.id === songId);
    if (!song) {
      throw new SongRequestError("Lagu tidak ditemukan di Song Library.", 404);
    }

    const activeCount = this.queue.filter(
      (q) => q.status === "Pending" || q.status === "AwaitingApproval"
    ).length;
    if (activeCount >= this.settings.maxQueueSize) {
      throw new SongRequestError(
        `Antrean sudah penuh (maksimal ${this.settings.maxQueueSize} lagu).`,
        409
      );
    }

    if (!this.settings.allowDuplicateSongs) {
      const duplicateInQueue =
        this.currentSong?.videoId === song.videoId ||
        this.queue.some(
          (q) =>
            (q.status === "Pending" || q.status === "AwaitingApproval") &&
            q.videoId === song.videoId
        );
      if (duplicateInQueue) {
        throw new SongRequestError(
          `Lagu "${song.title}" sudah ada di antrean atau sedang diputar.`,
          409
        );
      }
    }

    const cleanRequester =
      sanitizeText(requesterUsername, 64).replace(/^@+/, "") || "Host";
    const status =
      source !== "host" && this.settings.moderationMode
        ? "AwaitingApproval"
        : "Pending";

    const newItem: SongRequestQueueItem = {
      requestId: createId("req"),
      songId: song.id,
      videoId: song.videoId,
      title: song.title,
      channel: song.channel,
      youtubeUrl: song.youtubeUrl,
      thumbnail: song.thumbnail,
      durationSeconds: song.durationSeconds,
      requesterUsername: cleanRequester,
      requestedAt: nowIso(),
      status,
      source,
      ...(options?.sourceEventId ? { sourceEventId: options.sourceEventId } : {}),
    };

    this.queue = [...this.queue, newItem];
    this.persistQueue();
    this.setNotice(
      "success",
      status === "AwaitingApproval"
        ? `@${cleanRequester} meminta "${song.title}" (menunggu persetujuan).`
        : `"${song.title}" ditambahkan ke antrean untuk @${cleanRequester}.`,
      { requesterUsername: cleanRequester, songTitle: song.title }
    );
    this.emitChange();
    return newItem;
  }

  playNext(
    targetRequestId?: string,
    options?: { shuffle?: boolean }
  ): SongRequestQueueItem | null {
    if (this.currentSong) {
      this.previousTracks = [this.currentSong, ...this.previousTracks].slice(0, 10);
      this.appendHistoryRecord(this.currentSong, "Completed");
    }

    const useShuffle = options?.shuffle ?? Boolean(this.playerState.shuffleMode);
    let nextIndex = -1;
    if (targetRequestId) {
      nextIndex = this.queue.findIndex(
        (q) => q.requestId === targetRequestId && q.status === "Pending"
      );
      if (nextIndex === -1) {
        throw new SongRequestError(
          "Item antrean tidak ditemukan atau belum disetujui.",
          404
        );
      }
    } else if (useShuffle) {
      const pendingIndices: number[] = [];
      for (let i = 0; i < this.queue.length; i++) {
        if (this.queue[i].status === "Pending") {
          pendingIndices.push(i);
        }
      }
      if (pendingIndices.length > 0) {
        const pick = Math.floor(Math.random() * pendingIndices.length);
        nextIndex = pendingIndices[pick];
      }
    } else {
      nextIndex = this.queue.findIndex((q) => q.status === "Pending");
    }

    if (nextIndex === -1) {
      this.currentSong = null;
      this.playerState = {
        ...this.playerState,
        status: "idle",
        currentRequestId: null,
        currentVideoId: null,
        currentSeconds: 0,
        durationSeconds: 0,
        autoplayBlocked: false,
        errorMessage: null,
        updatedAt: nowIso(),
      };
      this.persistQueue();
      this.setNotice("info", "Antrean lagu selesai. Tidak ada lagu berikutnya.");
      this.emitChange();
      return null;
    }

    const nextItem = { ...this.queue[nextIndex], status: "Pending" as const };
    const remaining = [...this.queue];
    remaining.splice(nextIndex, 1);

    this.currentSong = nextItem;
    this.queue = remaining;
    this.playerState = {
      ...this.playerState,
      status: "loading",
      currentRequestId: nextItem.requestId,
      currentVideoId: nextItem.videoId,
      currentSeconds: 0,
      durationSeconds: nextItem.durationSeconds ?? 0,
      autoplayBlocked: false,
      errorMessage: null,
      updatedAt: nowIso(),
    };
    this.persistQueue();
    this.setNotice("info", `Memuat lagu berikutnya: "${nextItem.title}".`, {
      requesterUsername: nextItem.requesterUsername,
      songTitle: nextItem.title,
    });
    this.emitChange();
    return nextItem;
  }

  approveRequest(requestId: string): SongRequestQueueItem {
    const idx = this.queue.findIndex((q) => q.requestId === requestId);
    if (idx === -1) {
      throw new SongRequestError("Permintaan lagu tidak ditemukan di antrean.", 404);
    }
    const updated: SongRequestQueueItem = {
      ...this.queue[idx],
      status: "Pending",
    };
    const nextQueue = [...this.queue];
    nextQueue[idx] = updated;
    this.queue = nextQueue;
    this.persistQueue();
    this.setNotice("success", `Permintaan "${updated.title}" disetujui masuk antrean.`, {
      requesterUsername: updated.requesterUsername,
      songTitle: updated.title,
    });
    this.emitChange();
    return updated;
  }

  skipRequest(requestId?: string): SongRequestQueueItem | null {
    if (!requestId || (this.currentSong && this.currentSong.requestId === requestId)) {
      if (!this.currentSong) {
        return this.playNext();
      }
      const skipped = this.currentSong;
      this.appendHistoryRecord(skipped, "Skipped", "Dilewati oleh host");
      this.currentSong = null;
      this.setNotice("info", `Lagu "${skipped.title}" dilewati.`, {
        requesterUsername: skipped.requesterUsername,
        songTitle: skipped.title,
      });
      return this.playNext();
    }

    const idx = this.queue.findIndex((q) => q.requestId === requestId);
    if (idx === -1) {
      throw new SongRequestError("Item antrean tidak ditemukan.", 404);
    }
    const [removed] = this.queue.splice(idx, 1);
    this.appendHistoryRecord(removed, "Skipped", "Dilewati oleh host");
    this.persistQueue();
    this.setNotice("info", `Antrean "${removed.title}" dilewati.`, {
      requesterUsername: removed.requesterUsername,
      songTitle: removed.title,
    });
    this.emitChange();
    return this.currentSong;
  }

  rejectRequest(requestId: string, reason = "Ditolak oleh host"): void {
    if (this.currentSong && this.currentSong.requestId === requestId) {
      const target = this.currentSong;
      this.appendHistoryRecord(target, "Rejected", sanitizeText(reason, 180));
      this.currentSong = null;
      this.persistQueue();
      this.setNotice("warning", `Lagu "${target.title}" ditolak oleh host.`, {
        requesterUsername: target.requesterUsername,
        songTitle: target.title,
      });
      this.playNext();
      return;
    }

    const idx = this.queue.findIndex((q) => q.requestId === requestId);
    if (idx === -1) {
      throw new SongRequestError("Item antrean tidak ditemukan.", 404);
    }
    const [removed] = this.queue.splice(idx, 1);
    this.appendHistoryRecord(removed, "Rejected", sanitizeText(reason, 180));
    this.persistQueue();
    this.setNotice("warning", `Permintaan "${removed.title}" ditolak.`, {
      requesterUsername: removed.requesterUsername,
      songTitle: removed.title,
    });
    this.emitChange();
  }

  removeQueueItem(requestId: string): void {
    const idx = this.queue.findIndex((q) => q.requestId === requestId);
    if (idx === -1) {
      throw new SongRequestError("Item antrean tidak ditemukan.", 404);
    }
    const [removed] = this.queue.splice(idx, 1);
    this.persistQueue();
    this.setNotice("info", `"${removed.title}" dihapus dari antrean.`, {
      songTitle: removed.title,
    });
    this.emitChange();
  }

  clearQueue(options?: { includeCurrent?: boolean; reason?: string }): void {
    this.queue = [];
    if (options?.includeCurrent) {
      this.currentSong = null;
      this.playerState = {
        ...this.playerState,
        status: "idle",
        currentRequestId: null,
        currentVideoId: null,
        currentSeconds: 0,
        durationSeconds: 0,
        autoplayBlocked: false,
        errorMessage: null,
        updatedAt: nowIso(),
      };
    }
    this.persistQueue();
    this.setNotice(
      "info",
      options?.reason || "Semua antrean Song Request berhasil dikosongkan."
    );
    this.emitChange();
  }

  reorderQueue(orderedRequestIds: string[]): SongRequestQueueItem[] {
    if (!Array.isArray(orderedRequestIds) || orderedRequestIds.length !== this.queue.length) {
      throw new SongRequestError("Urutan ID antrean tidak sesuai.", 400);
    }
    const byId = new Map(this.queue.map((q) => [q.requestId, q]));
    const nextQueue: SongRequestQueueItem[] = [];
    for (const id of orderedRequestIds) {
      const found = byId.get(id);
      if (!found || nextQueue.some((x) => x.requestId === id)) {
        throw new SongRequestError("Daftar reorder antrean tidak valid.", 400);
      }
      nextQueue.push(found);
    }
    this.queue = nextQueue;
    this.persistQueue();
    this.emitChange();
    return this.getSnapshot().queue;
  }

  clearHistory(): void {
    this.history = this.store.clearHistory();
    this.setNotice("info", "Riwayat Song Request dikosongkan.");
    this.emitChange();
  }

  updateSettings(patch: Partial<SongRequestSettings>): SongRequestSettings {
    const merged = {
      ...this.settings,
      ...patch,
    };
    this.settings = this.store.saveSettings(merged);
    this.setNotice("success", "Pengaturan Song Request tersimpan otomatis.");
    this.emitChange();
    return { ...this.settings };
  }

  private processedCommentIds = new Set<string>();
  private processedCommentQueue: string[] = [];
  private userCooldowns = new Map<string, number>();

  isSongRequestCommand(rawComment: string): boolean {
    if (typeof rawComment !== "string") return false;
    const trimmed = rawComment.trim();
    if (!trimmed) return false;
    const prefixLower = this.settings.prefix.trim().toLowerCase();
    if (!prefixLower) return false;

    const lower = trimmed.toLowerCase();
    if (lower === prefixLower) return true;
    if (!lower.startsWith(prefixLower)) return false;

    const nextChar = trimmed.charAt(prefixLower.length);
    return /\s/.test(nextChar);
  }

  private findPlaylistMatch(queryText: string): SongLibraryItem | null {
    const trimmed = queryText.trim();
    if (!trimmed || this.playlist.length === 0) return null;

    const parsedUrl = parseYouTubeUrl(trimmed);
    if (parsedUrl.valid) {
      const byVideoId = this.playlist.find(
        (song) => song.videoId === parsedUrl.videoId
      );
      if (byVideoId) return byVideoId;
    }

    const qLower = trimmed.toLowerCase();
    const exactTitle = this.playlist.find(
      (song) => song.title.trim().toLowerCase() === qLower
    );
    if (exactTitle) return exactTitle;

    const substringTitle = this.playlist.find((song) =>
      song.title.toLowerCase().includes(qLower)
    );
    if (substringTitle) return substringTitle;

    const tokens = qLower.split(/\s+/).filter((t) => t.length >= 2);
    if (tokens.length > 0) {
      let bestMatch: SongLibraryItem | null = null;
      let bestScore = 0;
      for (const song of this.playlist) {
        const haystack = `${song.title} ${song.channel}`.toLowerCase();
        const matchedCount = tokens.filter((token) =>
          haystack.includes(token)
        ).length;
        if (matchedCount === tokens.length && matchedCount > bestScore) {
          bestScore = matchedCount;
          bestMatch = song;
        }
      }
      if (bestMatch) return bestMatch;
    }

    return null;
  }

  private recordUnmatchedRequest(
    requesterUsername: string,
    queryText: string,
    reason: string
  ): void {
    const cleanQuery = sanitizeText(queryText, 160);
    if (!cleanQuery) return;
    const entry: SongRequestUnmatchedItem = {
      id: createId("unm"),
      requesterUsername,
      queryText: cleanQuery,
      requestedAt: nowIso(),
      reason,
    };
    this.unmatchedRequests = [
      entry,
      ...this.unmatchedRequests.filter(
        (u) => u.queryText.toLowerCase() !== cleanQuery.toLowerCase()
      ),
    ].slice(0, 25);
  }

  dismissUnmatchedRequest(id: string): void {
    this.unmatchedRequests = this.unmatchedRequests.filter((u) => u.id !== id);
    this.emitChange();
  }

  handleLiveCommentCommand(event: {
    id: string;
    username: string;
    comment: string;
    timestamp: string | number;
    source: SongRequestQueueItem["source"];
  }): {
    handled: boolean;
    accepted: boolean;
    reason?: string;
    item?: SongRequestQueueItem;
  } {
    const requestedAtIso =
      typeof event.timestamp === "number" && Number.isFinite(event.timestamp)
        ? new Date(event.timestamp).toISOString()
        : typeof event.timestamp === "string" && event.timestamp.trim()
          ? event.timestamp
          : nowIso();
    if (!this.isSongRequestCommand(event.comment)) {
      return { handled: false, accepted: false };
    }

    if (event.id && this.processedCommentIds.has(event.id)) {
      return {
        handled: true,
        accepted: false,
        reason: "Perintah duplikat diabaikan.",
      };
    }

    if (event.id) {
      this.processedCommentIds.add(event.id);
      this.processedCommentQueue.push(event.id);
      if (this.processedCommentQueue.length > 500) {
        const oldest = this.processedCommentQueue.shift();
        if (oldest) this.processedCommentIds.delete(oldest);
      }
    }

    const requesterUsername =
      sanitizeText(event.username, 64).replace(/^@+/, "") || "Viewer";
    const userKey = requesterUsername.toLowerCase();

    if (!this.settings.enabled) {
      const reason = "Fitur Song Request sedang nonaktif.";
      this.setNotice("warning", `@${requesterUsername}: ${reason}`, {
        requesterUsername,
      });
      this.emitChange();
      return { handled: true, accepted: false, reason };
    }

    const prefixLen = this.settings.prefix.trim().length;
    const queryText = sanitizeText(event.comment.trim().slice(prefixLen), 160);

    if (!queryText) {
      const reason = `Format kosong. Gunakan ${this.settings.prefix} <judul lagu atau URL YouTube>.`;
      this.setNotice("warning", `@${requesterUsername}: ${reason}`, {
        requesterUsername,
      });
      this.emitChange();
      return { handled: true, accepted: false, reason };
    }

    const activeQueueCount = this.queue.filter(
      (q) => q.status === "Pending" || q.status === "AwaitingApproval"
    ).length;
    if (activeQueueCount >= this.settings.maxQueueSize) {
      const reason = `Antrean sudah penuh (maksimal ${this.settings.maxQueueSize} lagu).`;
      this.appendHistoryRecord(
        {
          requestId: createId("req"),
          songId: null,
          videoId: null,
          title: queryText,
          channel: "TikTok Request",
          youtubeUrl: "",
          thumbnail: "",
          requesterUsername,
          requestedAt: requestedAtIso,
        },
        "Rejected",
        reason,
        queryText
      );
      this.setNotice("warning", `@${requesterUsername} ditolak: ${reason}`, {
        requesterUsername,
      });
      this.emitChange();
      return { handled: true, accepted: false, reason };
    }

    const userActiveRequests = this.queue.filter(
      (q) =>
        (q.status === "Pending" || q.status === "AwaitingApproval") &&
        q.requesterUsername.toLowerCase() === userKey
    ).length;
    if (userActiveRequests >= this.settings.maxRequestsPerUser) {
      const reason = `Batas maksimal ${this.settings.maxRequestsPerUser} lagu per penonton tercapai.`;
      this.setNotice("warning", `@${requesterUsername} ditolak: ${reason}`, {
        requesterUsername,
      });
      this.emitChange();
      return { handled: true, accepted: false, reason };
    }

    const lastAcceptedMs = this.userCooldowns.get(userKey) ?? 0;
    const nowMs = Date.now();
    if (
      this.settings.cooldownSeconds > 0 &&
      nowMs - lastAcceptedMs < this.settings.cooldownSeconds * 1000
    ) {
      const remainSec = Math.ceil(
        (this.settings.cooldownSeconds * 1000 - (nowMs - lastAcceptedMs)) / 1000
      );
      const reason = `Cooldown aktif. Tunggu ${remainSec} detik lagi.`;
      this.setNotice("warning", `@${requesterUsername}: ${reason}`, {
        requesterUsername,
      });
      this.emitChange();
      return { handled: true, accepted: false, reason };
    }

    const matchedSong = this.findPlaylistMatch(queryText);
    if (!matchedSong) {
      const reason = this.settings.playlistOnly
        ? `Lagu "${queryText}" belum tersedia di playlist host.`
        : `Lagu "${queryText}" belum ditambahkan ke playlist host.`;
      this.recordUnmatchedRequest(requesterUsername, queryText, reason);
      this.appendHistoryRecord(
        {
          requestId: createId("req"),
          songId: null,
          videoId: null,
          title: queryText,
          channel: "Belum Tersedia di Playlist",
          youtubeUrl: "",
          thumbnail: "",
          requesterUsername,
          requestedAt: requestedAtIso,
        },
        "Rejected",
        reason,
        queryText
      );
      this.setNotice("warning", `@${requesterUsername}: ${reason}`, {
        requesterUsername,
        songTitle: queryText,
      });
      this.emitChange();
      return { handled: true, accepted: false, reason };
    }

    try {
      const item = this.enqueueLibrarySong(
        matchedSong.id,
        requesterUsername,
        event.source ?? "tiktok",
        { sourceEventId: event.id }
      );
      this.userCooldowns.set(userKey, nowMs);
      return { handled: true, accepted: true, item };
    } catch (err) {
      const reason =
        err instanceof Error
          ? err.message
          : "Permintaan lagu tidak dapat ditambahkan.";
      this.appendHistoryRecord(
        {
          requestId: createId("req"),
          songId: matchedSong.id,
          videoId: matchedSong.videoId,
          title: matchedSong.title,
          channel: matchedSong.channel,
          youtubeUrl: matchedSong.youtubeUrl,
          thumbnail: matchedSong.thumbnail,
          requesterUsername,
          requestedAt: requestedAtIso,
        },
        "Rejected",
        reason,
        queryText
      );
      this.setNotice("warning", `@${requesterUsername}: ${reason}`, {
        requesterUsername,
        songTitle: matchedSong.title,
      });
      this.emitChange();
      return { handled: true, accepted: false, reason };
    }
  }

  handleStreamEnded(): void {
    if (!this.settings.clearQueueOnStreamEnd) return;
    if (this.queue.length === 0) return;
    this.clearQueue({
      includeCurrent: false,
      reason: "Live TikTok berakhir — antrean menunggu dikosongkan otomatis.",
    });
  }

  reportPlayerState(input: {
    requestId?: string | null;
    status: PlayerRuntimeStatus;
    currentSeconds?: number;
    durationSeconds?: number;
    volume?: number;
    muted?: boolean;
    repeatMode?: RepeatMode;
    shuffleMode?: boolean;
    errorMessage?: string | null;
  }): SongRequestPlayerState {
    const validStatuses = new Set<PlayerRuntimeStatus>([
      "idle",
      "loading",
      "playing",
      "paused",
      "ended",
      "autoplay-blocked",
      "error",
    ]);
    const nextStatus = validStatuses.has(input.status) ? input.status : "idle";

    if (
      input.requestId &&
      this.currentSong &&
      input.requestId !== this.currentSong.requestId
    ) {
      return { ...this.playerState };
    }

    let queueChanged = false;
    if (this.currentSong) {
      if (nextStatus === "playing" && this.currentSong.status !== "Playing") {
        this.currentSong = { ...this.currentSong, status: "Playing" };
        queueChanged = true;
      } else if (
        (nextStatus === "autoplay-blocked" || nextStatus === "error") &&
        this.currentSong.status === "Playing"
      ) {
        this.currentSong = { ...this.currentSong, status: "Pending" };
        queueChanged = true;
      }
    }

    const nextVolume =
      typeof input.volume === "number" && Number.isFinite(input.volume)
        ? Math.max(0, Math.min(100, Math.round(input.volume)))
        : this.playerState.volume;

    const nextMuted =
      typeof input.muted === "boolean"
        ? input.muted
        : Boolean(this.playerState.muted);

    const nextRepeatMode: RepeatMode =
      input.repeatMode === "one" || input.repeatMode === "all" || input.repeatMode === "off"
        ? input.repeatMode
        : (this.playerState.repeatMode ?? "off");

    const nextShuffleMode =
      typeof input.shuffleMode === "boolean"
        ? input.shuffleMode
        : Boolean(this.playerState.shuffleMode);

    const nextDuration =
      typeof input.durationSeconds === "number" &&
      Number.isFinite(input.durationSeconds) &&
      input.durationSeconds > 0
        ? Math.round(input.durationSeconds)
        : this.playerState.durationSeconds;

    const nextSeconds =
      typeof input.currentSeconds === "number" &&
      Number.isFinite(input.currentSeconds) &&
      input.currentSeconds >= 0
        ? Math.round(input.currentSeconds)
        : this.playerState.currentSeconds;

    if (
      queueChanged &&
      this.currentSong &&
      nextDuration > 0 &&
      this.currentSong.durationSeconds !== nextDuration
    ) {
      this.currentSong = { ...this.currentSong, durationSeconds: nextDuration };
    }

    this.playerState = {
      status: nextStatus,
      currentRequestId: this.currentSong?.requestId ?? null,
      currentVideoId: this.currentSong?.videoId ?? null,
      currentSeconds: nextSeconds,
      durationSeconds: nextDuration,
      volume: nextVolume,
      muted: nextMuted,
      repeatMode: nextRepeatMode,
      shuffleMode: nextShuffleMode,
      autoplayBlocked: nextStatus === "autoplay-blocked",
      errorMessage:
        typeof input.errorMessage === "string" && input.errorMessage.trim()
          ? input.errorMessage.trim().slice(0, 200)
          : nextStatus === "error"
            ? "Video YouTube tidak dapat diputar."
            : null,
      updatedAt: nowIso(),
    };

    if (queueChanged) {
      this.persistQueue();
    }
    this.emitChange();
    return { ...this.playerState };
  }

  handleTrackEnded(
    requestId?: string,
    options?: { repeatMode?: RepeatMode; shuffleMode?: boolean }
  ): SongRequestQueueItem | null {
    if (
      requestId &&
      this.currentSong &&
      requestId !== this.currentSong.requestId
    ) {
      return this.currentSong;
    }

    const repeatMode: RepeatMode =
      options?.repeatMode ?? this.playerState.repeatMode ?? "off";
    const shuffleMode: boolean =
      options?.shuffleMode ?? Boolean(this.playerState.shuffleMode);

    this.playerState = {
      ...this.playerState,
      repeatMode,
      shuffleMode,
    };

    if (repeatMode === "one" && this.currentSong) {
      this.currentSong = { ...this.currentSong, status: "Pending" };
      this.playerState = {
        ...this.playerState,
        status: "loading",
        currentSeconds: 0,
        autoplayBlocked: false,
        errorMessage: null,
        updatedAt: nowIso(),
      };
      this.persistQueue();
      this.setNotice("info", `Mengulang lagu: "${this.currentSong.title}".`, {
        requesterUsername: this.currentSong.requesterUsername,
        songTitle: this.currentSong.title,
      });
      this.emitChange();
      return this.currentSong;
    }

    if (repeatMode === "all" && this.currentSong) {
      const loopedSong: SongRequestQueueItem = {
        ...this.currentSong,
        status: "Pending",
      };
      this.previousTracks = [this.currentSong, ...this.previousTracks].slice(0, 10);
      this.appendHistoryRecord(this.currentSong, "Completed");
      this.currentSong = null;
      this.queue = [...this.queue, loopedSong];
      return this.playNext(undefined, { shuffle: shuffleMode });
    }

    return this.playNext(undefined, { shuffle: shuffleMode });
  }

  playPrevious(): SongRequestQueueItem | null {
    const prev = this.previousTracks.shift();
    if (!prev) {
      throw new SongRequestError("Belum ada lagu sebelumnya di sesi ini.", 404);
    }

    if (this.currentSong) {
      const returnedCurrent: SongRequestQueueItem = {
        ...this.currentSong,
        status: "Pending",
      };
      this.queue = [returnedCurrent, ...this.queue];
    }

    this.currentSong = { ...prev, status: "Pending" };
    this.playerState = {
      ...this.playerState,
      status: "loading",
      currentRequestId: prev.requestId,
      currentVideoId: prev.videoId,
      currentSeconds: 0,
      durationSeconds: prev.durationSeconds ?? 0,
      autoplayBlocked: false,
      errorMessage: null,
      updatedAt: nowIso(),
    };
    this.persistQueue();
    this.setNotice("info", `Kembali ke lagu sebelumnya: "${prev.title}".`, {
      requesterUsername: prev.requesterUsername,
      songTitle: prev.title,
    });
    this.emitChange();
    return this.currentSong;
  }

  updateOverlayConfigs(
    patch: Parameters<OmsSongRequestStore["saveOverlayConfigs"]>[0]
  ): SongRequestOverlayConfigs {
    this.overlayConfigs = this.store.saveOverlayConfigs(patch);
    this.setNotice("success", "Pengaturan tampilan overlay Song Request tersimpan.");
    this.emitChange();
    return {
      nowPlaying: { ...this.overlayConfigs.nowPlaying },
      queue: { ...this.overlayConfigs.queue },
      playlist: { ...this.overlayConfigs.playlist },
    };
  }
}
