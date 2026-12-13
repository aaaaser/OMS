import type { OverlayPosition } from "./stream";

export const SONG_REQUEST_SCHEMA_VERSION = 1;

export type SongRequestStatus =
  | "Pending"
  | "AwaitingApproval"
  | "Playing"
  | "Completed"
  | "Skipped"
  | "Rejected";

export type SongRequestSource = "tiktok" | "host" | "test";

export interface SongLibraryItem {
  id: string;
  videoId: string;
  youtubeUrl: string;
  title: string;
  channel: string;
  thumbnail: string;
  durationSeconds: number | null;
  metadataAvailable: boolean;
  customTitleEdited: boolean;
  order: number;
  addedAt: string;
  updatedAt: string;
}

export interface SongRequestQueueItem {
  requestId: string;
  songId: string;
  videoId: string;
  title: string;
  channel: string;
  youtubeUrl: string;
  thumbnail: string;
  durationSeconds: number | null;
  requesterUsername: string;
  requestedAt: string;
  status: SongRequestStatus;
  source: SongRequestSource;
  sourceEventId?: string;
  reason?: string;
}

export interface SongRequestHistoryItem {
  historyId: string;
  requestId: string;
  songId: string | null;
  videoId: string | null;
  title: string;
  channel: string;
  youtubeUrl: string;
  thumbnail: string;
  requesterUsername: string;
  requestedAt: string;
  resolvedAt: string;
  status: "Completed" | "Skipped" | "Rejected";
  reason?: string;
  queryText?: string;
}

export interface SongRequestUnmatchedItem {
  id: string;
  requesterUsername: string;
  queryText: string;
  requestedAt: string;
  reason: string;
}

export interface SongRequestSettings {
  enabled: boolean;
  prefix: string;
  maxRequestsPerUser: number;
  maxQueueSize: number;
  cooldownSeconds: number;
  allowDuplicateSongs: boolean;
  playlistOnly: boolean;
  moderationMode: boolean;
  clearQueueOnStreamEnd: boolean;
  saveHistory: boolean;
}

export interface SongNowPlayingOverlayConfig {
  id: "song-now-playing";
  enabled: boolean;
  showEmptyState: boolean;
  emptyMessage: string;
  position: OverlayPosition;
  accentColor: string;
  backgroundColor: string;
  textColor: string;
  backgroundOpacity: number;
  fontFamily: string;
  showThumbnail: boolean;
  showChannel: boolean;
  showRequester: boolean;
}

export interface SongQueueOverlayConfig {
  id: "song-queue";
  enabled: boolean;
  showEmptyState: boolean;
  emptyMessage: string;
  maxVisibleItems: number;
  position: OverlayPosition;
  accentColor: string;
  backgroundColor: string;
  textColor: string;
  backgroundOpacity: number;
  fontFamily: string;
  showRequester: boolean;
  showPositionNumbers: boolean;
}

export type PlaylistScrollDirection = "up" | "down";

export type PlaylistBackgroundMode =
  | "transparent"
  | "solid"
  | "semi-transparent";

export interface SongPlaylistOverlayConfig {
  id: string;
  enabled: boolean;
  title: string;
  direction: PlaylistScrollDirection;
  speed: number; // px/sec (8 - 120)
  fontSize: number; // px (10 - 42)
  fontFamily: string;
  textColor: string;
  titleColor: string;
  lineSpacing: number; // px gap (2 - 36)
  backgroundMode: PlaylistBackgroundMode;
  backgroundColor: string;
  backgroundOpacity: number; // 0 - 100
  showNumbers: boolean;
  showArtist: boolean;
  showThumbnail: boolean;
  showSongCount: boolean;
  showMusicIcon: boolean;
  animationEnabled: boolean;
  animationPaused: boolean;
  maxSongs: number; // 1 - 200
  width: number; // px (220 - 1200)
  height: number; // px (160 - 1000)
  position: OverlayPosition;
  showEmptyState: boolean;
  emptyMessage: string;
}

export interface SongRequestOverlayConfigs {
  nowPlaying: SongNowPlayingOverlayConfig;
  queue: SongQueueOverlayConfig;
  playlist: SongPlaylistOverlayConfig;
}

export interface SongPlaylistFile {
  version: number;
  updatedAt: string;
  items: SongLibraryItem[];
}

export interface SongQueueFile {
  version: number;
  updatedAt: string;
  currentSong: SongRequestQueueItem | null;
  items: SongRequestQueueItem[];
}

export interface SongSettingsFile {
  version: number;
  updatedAt: string;
  settings: SongRequestSettings;
  overlayConfigs: SongRequestOverlayConfigs;
}

export interface SongHistoryFile {
  version: number;
  updatedAt: string;
  items: SongRequestHistoryItem[];
}

