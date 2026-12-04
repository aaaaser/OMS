import type {
  OverlayInstance,
  RunningTextConfig,
  VerticalTextCarouselConfig,
} from "./overlay";
import type {
  AppSettings,
  Overlay,
  OverlayConfig,
  OverlayEventType,
} from "./stream";

export const WORKSPACE_SCHEMA_VERSION = 1;

export type SaveStatus = "idle" | "saving" | "saved" | "error";

export type WorkspaceSectionKey =
  | "app-settings"
  | "overlay-settings"
  | "alert-settings"
  | "text-elements"
  | "style-settings"
  | "event-settings"
  | "connection-settings"
  | "editor-state";

export const WORKSPACE_SECTION_KEYS: WorkspaceSectionKey[] = [
  "app-settings",
  "overlay-settings",
  "alert-settings",
  "text-elements",
  "style-settings",
  "event-settings",
  "connection-settings",
  "editor-state",
];

export interface OmsTextItem {
  id: string;
  text: string;
  fontFamily?: string;
  fontSize?: number;
  fontWeight?: number;
  color?: string;
  opacity?: number;
  positionX?: number;
  positionY?: number;
  shadowEnabled?: boolean;
  glowEnabled?: boolean;
  glowColor?: string;
  updatedAt?: string;
}

export interface PersistedTextElement {
  id: string;
  scopeId: string;
  scopeType:
    | "running-text"
    | "vertical-text-carousel"
    | OverlayEventType;
  order: number;
  text: string;
  format: {
    fontFamily?: string;
    fontSize?: number;
    fontWeight?: number | string;
    color?: string;
    opacity?: number;
    alignment?: "left" | "center" | "right";
    shadowEnabled?: boolean;
    glowEnabled?: boolean;
    glowColor?: string;
  };
  position: {
    x?: number;
    y?: number;
    anchor?: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface PersistedAppSettings extends AppSettings {
  autoOpenBrowser: boolean;
  selectedPreviewOverlayId: string;
  lastVisitedRoute: string;
}

export interface PersistedOverlaySettings {
  instances: OverlayInstance[];
  runningText: RunningTextConfig;
  verticalCarousel: VerticalTextCarouselConfig;
  scenes: Overlay[];
}

export type PersistedAlertSettings = Record<OverlayEventType, OverlayConfig>;

export type PersistedTextElementsMap = Record<string, PersistedTextElement[]>;

export interface PersistedStyleSettings {
  selectedByEvent: Record<OverlayEventType, string>;
}

export interface PersistedEventSettings {
  commentMaxCount: 5 | 10;
  commentShowTimestamp: boolean;
  defaultDurationSec: number;
  defaultSoundVolume: number;
}

export interface PersistedConnectionSettings {
  lastTikTokUsername: string | null;
  autoReconnect: boolean;
}

export interface PersistedEditorState {
  editorKey: string;
  activeInstanceId?: string;
  activeTab?: string;
  isCustomizerOpen?: boolean;
  isPlaying?: boolean;
  updatedAt: string;
}

export type PersistedEditorStateMap = Record<string, PersistedEditorState>;

export interface WorkspaceDraftEntry {
  editorKey: string;
  schemaVersion: number;
  dirty: boolean;
  savedAt: string;
  payload: Record<string, unknown>;
}

export interface WorkspaceManifest {
  schemaVersion: number;
  appVersion: string;
  createdAt: string;
  lastSavedAt: string;
  lastBackupAt: string | null;
  activeSessionDirty: boolean;
}

export interface WorkspaceBackupInfo {
  id: string;
  filename: string;
  createdAt: string;
  reason: "auto" | "manual" | "pre-restore" | "shutdown";
  sizeBytes: number;
  schemaVersion: number;
}

export interface WorkspaceSnapshot {
  schemaVersion: number;
  manifest: WorkspaceManifest;
  appSettings: PersistedAppSettings;
  overlaySettings: PersistedOverlaySettings;
  alertSettings: PersistedAlertSettings;
  textElements: PersistedTextElementsMap;
  styleSettings: PersistedStyleSettings;
  eventSettings: PersistedEventSettings;
  connectionSettings: PersistedConnectionSettings;
  editorState: PersistedEditorStateMap;
}

export interface WorkspaceHydrationResponse {
  workspace: WorkspaceSnapshot;
  storageInfo: {
    userDataDir: string;
    workspaceDir: string;
    stylesDir: string;
    configPath: string;
    schemaVersion: number;
    lastSavedAt: string;
    migratedFromLegacy: boolean;
    recoveredFromBackup: boolean;
  };
  recoverableDrafts: WorkspaceDraftEntry[];
  backups: WorkspaceBackupInfo[];
}
