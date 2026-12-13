import type {
  PlayerRuntimeStatus,
  RepeatMode,
  SongLibraryItem,
  SongNowPlayingOverlayConfig,
  SongPlaylistOverlayConfig,
  SongQueueOverlayConfig,
  SongRequestOverlayConfigs,
  SongRequestOverlaySnapshot,
  SongRequestPlayerState,
  SongRequestQueueItem,
  SongRequestSettings,
  SongRequestStateSnapshot,
} from "../types/songRequest";

export interface ResolvedPreviewResponse {
  videoId: string;
  canonicalUrl: string;
  title: string;
  channel: string;
  thumbnail: string;
  durationSeconds: number | null;
  metadataAvailable: boolean;
  offlineFallbackReason?: string;
  alreadyInPlaylist: boolean;
}

async function requestJson<T>(
  input: string,
  init?: RequestInit
): Promise<T> {
  const res = await fetch(input, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  const payload = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    const message =
      typeof payload.error === "string" && payload.error
        ? payload.error
        : `Permintaan gagal (HTTP ${res.status}).`;
    throw new Error(message);
  }
  return payload as T;
}

export const songRequestService = {
  getState(): Promise<SongRequestStateSnapshot> {
    return requestJson<SongRequestStateSnapshot>("/api/song-request");
  },

  resolveYouTubeUrl(youtubeUrl: string): Promise<{ preview: ResolvedPreviewResponse }> {
    return requestJson<{ preview: ResolvedPreviewResponse }>(
      "/api/song-request/playlist/resolve",
      {
        method: "POST",
        body: JSON.stringify({ youtubeUrl }),
      }
    );
  },

  addPlaylistSong(input: {
    youtubeUrl: string;
    title?: string;
    channel?: string;
  }): Promise<{ song: SongLibraryItem; snapshot: SongRequestStateSnapshot }> {
    return requestJson<{ song: SongLibraryItem; snapshot: SongRequestStateSnapshot }>(
      "/api/song-request/playlist",
      {
        method: "POST",
        body: JSON.stringify(input),
      }
    );
  },

  updatePlaylistSong(
    songId: string,
    patch: { title?: string; channel?: string }
  ): Promise<{ song: SongLibraryItem; snapshot: SongRequestStateSnapshot }> {
    return requestJson<{ song: SongLibraryItem; snapshot: SongRequestStateSnapshot }>(
      `/api/song-request/playlist/${encodeURIComponent(songId)}`,
      {
        method: "PATCH",
        body: JSON.stringify(patch),
      }
    );
  },

  reorderPlaylist(
    orderedIds: string[]
  ): Promise<{ snapshot: SongRequestStateSnapshot }> {
    return requestJson<{ snapshot: SongRequestStateSnapshot }>(
      "/api/song-request/playlist/reorder",
      {
        method: "PUT",
        body: JSON.stringify({ orderedIds }),
      }
    );
  },

  deletePlaylistSong(
    songId: string
  ): Promise<{ deleted: boolean; snapshot: SongRequestStateSnapshot }> {
    return requestJson<{ deleted: boolean; snapshot: SongRequestStateSnapshot }>(
      `/api/song-request/playlist/${encodeURIComponent(songId)}`,
      {
        method: "DELETE",
      }
    );
  },

  enqueueSong(
    songId: string,
    requesterUsername = "Host"
  ): Promise<{ item: SongRequestQueueItem; snapshot: SongRequestStateSnapshot }> {
    return requestJson<{ item: SongRequestQueueItem; snapshot: SongRequestStateSnapshot }>(
      "/api/song-request/queue",
      {
        method: "POST",
        body: JSON.stringify({ songId, requesterUsername }),
      }
    );
  },

  playNext(
    requestId?: string,
    options?: { shuffleMode?: boolean }
  ): Promise<{ currentSong: SongRequestQueueItem | null; snapshot: SongRequestStateSnapshot }> {
    return requestJson<{
      currentSong: SongRequestQueueItem | null;
      snapshot: SongRequestStateSnapshot;
    }>("/api/song-request/queue/play-next", {
      method: "POST",
      body: JSON.stringify({
        ...(requestId ? { requestId } : {}),
        ...(typeof options?.shuffleMode === "boolean"
          ? { shuffleMode: options.shuffleMode }
          : {}),
      }),
    });
  },

  approveRequest(
    requestId: string
  ): Promise<{ item: SongRequestQueueItem; snapshot: SongRequestStateSnapshot }> {
    return requestJson<{ item: SongRequestQueueItem; snapshot: SongRequestStateSnapshot }>(
      `/api/song-request/queue/${encodeURIComponent(requestId)}/approve`,
      { method: "POST" }
    );
  },

  skipRequest(requestId: string): Promise<{ snapshot: SongRequestStateSnapshot }> {
    return requestJson<{ snapshot: SongRequestStateSnapshot }>(
      `/api/song-request/queue/${encodeURIComponent(requestId)}/skip`,
      { method: "POST" }
    );
  },

  rejectRequest(
    requestId: string,
    reason?: string
  ): Promise<{ snapshot: SongRequestStateSnapshot }> {
    return requestJson<{ snapshot: SongRequestStateSnapshot }>(
      `/api/song-request/queue/${encodeURIComponent(requestId)}/reject`,
      {
        method: "POST",
        body: JSON.stringify(reason ? { reason } : {}),
      }
    );
  },

  removeQueueItem(
    requestId: string
  ): Promise<{ deleted: boolean; snapshot: SongRequestStateSnapshot }> {
    return requestJson<{ deleted: boolean; snapshot: SongRequestStateSnapshot }>(
      `/api/song-request/queue/${encodeURIComponent(requestId)}`,
      { method: "DELETE" }
    );
  },

  clearQueue(
    includeCurrent = false
  ): Promise<{ snapshot: SongRequestStateSnapshot }> {
    return requestJson<{ snapshot: SongRequestStateSnapshot }>(
      "/api/song-request/queue/clear",
      {
        method: "POST",
        body: JSON.stringify({ includeCurrent }),
      }
    );
  },

  reorderQueue(
    orderedIds: string[]
  ): Promise<{ snapshot: SongRequestStateSnapshot }> {
    return requestJson<{ snapshot: SongRequestStateSnapshot }>(
      "/api/song-request/queue/reorder",
      {
        method: "PUT",
        body: JSON.stringify({ orderedIds }),
      }
    );
  },

  clearHistory(): Promise<{ cleared: boolean; snapshot: SongRequestStateSnapshot }> {
    return requestJson<{ cleared: boolean; snapshot: SongRequestStateSnapshot }>(
      "/api/song-request/history",
      { method: "DELETE" }
    );
  },

  updateSettings(
    patch: Partial<SongRequestSettings>
  ): Promise<{ settings: SongRequestSettings; snapshot: SongRequestStateSnapshot }> {
    return requestJson<{
      settings: SongRequestSettings;
      snapshot: SongRequestStateSnapshot;
    }>("/api/song-request/settings", {
      method: "PUT",
      body: JSON.stringify(patch),
    });
  },

  dismissUnmatched(id: string): Promise<{ snapshot: SongRequestStateSnapshot }> {
    return requestJson<{ snapshot: SongRequestStateSnapshot }>(
      `/api/song-request/unmatched/${encodeURIComponent(id)}`,
      { method: "DELETE" }
    );
  },

  testCommentCommand(
    username: string,
    comment: string
  ): Promise<{ snapshot: SongRequestStateSnapshot }> {
    return requestJson<{ snapshot: SongRequestStateSnapshot }>(
      "/api/song-request/test-command",
      {
        method: "POST",
        body: JSON.stringify({ username, comment }),
      }
    );
  },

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
  }): Promise<{
    playerState: SongRequestPlayerState;
    snapshot: SongRequestStateSnapshot;
  }> {
    return requestJson<{
      playerState: SongRequestPlayerState;
      snapshot: SongRequestStateSnapshot;
    }>("/api/song-request/player/state", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  notifyTrackEnded(
    requestId?: string,
    options?: { repeatMode?: RepeatMode; shuffleMode?: boolean }
  ): Promise<{
    currentSong: SongRequestQueueItem | null;
    snapshot: SongRequestStateSnapshot;
  }> {
    return requestJson<{
      currentSong: SongRequestQueueItem | null;
      snapshot: SongRequestStateSnapshot;
    }>("/api/song-request/player/ended", {
      method: "POST",
      body: JSON.stringify({
        ...(requestId ? { requestId } : {}),
        ...(options?.repeatMode ? { repeatMode: options.repeatMode } : {}),
        ...(typeof options?.shuffleMode === "boolean"
          ? { shuffleMode: options.shuffleMode }
          : {}),
      }),
    });
  },

  playPrevious(): Promise<{
    currentSong: SongRequestQueueItem | null;
    snapshot: SongRequestStateSnapshot;
  }> {
    return requestJson<{
      currentSong: SongRequestQueueItem | null;
      snapshot: SongRequestStateSnapshot;
    }>("/api/song-request/player/previous", {
      method: "POST",
    });
  },

  getOverlayState(): Promise<SongRequestOverlaySnapshot> {
    return requestJson<SongRequestOverlaySnapshot>(
      "/api/song-request/overlay-state"
    );
  },

  updateOverlayConfigs(patch: {
    nowPlaying?: Partial<SongNowPlayingOverlayConfig>;
    queue?: Partial<SongQueueOverlayConfig>;
    playlist?: Partial<SongPlaylistOverlayConfig>;
  }): Promise<{
    overlayConfigs: SongRequestOverlayConfigs;
    snapshot: SongRequestStateSnapshot;
  }> {
    return requestJson<{
      overlayConfigs: SongRequestOverlayConfigs;
      snapshot: SongRequestStateSnapshot;
    }>("/api/song-request/overlays", {
      method: "PUT",
      body: JSON.stringify(patch),
    });
  },
};