export type PlayerRuntimeStatus =
  | "idle"
  | "loading"
  | "playing"
  | "paused"
  | "ended"
  | "autoplay-blocked"
  | "error";

export type RepeatMode = "off" | "one" | "all";

export interface SongRequestPlayerState {
  status: PlayerRuntimeStatus;
  currentRequestId: string | null;
  currentVideoId: string | null;
  currentSeconds: number;
  durationSeconds: number;
  volume: number;
  muted?: boolean;
  repeatMode?: RepeatMode;
  shuffleMode?: boolean;
  autoplayBlocked: boolean;
  errorMessage: string | null;
  updatedAt: string;
}

export interface SongRequestNotice {
  id: string;
  level: "info" | "success" | "warning" | "error";
  message: string;
  requesterUsername?: string;
  songTitle?: string;
  createdAt: string;
}

export interface SongRequestStorageInfo {
  songRequestDir: string;
  playlistPath: string;
  queuePath: string;
  settingsPath: string;
  historyPath: string;
  recoveredFiles: string[];
}

export interface SongRequestStateSnapshot {
  playlist: SongLibraryItem[];
  currentSong: SongRequestQueueItem | null;
  queue: SongRequestQueueItem[];
  history: SongRequestHistoryItem[];
  unmatchedRequests: SongRequestUnmatchedItem[];
  settings: SongRequestSettings;
  overlayConfigs: SongRequestOverlayConfigs;
  playerState: SongRequestPlayerState;
  recentNotice: SongRequestNotice | null;
  storageInfo: SongRequestStorageInfo;
  updatedAt: string;
}

export interface SongRequestOverlaySnapshot {
  nowPlaying: SongRequestQueueItem | null;
  queue: SongRequestQueueItem[];
  playlist: SongLibraryItem[];
  playerStatus: PlayerRuntimeStatus;
  overlayConfigs: SongRequestOverlayConfigs;
  updatedAt: string;
}

export const DEFAULT_SONG_REQUEST_SETTINGS: SongRequestSettings = {
  enabled: true,
  prefix: "!sr",
  maxRequestsPerUser: 2,
  maxQueueSize: 25,
  cooldownSeconds: 30,
  allowDuplicateSongs: false,
  playlistOnly: true,
  moderationMode: false,
  clearQueueOnStreamEnd: false,
  saveHistory: true,
};

export const DEFAULT_SONG_NOW_PLAYING_OVERLAY_CONFIG: SongNowPlayingOverlayConfig = {
  id: "song-now-playing",
  enabled: true,
  showEmptyState: false,
  emptyMessage: "Belum ada lagu yang sedang diputar",
  position: "Bottom Left",
  accentColor: "#7C5CFF",
  backgroundColor: "#090A0F",
  textColor: "#FFFFFF",
  backgroundOpacity: 88,
  fontFamily: "Plus Jakarta Sans",
  showThumbnail: true,
  showChannel: true,
  showRequester: true,
};

export const DEFAULT_SONG_QUEUE_OVERLAY_CONFIG: SongQueueOverlayConfig = {
  id: "song-queue",
  enabled: true,
  showEmptyState: false,
  emptyMessage: "Antrean request lagu masih kosong",
  maxVisibleItems: 5,
  position: "Top Right",
  accentColor: "#7C5CFF",
  backgroundColor: "#090A0F",
  textColor: "#FFFFFF",
  backgroundOpacity: 86,
  fontFamily: "Plus Jakarta Sans",
  showRequester: true,
  showPositionNumbers: true,
};

export const DEFAULT_SONG_PLAYLIST_OVERLAY_CONFIG: SongPlaylistOverlayConfig = {
  id: "song-playlist-main",
  enabled: true,
  title: "SONG LIST",
  direction: "up",
  speed: 28,
  fontSize: 15,
  fontFamily: "Plus Jakarta Sans",
  textColor: "#FFFFFF",
  titleColor: "#C4B5FD",
  lineSpacing: 10,
  backgroundMode: "transparent",
  backgroundColor: "#090A0F",
  backgroundOpacity: 82,
  showNumbers: true,
  showArtist: true,
  showThumbnail: false,
  showSongCount: true,
  showMusicIcon: true,
  animationEnabled: true,
  animationPaused: false,
  maxSongs: 50,
  width: 420,
  height: 360,
  position: "Center Left",
  showEmptyState: false,
  emptyMessage: "Playlist Song Library masih kosong",
};

export const DEFAULT_SONG_REQUEST_OVERLAY_CONFIGS: SongRequestOverlayConfigs = {
  nowPlaying: DEFAULT_SONG_NOW_PLAYING_OVERLAY_CONFIG,
  queue: DEFAULT_SONG_QUEUE_OVERLAY_CONFIG,
  playlist: DEFAULT_SONG_PLAYLIST_OVERLAY_CONFIG,
};
