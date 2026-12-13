import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import {
  DEFAULT_SONG_NOW_PLAYING_OVERLAY_CONFIG,
  DEFAULT_SONG_PLAYLIST_OVERLAY_CONFIG,
  DEFAULT_SONG_QUEUE_OVERLAY_CONFIG,
  DEFAULT_SONG_REQUEST_SETTINGS,
  SONG_REQUEST_SCHEMA_VERSION,
  type PlaylistBackgroundMode,
  type PlaylistScrollDirection,
  type SongHistoryFile,
  type SongLibraryItem,
  type SongNowPlayingOverlayConfig,
  type SongPlaylistFile,
  type SongPlaylistOverlayConfig,
  type SongQueueFile,
  type SongQueueOverlayConfig,
  type SongRequestHistoryItem,
  type SongRequestOverlayConfigs,
  type SongRequestQueueItem,
  type SongRequestSettings,
  type SongRequestStatus,
  type SongSettingsFile,
} from "../../src/types/songRequest.ts";
import type { OverlayPosition } from "../../src/types/stream.ts";
import { resolveOmsUserDataPaths } from "./userDataDir.ts";

const VALID_QUEUE_STATUSES = new Set<SongRequestStatus>([
  "Pending",
  "AwaitingApproval",
  "Playing",
  "Completed",
  "Skipped",
  "Rejected",
]);

const VALID_POSITIONS = new Set<OverlayPosition>([
  "Top Left",
  "Top Center",
  "Top Right",
  "Center Left",
  "Center",
  "Center Right",
  "Bottom Left",
  "Bottom Center",
  "Bottom Right",
]);

const YOUTUBE_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;

function nowIso(): string {
  return new Date().toISOString();
}

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, Math.round(value)));
}

function sanitizeColor(value: unknown, fallback: string): string {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed) || /^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    return trimmed;
  }
  return fallback;
}

function sanitizePosition(value: unknown, fallback: OverlayPosition): OverlayPosition {
  if (typeof value === "string" && VALID_POSITIONS.has(value as OverlayPosition)) {
    return value as OverlayPosition;
  }
  return fallback;
}

function sanitizeNonEmptyText(
  value: unknown,
  fallback: string,
  maxLength: number
): string {
  if (typeof value !== "string") return fallback;
  const cleaned = value.replace(/[\u0000-\u001f\u007f]/g, "").trim();
  if (!cleaned) return fallback;
  return cleaned.slice(0, maxLength);
}

function sanitizePrefix(value: unknown): string {
  if (typeof value !== "string") return DEFAULT_SONG_REQUEST_SETTINGS.prefix;
  const cleaned = value.trim().replace(/\s+/g, "");
  if (!cleaned || cleaned.length > 10) {
    return DEFAULT_SONG_REQUEST_SETTINGS.prefix;
  }
  if (!/^[!/#?a-zA-Z0-9_-]+$/.test(cleaned)) {
    return DEFAULT_SONG_REQUEST_SETTINGS.prefix;
  }
  return cleaned;
}

export function sanitizeSongRequestSettings(
  raw: unknown
): SongRequestSettings {
  const input = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  return {
    enabled:
      typeof input.enabled === "boolean"
        ? input.enabled
        : DEFAULT_SONG_REQUEST_SETTINGS.enabled,
    prefix: sanitizePrefix(input.prefix),
    maxRequestsPerUser: clampInt(
      input.maxRequestsPerUser,
      1,
      50,
      DEFAULT_SONG_REQUEST_SETTINGS.maxRequestsPerUser
    ),
    maxQueueSize: clampInt(
      input.maxQueueSize,
      1,
      200,
      DEFAULT_SONG_REQUEST_SETTINGS.maxQueueSize
    ),
    cooldownSeconds: clampInt(
      input.cooldownSeconds,
      0,
      3600,
      DEFAULT_SONG_REQUEST_SETTINGS.cooldownSeconds
    ),
    allowDuplicateSongs:
      typeof input.allowDuplicateSongs === "boolean"
        ? input.allowDuplicateSongs
        : DEFAULT_SONG_REQUEST_SETTINGS.allowDuplicateSongs,
    playlistOnly:
      typeof input.playlistOnly === "boolean"
        ? input.playlistOnly
        : DEFAULT_SONG_REQUEST_SETTINGS.playlistOnly,
    moderationMode:
      typeof input.moderationMode === "boolean"
        ? input.moderationMode
        : DEFAULT_SONG_REQUEST_SETTINGS.moderationMode,
    clearQueueOnStreamEnd:
      typeof input.clearQueueOnStreamEnd === "boolean"
        ? input.clearQueueOnStreamEnd
        : DEFAULT_SONG_REQUEST_SETTINGS.clearQueueOnStreamEnd,
    saveHistory:
      typeof input.saveHistory === "boolean"
        ? input.saveHistory
        : DEFAULT_SONG_REQUEST_SETTINGS.saveHistory,
  };
}

export function sanitizeNowPlayingOverlayConfig(
  raw: unknown
): SongNowPlayingOverlayConfig {
  const input = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const d = DEFAULT_SONG_NOW_PLAYING_OVERLAY_CONFIG;
  return {
    id: "song-now-playing",
    enabled: typeof input.enabled === "boolean" ? input.enabled : d.enabled,
    showEmptyState:
      typeof input.showEmptyState === "boolean"
        ? input.showEmptyState
        : d.showEmptyState,
    emptyMessage: sanitizeNonEmptyText(input.emptyMessage, d.emptyMessage, 120),
    position: sanitizePosition(input.position, d.position),
    accentColor: sanitizeColor(input.accentColor, d.accentColor),
    backgroundColor: sanitizeColor(input.backgroundColor, d.backgroundColor),
    textColor: sanitizeColor(input.textColor, d.textColor),
    backgroundOpacity: clampInt(input.backgroundOpacity, 0, 100, d.backgroundOpacity),
    fontFamily: sanitizeNonEmptyText(input.fontFamily, d.fontFamily, 60),
    showThumbnail:
      typeof input.showThumbnail === "boolean"
        ? input.showThumbnail
        : d.showThumbnail,
    showChannel:
      typeof input.showChannel === "boolean" ? input.showChannel : d.showChannel,
    showRequester:
      typeof input.showRequester === "boolean"
        ? input.showRequester
        : d.showRequester,
  };
}

export function sanitizeQueueOverlayConfig(
  raw: unknown
): SongQueueOverlayConfig {
  const input = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const d = DEFAULT_SONG_QUEUE_OVERLAY_CONFIG;
  return {
    id: "song-queue",
    enabled: typeof input.enabled === "boolean" ? input.enabled : d.enabled,
    showEmptyState:
      typeof input.showEmptyState === "boolean"
        ? input.showEmptyState
        : d.showEmptyState,
    emptyMessage: sanitizeNonEmptyText(input.emptyMessage, d.emptyMessage, 120),
    maxVisibleItems: clampInt(input.maxVisibleItems, 1, 10, d.maxVisibleItems),
    position: sanitizePosition(input.position, d.position),
    accentColor: sanitizeColor(input.accentColor, d.accentColor),
    backgroundColor: sanitizeColor(input.backgroundColor, d.backgroundColor),
    textColor: sanitizeColor(input.textColor, d.textColor),
    backgroundOpacity: clampInt(input.backgroundOpacity, 0, 100, d.backgroundOpacity),
    fontFamily: sanitizeNonEmptyText(input.fontFamily, d.fontFamily, 60),
    showRequester:
      typeof input.showRequester === "boolean"
        ? input.showRequester
        : d.showRequester,
    showPositionNumbers:
      typeof input.showPositionNumbers === "boolean"
        ? input.showPositionNumbers
        : d.showPositionNumbers,
  };
}

function createPlaylistOverlayId(): string {
  return crypto.randomUUID().replace(/-/g, "").slice(0, 8);
}

export function sanitizePlaylistOverlayConfig(
  raw: unknown,
  fallbackId?: string
): SongPlaylistOverlayConfig {
  const input = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const d = DEFAULT_SONG_PLAYLIST_OVERLAY_CONFIG;
  const rawId = typeof input.id === "string" ? input.id.trim() : "";
  const validId =
    /^[a-zA-Z0-9_-]{4,40}$/.test(rawId) && rawId !== d.id
      ? rawId
      : fallbackId && /^[a-zA-Z0-9_-]{4,40}$/.test(fallbackId)
        ? fallbackId
        : rawId === d.id
          ? createPlaylistOverlayId()
          : createPlaylistOverlayId();

  const direction: PlaylistScrollDirection =
    input.direction === "down" ? "down" : "up";

  const backgroundMode: PlaylistBackgroundMode =
    input.backgroundMode === "solid" || input.backgroundMode === "semi-transparent"
      ? input.backgroundMode
      : "transparent";

  return {
    id: validId,
    enabled: typeof input.enabled === "boolean" ? input.enabled : d.enabled,
    title: sanitizeNonEmptyText(input.title, d.title, 80),
    direction,
    speed: clampInt(input.speed, 8, 120, d.speed),
    fontSize: clampInt(input.fontSize, 10, 42, d.fontSize),
    fontFamily: sanitizeNonEmptyText(input.fontFamily, d.fontFamily, 60),
    textColor: sanitizeColor(input.textColor, d.textColor),
    titleColor: sanitizeColor(input.titleColor, d.titleColor),
    lineSpacing: clampInt(input.lineSpacing, 2, 36, d.lineSpacing),
    backgroundMode,
    backgroundColor: sanitizeColor(input.backgroundColor, d.backgroundColor),
    backgroundOpacity: clampInt(input.backgroundOpacity, 0, 100, d.backgroundOpacity),
    showNumbers:
      typeof input.showNumbers === "boolean" ? input.showNumbers : d.showNumbers,
    showArtist:
      typeof input.showArtist === "boolean" ? input.showArtist : d.showArtist,
    showThumbnail:
      typeof input.showThumbnail === "boolean"
        ? input.showThumbnail
        : d.showThumbnail,
    showSongCount:
      typeof input.showSongCount === "boolean"
        ? input.showSongCount
        : d.showSongCount,
    showMusicIcon:
      typeof input.showMusicIcon === "boolean"
        ? input.showMusicIcon
        : d.showMusicIcon,
    animationEnabled:
      typeof input.animationEnabled === "boolean"
        ? input.animationEnabled
        : d.animationEnabled,
    animationPaused:
      typeof input.animationPaused === "boolean"
        ? input.animationPaused
        : d.animationPaused,
    maxSongs: clampInt(input.maxSongs, 1, 200, d.maxSongs),
    width: clampInt(input.width, 220, 1200, d.width),
    height: clampInt(input.height, 160, 1000, d.height),
    position: sanitizePosition(input.position, d.position),
    showEmptyState:
      typeof input.showEmptyState === "boolean"
        ? input.showEmptyState
        : d.showEmptyState,
    emptyMessage: sanitizeNonEmptyText(input.emptyMessage, d.emptyMessage, 120),
  };
}

function sanitizePlaylistItem(raw: unknown, index: number): SongLibraryItem | null {
  if (!raw || typeof raw !== "object") return null;
  const item = raw as Record<string, unknown>;
  const id = typeof item.id === "string" ? item.id.trim() : "";
  const videoId = typeof item.videoId === "string" ? item.videoId.trim() : "";
  if (!id || !YOUTUBE_ID_REGEX.test(videoId)) return null;

  const addedAt =
    typeof item.addedAt === "string" && item.addedAt.trim()
      ? item.addedAt
      : nowIso();
  const updatedAt =
    typeof item.updatedAt === "string" && item.updatedAt.trim()
      ? item.updatedAt
      : addedAt;

  return {
    id,
    videoId,
    youtubeUrl: `https://www.youtube.com/watch?v=${videoId}`,
    title: sanitizeNonEmptyText(item.title, `YouTube Track (${videoId})`, 160),
    channel: sanitizeNonEmptyText(item.channel, "YouTube", 80),
    thumbnail:
      typeof item.thumbnail === "string" &&
      item.thumbnail.startsWith("https://i.ytimg.com/")
        ? item.thumbnail
        : `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    durationSeconds:
      typeof item.durationSeconds === "number" &&
      Number.isFinite(item.durationSeconds) &&
      item.durationSeconds >= 0
        ? Math.round(item.durationSeconds)
        : null,
    metadataAvailable:
      typeof item.metadataAvailable === "boolean" ? item.metadataAvailable : true,
    customTitleEdited:
      typeof item.customTitleEdited === "boolean" ? item.customTitleEdited : false,
    order:
      typeof item.order === "number" && Number.isFinite(item.order)
        ? Math.max(0, Math.round(item.order))
        : index,
    addedAt,
    updatedAt,
  };
}

function sanitizeQueueItem(raw: unknown): SongRequestQueueItem | null {
  if (!raw || typeof raw !== "object") return null;
  const item = raw as Record<string, unknown>;
  const requestId =
    typeof item.requestId === "string" ? item.requestId.trim() : "";
  const songId = typeof item.songId === "string" ? item.songId.trim() : "";
  const videoId = typeof item.videoId === "string" ? item.videoId.trim() : "";
  if (!requestId || !songId || !YOUTUBE_ID_REGEX.test(videoId)) return null;

  const status =
    typeof item.status === "string" &&
    VALID_QUEUE_STATUSES.has(item.status as SongRequestStatus)
      ? (item.status as SongRequestStatus)
      : "Pending";

  const source =
    item.source === "tiktok" || item.source === "host" || item.source === "test"
      ? item.source
      : "host";

  return {
    requestId,
    songId,
    videoId,
    title: sanitizeNonEmptyText(item.title, `YouTube Track (${videoId})`, 160),
    channel: sanitizeNonEmptyText(item.channel, "YouTube", 80),
    youtubeUrl: `https://www.youtube.com/watch?v=${videoId}`,
    thumbnail:
      typeof item.thumbnail === "string" &&
      item.thumbnail.startsWith("https://i.ytimg.com/")
        ? item.thumbnail
        : `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    durationSeconds:
      typeof item.durationSeconds === "number" &&
      Number.isFinite(item.durationSeconds) &&
      item.durationSeconds >= 0
        ? Math.round(item.durationSeconds)
        : null,
    requesterUsername: sanitizeNonEmptyText(
      item.requesterUsername,
      "Host",
      64
    ),
    requestedAt:
      typeof item.requestedAt === "string" && item.requestedAt.trim()
        ? item.requestedAt
        : nowIso(),
    status,
    source,
    ...(typeof item.sourceEventId === "string" && item.sourceEventId.trim()
      ? { sourceEventId: item.sourceEventId.trim() }
      : {}),
    ...(typeof item.reason === "string" && item.reason.trim()
      ? { reason: item.reason.trim().slice(0, 180) }
      : {}),
  };
}

function sanitizeHistoryItem(raw: unknown): SongRequestHistoryItem | null {
  if (!raw || typeof raw !== "object") return null;
  const item = raw as Record<string, unknown>;
  const historyId =
    typeof item.historyId === "string" ? item.historyId.trim() : "";
  const requestId =
    typeof item.requestId === "string" ? item.requestId.trim() : "";
  if (!historyId || !requestId) return null;

  const status =
    item.status === "Completed" ||
    item.status === "Skipped" ||
    item.status === "Rejected"
      ? item.status
      : "Completed";

  const videoId =
    typeof item.videoId === "string" && YOUTUBE_ID_REGEX.test(item.videoId.trim())
      ? item.videoId.trim()
      : null;

  return {
    historyId,
    requestId,
    songId: typeof item.songId === "string" && item.songId.trim() ? item.songId.trim() : null,
    videoId,
    title: sanitizeNonEmptyText(item.title, "Permintaan Lagu", 160),
    channel: sanitizeNonEmptyText(item.channel, "YouTube", 80),
    youtubeUrl: videoId ? `https://www.youtube.com/watch?v=${videoId}` : "",
    thumbnail: videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : "",
    requesterUsername: sanitizeNonEmptyText(item.requesterUsername, "Viewer", 64),
    requestedAt:
      typeof item.requestedAt === "string" && item.requestedAt.trim()
        ? item.requestedAt
        : nowIso(),
    resolvedAt:
      typeof item.resolvedAt === "string" && item.resolvedAt.trim()
        ? item.resolvedAt
        : nowIso(),
    status,
    ...(typeof item.reason === "string" && item.reason.trim()
      ? { reason: item.reason.trim().slice(0, 180) }
      : {}),
    ...(typeof item.queryText === "string" && item.queryText.trim()
      ? { queryText: item.queryText.trim().slice(0, 160) }
      : {}),
  };
}

export class OmsSongRequestStore {
  readonly songRequestDir: string;
  readonly backupsDir: string;
  readonly playlistPath: string;
  readonly queuePath: string;
  readonly settingsPath: string;
  readonly historyPath: string;

  private playlistFile: SongPlaylistFile;
  private queueFile: SongQueueFile;
  private settingsFile: SongSettingsFile;
  private historyFile: SongHistoryFile;
  private recoveredFiles: string[] = [];

  constructor(appRoot: string) {
    const paths = resolveOmsUserDataPaths(appRoot);
    this.songRequestDir = paths.songRequestDir;
    this.backupsDir = paths.songRequestBackupsDir;

    this.playlistPath = this.resolveConfinedPath("playlist.json");
    this.queuePath = this.resolveConfinedPath("queue.json");
    this.settingsPath = this.resolveConfinedPath("settings.json");
    this.historyPath = this.resolveConfinedPath("history.json");

    fs.mkdirSync(this.songRequestDir, { recursive: true });
    fs.mkdirSync(this.backupsDir, { recursive: true });

    this.playlistFile = this.loadAndMigrate(
      this.playlistPath,
      "playlist",
      () => this.defaultPlaylistFile(),
      (raw) => this.migratePlaylistFile(raw)
    );
    this.queueFile = this.loadAndMigrate(
      this.queuePath,
      "queue",
      () => this.defaultQueueFile(),
      (raw) => this.migrateQueueFile(raw)
    );
    this.settingsFile = this.loadAndMigrate(
      this.settingsPath,
      "settings",
      () => this.defaultSettingsFile(),
      (raw) => this.migrateSettingsFile(raw)
    );
    this.historyFile = this.loadAndMigrate(
      this.historyPath,
      "history",
      () => this.defaultHistoryFile(),
      (raw) => this.migrateHistoryFile(raw)
    );
  }

  private resolveConfinedPath(filename: string): string {
    const base = path.resolve(this.songRequestDir);
    const resolved = path.resolve(base, filename);
    if (!resolved.startsWith(base + path.sep)) {
      throw new Error(`Invalid storage path outside song-request directory: ${filename}`);
    }
    return resolved;
  }

  private defaultPlaylistFile(): SongPlaylistFile {
    return {
      version: SONG_REQUEST_SCHEMA_VERSION,
      updatedAt: nowIso(),
      items: [],
    };
  }

  private defaultQueueFile(): SongQueueFile {
    return {
      version: SONG_REQUEST_SCHEMA_VERSION,
      updatedAt: nowIso(),
      currentSong: null,
      items: [],
    };
  }

  private defaultSettingsFile(): SongSettingsFile {
    return {
      version: SONG_REQUEST_SCHEMA_VERSION,
      updatedAt: nowIso(),
      settings: { ...DEFAULT_SONG_REQUEST_SETTINGS },
      overlayConfigs: {
        nowPlaying: { ...DEFAULT_SONG_NOW_PLAYING_OVERLAY_CONFIG },
        queue: { ...DEFAULT_SONG_QUEUE_OVERLAY_CONFIG },
        playlist: sanitizePlaylistOverlayConfig({}),
      },
    };
  }

  private defaultHistoryFile(): SongHistoryFile {
    return {
      version: SONG_REQUEST_SCHEMA_VERSION,
      updatedAt: nowIso(),
      items: [],
    };
  }

  private migratePlaylistFile(raw: unknown): SongPlaylistFile | null {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
    const obj = raw as Record<string, unknown>;
    if (!Array.isArray(obj.items)) return null;

    const seenIds = new Set<string>();
    const items: SongLibraryItem[] = [];
    for (let i = 0; i < obj.items.length; i += 1) {
      const normalized = sanitizePlaylistItem(obj.items[i], items.length);
      if (normalized && !seenIds.has(normalized.videoId)) {
        seenIds.add(normalized.videoId);
        items.push(normalized);
      }
    }

    items.sort((a, b) => a.order - b.order);
    items.forEach((item, idx) => {
      item.order = idx;
    });

    return {
      version: SONG_REQUEST_SCHEMA_VERSION,
      updatedAt:
        typeof obj.updatedAt === "string" && obj.updatedAt.trim()
          ? obj.updatedAt
          : nowIso(),
      items,
    };
  }

  private migrateQueueFile(raw: unknown): SongQueueFile | null {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
    const obj = raw as Record<string, unknown>;
    if (!Array.isArray(obj.items)) return null;

    const items: SongRequestQueueItem[] = [];
    for (const entry of obj.items) {
      const normalized = sanitizeQueueItem(entry);
      if (normalized) {
        items.push(normalized);
      }
    }

    const currentSong = obj.currentSong ? sanitizeQueueItem(obj.currentSong) : null;
    // After a full app restart, a track that was "Playing" cannot automatically play in headless server;
    // preserve it cleanly as paused/pending current track or ready state.
    if (currentSong && currentSong.status === "Playing") {
      currentSong.status = "Pending";
    }

    return {
      version: SONG_REQUEST_SCHEMA_VERSION,
      updatedAt:
        typeof obj.updatedAt === "string" && obj.updatedAt.trim()
          ? obj.updatedAt
          : nowIso(),
      currentSong,
      items,
    };
  }

  private migrateSettingsFile(raw: unknown): SongSettingsFile | null {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
    const obj = raw as Record<string, unknown>;
    if (obj.settings !== undefined && (typeof obj.settings !== "object" || obj.settings === null)) {
      return null;
    }
    const overlayInput =
      obj.overlayConfigs && typeof obj.overlayConfigs === "object"
        ? (obj.overlayConfigs as Record<string, unknown>)
        : {};

    return {
      version: SONG_REQUEST_SCHEMA_VERSION,
      updatedAt:
        typeof obj.updatedAt === "string" && obj.updatedAt.trim()
          ? obj.updatedAt
          : nowIso(),
      settings: sanitizeSongRequestSettings(obj.settings),
      overlayConfigs: {
        nowPlaying: sanitizeNowPlayingOverlayConfig(overlayInput.nowPlaying),
        queue: sanitizeQueueOverlayConfig(overlayInput.queue),
        playlist: sanitizePlaylistOverlayConfig(overlayInput.playlist),
      },
    };
  }

  private migrateHistoryFile(raw: unknown): SongHistoryFile | null {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
    const obj = raw as Record<string, unknown>;
    if (!Array.isArray(obj.items)) return null;

    const items: SongRequestHistoryItem[] = [];
    for (const entry of obj.items) {
      const normalized = sanitizeHistoryItem(entry);
      if (normalized) {
        items.push(normalized);
      }
      if (items.length >= 250) break;
    }

    return {
      version: SONG_REQUEST_SCHEMA_VERSION,
      updatedAt:
        typeof obj.updatedAt === "string" && obj.updatedAt.trim()
          ? obj.updatedAt
          : nowIso(),
      items,
    };
  }

  private writeFileAtomic(targetPath: string, data: unknown): void {
    fs.mkdirSync(path.dirname(targetPath), { recursive: true });
    const backupPath = `${targetPath}.bak`;

    if (fs.existsSync(targetPath)) {
      try {
        const existingContent = fs.readFileSync(targetPath, "utf8");
        JSON.parse(existingContent);
        const tmpBak = `${backupPath}.tmp-${process.pid}`;
        fs.writeFileSync(tmpBak, existingContent, "utf8");
        fs.renameSync(tmpBak, backupPath);
      } catch {
        // Skip copying corrupt source to .bak
      }
    }

    const tmpPath = `${targetPath}.tmp-${process.pid}-${Date.now()}`;
    const serialized = JSON.stringify(data, null, 2) + "\n";
    fs.writeFileSync(tmpPath, serialized, "utf8");
    fs.renameSync(tmpPath, targetPath);
  }

  private quarantineCorruptFile(targetPath: string, key: string): void {
    try {
      if (!fs.existsSync(targetPath)) return;
      const stamp = new Date().toISOString().replace(/[:.]/g, "-");
      const corruptCopy = path.join(
        this.backupsDir,
        `${key}.corrupt-${stamp}.json`
      );
      fs.copyFileSync(targetPath, corruptCopy);
    } catch {
      // Non-fatal
    }
  }

  private loadAndMigrate<T>(
    targetPath: string,
    key: string,
    createDefault: () => T,
    validateAndMigrate: (raw: unknown) => T | null
  ): T {
    if (fs.existsSync(targetPath)) {
      try {
        const rawText = fs.readFileSync(targetPath, "utf8");
        const parsed = JSON.parse(rawText);
        const migrated = validateAndMigrate(parsed);
        if (migrated) {
          return migrated;
        }
      } catch {
        // Handled below via quarantine + .bak recovery
      }

      this.quarantineCorruptFile(targetPath, key);
      this.recoveredFiles.push(key);

      const backupPath = `${targetPath}.bak`;
      if (fs.existsSync(backupPath)) {
        try {
          const backupRaw = fs.readFileSync(backupPath, "utf8");
          const parsedBackup = JSON.parse(backupRaw);
          const migratedBackup = validateAndMigrate(parsedBackup);
          if (migratedBackup) {
            this.writeFileAtomic(targetPath, migratedBackup);
            console.warn(
              `[SONG REQUEST] Recovered corrupt ${key}.json from backup.`
            );
            return migratedBackup;
          }
        } catch {
          // Fall through to clean default
        }
      }

      const fallback = createDefault();
      this.writeFileAtomic(targetPath, fallback);
      console.warn(
        `[SONG REQUEST] Reset corrupt ${key}.json to safe defaults (corrupt copy archived).`
      );
      return fallback;
    }

    const initial = createDefault();
    this.writeFileAtomic(targetPath, initial);
    return initial;
  }

  getStorageInfo() {
    return {
      songRequestDir: this.songRequestDir,
      playlistPath: this.playlistPath,
      queuePath: this.queuePath,
      settingsPath: this.settingsPath,
      historyPath: this.historyPath,
      recoveredFiles: [...this.recoveredFiles],
    };
  }

  getPlaylist(): SongLibraryItem[] {
    return this.playlistFile.items.map((item) => ({ ...item }));
  }

  savePlaylist(items: SongLibraryItem[]): SongLibraryItem[] {
    const normalized = items.map((item, idx) => ({
      ...item,
      order: idx,
    }));
    this.playlistFile = {
      version: SONG_REQUEST_SCHEMA_VERSION,
      updatedAt: nowIso(),
      items: normalized,
    };
    this.writeFileAtomic(this.playlistPath, this.playlistFile);
    return this.getPlaylist();
  }

  getQueueState(): {
    currentSong: SongRequestQueueItem | null;
    items: SongRequestQueueItem[];
  } {
    return {
      currentSong: this.queueFile.currentSong
        ? { ...this.queueFile.currentSong }
        : null,
      items: this.queueFile.items.map((item) => ({ ...item })),
    };
  }

  saveQueueState(
    currentSong: SongRequestQueueItem | null,
    items: SongRequestQueueItem[]
  ): { currentSong: SongRequestQueueItem | null; items: SongRequestQueueItem[] } {
    this.queueFile = {
      version: SONG_REQUEST_SCHEMA_VERSION,
      updatedAt: nowIso(),
      currentSong: currentSong ? { ...currentSong } : null,
      items: items.map((item) => ({ ...item })),
    };
    this.writeFileAtomic(this.queuePath, this.queueFile);
    return this.getQueueState();
  }

  getSettings(): SongRequestSettings {
    return { ...this.settingsFile.settings };
  }

  saveSettings(settings: SongRequestSettings): SongRequestSettings {
    const sanitized = sanitizeSongRequestSettings(settings);
    this.settingsFile = {
      ...this.settingsFile,
      version: SONG_REQUEST_SCHEMA_VERSION,
      updatedAt: nowIso(),
      settings: sanitized,
    };
    this.writeFileAtomic(this.settingsPath, this.settingsFile);
    return this.getSettings();
  }

  getOverlayConfigs(): SongRequestOverlayConfigs {
    return {
      nowPlaying: { ...this.settingsFile.overlayConfigs.nowPlaying },
      queue: { ...this.settingsFile.overlayConfigs.queue },
      playlist: { ...this.settingsFile.overlayConfigs.playlist },
    };
  }

  saveOverlayConfigs(
    patch: Partial<{
      nowPlaying: Partial<SongNowPlayingOverlayConfig>;
      queue: Partial<SongQueueOverlayConfig>;
      playlist: Partial<SongPlaylistOverlayConfig>;
    }>
  ): SongRequestOverlayConfigs {
    const nextNowPlaying = patch.nowPlaying
      ? sanitizeNowPlayingOverlayConfig({
          ...this.settingsFile.overlayConfigs.nowPlaying,
          ...patch.nowPlaying,
        })
      : this.settingsFile.overlayConfigs.nowPlaying;

    const nextQueue = patch.queue
      ? sanitizeQueueOverlayConfig({
          ...this.settingsFile.overlayConfigs.queue,
          ...patch.queue,
        })
      : this.settingsFile.overlayConfigs.queue;

    const existingPlaylistId = this.settingsFile.overlayConfigs.playlist?.id;
    const nextPlaylist = patch.playlist
      ? sanitizePlaylistOverlayConfig(
          {
            ...this.settingsFile.overlayConfigs.playlist,
            ...patch.playlist,
            id: existingPlaylistId,
          },
          existingPlaylistId
        )
      : this.settingsFile.overlayConfigs.playlist;

    this.settingsFile = {
      ...this.settingsFile,
      version: SONG_REQUEST_SCHEMA_VERSION,
      updatedAt: nowIso(),
      overlayConfigs: {
        nowPlaying: nextNowPlaying,
        queue: nextQueue,
        playlist: nextPlaylist,
      },
    };
    this.writeFileAtomic(this.settingsPath, this.settingsFile);
    return this.getOverlayConfigs();
  }

  getHistory(): SongRequestHistoryItem[] {
    return this.historyFile.items.map((item) => ({ ...item }));
  }

  appendHistory(entry: SongRequestHistoryItem): SongRequestHistoryItem[] {
    const next = [entry, ...this.historyFile.items].slice(0, 250);
    this.historyFile = {
      version: SONG_REQUEST_SCHEMA_VERSION,
      updatedAt: nowIso(),
      items: next,
    };
    this.writeFileAtomic(this.historyPath, this.historyFile);
    return this.getHistory();
  }

  clearHistory(): SongRequestHistoryItem[] {
    this.historyFile = {
      version: SONG_REQUEST_SCHEMA_VERSION,
      updatedAt: nowIso(),
      items: [],
    };
    this.writeFileAtomic(this.historyPath, this.historyFile);
    return [];
  }
}
