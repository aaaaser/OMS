import { useEffect, useState } from "react";
import { INITIAL_OVERLAYS, INITIAL_SETTINGS } from "../data/mockData";
import { DEFAULT_OVERLAY_CONFIGS } from "../data/overlayMockData";
import {
  DEFAULT_RUNNING_TEXT_CONFIG,
  DEFAULT_VERTICAL_CAROUSEL_CONFIG,
  type OverlayInstance,
  type RunningTextConfig,
  type VerticalTextCarouselConfig,
} from "../types/overlay";
import type { OverlayConfig, OverlayEventType } from "../types/stream";
import {
  WORKSPACE_SCHEMA_VERSION,
  type PersistedAlertSettings,
  type PersistedAppSettings,
  type PersistedConnectionSettings,
  type PersistedEditorState,
  type PersistedEditorStateMap,
  type PersistedEventSettings,
  type PersistedOverlaySettings,
  type PersistedStyleSettings,
  type SaveStatus,
  type WorkspaceBackupInfo,
  type WorkspaceDraftEntry,
  type WorkspaceHydrationResponse,
  type WorkspaceSectionKey,
  type WorkspaceSnapshot,
} from "../types/workspace";
import { ensureTextItems } from "../utils/textElements";

const ALERT_TYPES: OverlayEventType[] = [
  "follow",
  "comment",
  "gift",
  "like",
  "share",
  "subscribe",
];

const LS_PREFIX_ALERT = "ohmystream.overlay.";
const LS_VERTICAL_KEY = "ohmystream.overlay.vertical-text-carousel";
const LS_RUNNING_KEY = "oh-my-stream-running-text-config";
const LS_INSTANCES_KEY = "oh-my-stream-overlay-instances";
const LS_EDITOR_STATE_KEY = "oh-my-stream-editor-state";
const LS_APP_SETTINGS_KEY = "oh-my-stream-app-settings";
const LS_EVENT_SETTINGS_KEY = "oh-my-stream-event-settings";
const LS_CONNECTION_SETTINGS_KEY = "oh-my-stream-connection-settings";
const LS_SYNCED_FLAG_KEY = "oh-my-stream-workspace-synced-v1";

export const WORKSPACE_HYDRATED_EVENT = "oms-workspace-hydrated";

export interface SaveStatusState {
  status: SaveStatus;
  lastSavedAt: string | null;
  error: string | null;
  pendingCount: number;
}

export interface WorkspaceMetaState {
  hydrated: boolean;
  storageInfo: WorkspaceHydrationResponse["storageInfo"] | null;
  recoverableDrafts: WorkspaceDraftEntry[];
  backups: WorkspaceBackupInfo[];
  appSettings: PersistedAppSettings | null;
  eventSettings: PersistedEventSettings | null;
  connectionSettings: PersistedConnectionSettings;
  editorState: PersistedEditorStateMap;
}

export interface ScheduleSaveOptions {
  editorKey?: string;
  draftPayload?: Record<string, unknown>;
  immediate?: boolean;
  debounceMs?: number;
}

function readJsonFromLocalStorage<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function writeJsonToLocalStorage(key: string, value: unknown): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

class WorkspacePersistenceManager {
  private saveState: SaveStatusState = {
    status: "idle",
    lastSavedAt: null,
    error: null,
    pendingCount: 0,
  };
  private metaState: WorkspaceMetaState = {
    hydrated: false,
    storageInfo: null,
    recoverableDrafts: [],
    backups: [],
    appSettings: null,
    eventSettings: null,
    connectionSettings: {
      lastTikTokUsername: null,
      autoReconnect: true,
    },
    editorState: readJsonFromLocalStorage<PersistedEditorStateMap>(LS_EDITOR_STATE_KEY) ?? {},
  };

  private snapshotCache: WorkspaceSnapshot | null = null;
  private isHydratingFromServer = false;
  private hydrationPromise: Promise<WorkspaceHydrationResponse | null> | null = null;

  private pendingSections = new Map<WorkspaceSectionKey, unknown>();
  private pendingClearDraftKeys = new Set<string>();
  private sectionTimer: ReturnType<typeof setTimeout> | null = null;
  private draftTimers = new Map<string, ReturnType<typeof setTimeout>>();
  private listenersAttached = false;

  private saveListeners = new Set<(state: SaveStatusState) => void>();
  private metaListeners = new Set<(meta: WorkspaceMetaState) => void>();

  constructor() {
    this.attachLifecycleFlushListeners();
  }

  private attachLifecycleFlushListeners(): void {
    if (typeof window === "undefined" || this.listenersAttached) return;
    this.listenersAttached = true;

    const handleVisibilityOrHide = () => {
      if (this.pendingSections.size > 0) {
        void this.flushPending(true);
      }
    };

    window.addEventListener("pagehide", handleVisibilityOrHide);
    window.addEventListener("beforeunload", handleVisibilityOrHide);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") {
        handleVisibilityOrHide();
      }
    });
  }

  private notifySaveListeners(): void {
    const snapshot = { ...this.saveState };
    for (const listener of this.saveListeners) {
      listener(snapshot);
    }
  }

  private notifyMetaListeners(): void {
    const snapshot = {
      ...this.metaState,
      recoverableDrafts: [...this.metaState.recoverableDrafts],
      backups: [...this.metaState.backups],
      editorState: { ...this.metaState.editorState },
    };
    for (const listener of this.metaListeners) {
      listener(snapshot);
    }
  }

  getSaveStatusState(): SaveStatusState {
    return { ...this.saveState };
  }

  onSaveStatusChange(listener: (state: SaveStatusState) => void): () => void {
    this.saveListeners.add(listener);
    listener(this.getSaveStatusState());
    return () => {
      this.saveListeners.delete(listener);
    };
  }

  getMetaState(): WorkspaceMetaState {
    return {
      ...this.metaState,
      recoverableDrafts: [...this.metaState.recoverableDrafts],
      backups: [...this.metaState.backups],
      editorState: { ...this.metaState.editorState },
    };
  }

  onMetaChange(listener: (meta: WorkspaceMetaState) => void): () => void {
    this.metaListeners.add(listener);
    listener(this.getMetaState());
    return () => {
      this.metaListeners.delete(listener);
    };
  }

  isServerHydrationActive(): boolean {
    return this.isHydratingFromServer;
  }

  getCachedSnapshot(): WorkspaceSnapshot | null {
    return this.snapshotCache;
  }

  private applyServerPayload(payload: WorkspaceHydrationResponse): void {
    this.isHydratingFromServer = true;
    try {
      const ws = payload.workspace;
      this.snapshotCache = ws;

      // Sync browser localStorage cache cleanly from external disk source of truth
      writeJsonToLocalStorage(LS_INSTANCES_KEY, ws.overlaySettings.instances);
      writeJsonToLocalStorage(LS_RUNNING_KEY, ws.overlaySettings.runningText);
      writeJsonToLocalStorage(
        LS_VERTICAL_KEY,
        ws.overlaySettings.verticalCarousel
      );
      for (const evType of ALERT_TYPES) {
        writeJsonToLocalStorage(
          `${LS_PREFIX_ALERT}${evType}`,
          ws.alertSettings[evType]
        );
      }
      writeJsonToLocalStorage(LS_EDITOR_STATE_KEY, ws.editorState);
      writeJsonToLocalStorage(LS_APP_SETTINGS_KEY, ws.appSettings);
      writeJsonToLocalStorage(LS_EVENT_SETTINGS_KEY, ws.eventSettings);
      writeJsonToLocalStorage(LS_CONNECTION_SETTINGS_KEY, ws.connectionSettings);

      if (typeof window !== "undefined") {
        try {
          window.localStorage.setItem(LS_SYNCED_FLAG_KEY, "1");
        } catch {
          // Ignore storage error
        }
      }

      this.metaState = {
        hydrated: true,
        storageInfo: payload.storageInfo,
        recoverableDrafts: payload.recoverableDrafts ?? [],
        backups: payload.backups ?? [],
        appSettings: ws.appSettings,
        eventSettings: ws.eventSettings,
        connectionSettings: ws.connectionSettings,
        editorState: ws.editorState ?? {},
      };

      this.saveState = {
        status: this.pendingSections.size > 0 ? "saving" : "saved",
        lastSavedAt: payload.storageInfo.lastSavedAt ?? ws.manifest.lastSavedAt,
        error: null,
        pendingCount: this.pendingSections.size,
      };

      this.notifyMetaListeners();
      this.notifySaveListeners();

      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent(WORKSPACE_HYDRATED_EVENT, { detail: payload })
        );
      }
    } finally {
      this.isHydratingFromServer = false;
    }
  }

  private collectLegacyBrowserMigration(
    serverWs: WorkspaceSnapshot
  ): Partial<Record<WorkspaceSectionKey, unknown>> | null {
    if (typeof window === "undefined") return null;

    // Only attempt legacy migration if server looks freshly created and browser never synced v1 before
    const alreadySynced = window.localStorage.getItem(LS_SYNCED_FLAG_KEY) === "1";
    const isFreshServer =
      serverWs.manifest.createdAt === serverWs.manifest.lastSavedAt;
    if (alreadySynced || !isFreshServer) {
      return null;
    }

    const legacyAlerts: Partial<PersistedAlertSettings> = {};
    let hasCustomAlerts = false;
    for (const evType of ALERT_TYPES) {
      const saved = readJsonFromLocalStorage<OverlayConfig>(
        `${LS_PREFIX_ALERT}${evType}`
      );
      if (saved) {
        legacyAlerts[evType] = saved;
        hasCustomAlerts = true;
      }
    }

    const legacyInstances =
      readJsonFromLocalStorage<OverlayInstance[]>(LS_INSTANCES_KEY);
    const legacyRunning =
      readJsonFromLocalStorage<RunningTextConfig>(LS_RUNNING_KEY);
    const legacyVertical =
      readJsonFromLocalStorage<VerticalTextCarouselConfig>(LS_VERTICAL_KEY);

    if (!hasCustomAlerts && !legacyInstances && !legacyRunning && !legacyVertical) {
      return null;
    }

    const batch: Partial<Record<WorkspaceSectionKey, unknown>> = {};
    if (hasCustomAlerts) {
      const mergedAlerts = { ...serverWs.alertSettings };
      for (const evType of ALERT_TYPES) {
        if (legacyAlerts[evType]) {
          mergedAlerts[evType] = legacyAlerts[evType]!;
        }
      }
      batch["alert-settings"] = mergedAlerts;
    }

    if (legacyInstances || legacyRunning || legacyVertical) {
      batch["overlay-settings"] = {
        instances: legacyInstances ?? serverWs.overlaySettings.instances,
        runningText: legacyRunning ?? serverWs.overlaySettings.runningText,
        verticalCarousel:
          legacyVertical ?? serverWs.overlaySettings.verticalCarousel,
        scenes: serverWs.overlaySettings.scenes,
      };
    }

    return batch;
  }

  async hydrateFromServer(
    force = false
  ): Promise<WorkspaceHydrationResponse | null> {
    if (typeof window === "undefined") return null;
    if (this.hydrationPromise && !force) {
      return this.hydrationPromise;
    }

    const run = async (): Promise<WorkspaceHydrationResponse | null> => {
      try {
        const res = await fetch("/api/workspace");
        if (!res.ok) return null;
        const payload = (await res.json()) as WorkspaceHydrationResponse;

        const legacyBatch = this.collectLegacyBrowserMigration(payload.workspace);
        if (legacyBatch && Object.keys(legacyBatch).length > 0) {
          const flushRes = await fetch("/api/workspace/flush", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ sections: legacyBatch }),
          });
          if (flushRes.ok) {
            const migratedPayload =
              (await flushRes.json()) as WorkspaceHydrationResponse;
            migratedPayload.storageInfo.migratedFromLegacy = true;
            this.applyServerPayload(migratedPayload);
            return migratedPayload;
          }
        }

        this.applyServerPayload(payload);
        return payload;
      } catch {
        return null;
      } finally {
        this.hydrationPromise = null;
      }
    };

    this.hydrationPromise = run();
    return this.hydrationPromise;
  }

  scheduleSectionSave(
    section: WorkspaceSectionKey,
    data: unknown,
    options?: ScheduleSaveOptions
  ): void {
    if (this.isHydratingFromServer || typeof window === "undefined") {
      return;
    }

    this.pendingSections.set(section, data);

    if (options?.editorKey) {
      this.pendingClearDraftKeys.add(options.editorKey);
      if (options.draftPayload) {
        this.scheduleDraftWrite(options.editorKey, options.draftPayload);
      }
    }

    this.saveState = {
      ...this.saveState,
      status: "saving",
      error: null,
      pendingCount: this.pendingSections.size,
    };
    this.notifySaveListeners();

    if (this.sectionTimer) {
      clearTimeout(this.sectionTimer);
      this.sectionTimer = null;
    }

    if (options?.immediate) {
      void this.flushPending(false);
      return;
    }

    const waitMs = options?.debounceMs ?? 420;
    this.sectionTimer = setTimeout(() => {
      this.sectionTimer = null;
      void this.flushPending(false);
    }, waitMs);
  }

  private scheduleDraftWrite(
    editorKey: string,
    payload: Record<string, unknown>
  ): void {
    const existing = this.draftTimers.get(editorKey);
    if (existing) clearTimeout(existing);

    const timer = setTimeout(() => {
      this.draftTimers.delete(editorKey);
      // Skip draft write if already committed
      if (this.pendingSections.size === 0) return;
      void fetch(`/api/workspace/draft/${encodeURIComponent(editorKey)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ payload }),
      }).catch(() => {});
    }, 220);

    this.draftTimers.set(editorKey, timer);
  }

  async flushPending(useKeepalive = false): Promise<boolean> {
    if (typeof window === "undefined") return true;
    if (this.sectionTimer) {
      clearTimeout(this.sectionTimer);
      this.sectionTimer = null;
    }

    if (this.pendingSections.size === 0) {
      return true;
    }

    const sectionsObj: Record<string, unknown> = {};
    for (const [key, val] of this.pendingSections.entries()) {
      sectionsObj[key] = val;
    }
    const clearDraftKeys = Array.from(this.pendingClearDraftKeys);

    // Clear pending draft timers since commit will supersede them
    for (const key of clearDraftKeys) {
      const t = this.draftTimers.get(key);
      if (t) {
        clearTimeout(t);
        this.draftTimers.delete(key);
      }
    }

    this.saveState = {
      ...this.saveState,
      status: "saving",
      error: null,
      pendingCount: this.pendingSections.size,
    };
    this.notifySaveListeners();

    try {
      const res = await fetch("/api/workspace/flush", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        keepalive: useKeepalive,
        body: JSON.stringify({
          sections: sectionsObj,
          clearDraftKeys,
        }),
      });

      if (!res.ok) {
        const errBody = (await res.json().catch(() => ({}))) as {
          error?: string;
        };
        throw new Error(errBody.error || `HTTP ${res.status}`);
      }

      const payload = (await res.json()) as WorkspaceHydrationResponse;

      // Remove only the exact entries we flushed (newer edits queued during await stay pending)
      for (const [key, flushedVal] of Object.entries(sectionsObj)) {
        if (this.pendingSections.get(key as WorkspaceSectionKey) === flushedVal) {
          this.pendingSections.delete(key as WorkspaceSectionKey);
        }
      }
      for (const key of clearDraftKeys) {
        this.pendingClearDraftKeys.delete(key);
      }

      if (!useKeepalive) {
        this.snapshotCache = payload.workspace;
        this.metaState = {
          ...this.metaState,
          hydrated: true,
          storageInfo: payload.storageInfo,
          recoverableDrafts: payload.recoverableDrafts ?? [],
          backups: payload.backups ?? [],
        };
        this.notifyMetaListeners();
      }

      const hasMorePending = this.pendingSections.size > 0;
      this.saveState = {
        status: hasMorePending ? "saving" : "saved",
        lastSavedAt:
          payload.storageInfo?.lastSavedAt ?? new Date().toISOString(),
        error: null,
        pendingCount: this.pendingSections.size,
      };
      this.notifySaveListeners();

      if (hasMorePending && !useKeepalive) {
        void this.flushPending(false);
      }
      return true;
    } catch (err) {
      this.saveState = {
        status: "error",
        lastSavedAt: this.saveState.lastSavedAt,
        error:
          err instanceof Error
            ? err.message
            : "Unable to save workspace changes.",
        pendingCount: this.pendingSections.size,
      };
      this.notifySaveListeners();
      return false;
    }
  }

  retryFailedSaves(): Promise<boolean> {
    return this.flushPending(false);
  }

  /* ---------------- High-level Domain Mutator Helpers ---------------- */
  private getCurrentOverlaySettingsFallback(): PersistedOverlaySettings {
    const cached = this.snapshotCache?.overlaySettings;
    const rawRt =
      readJsonFromLocalStorage<RunningTextConfig>(LS_RUNNING_KEY) ??
      cached?.runningText ??
      structuredClone(DEFAULT_RUNNING_TEXT_CONFIG);
    const rtItems = ensureTextItems(rawRt.items, rawRt.textItems);
    const runningText: RunningTextConfig = {
      ...rawRt,
      items: rtItems.items,
      textItems: rtItems.textItems,
    };

    const rawVtc =
      readJsonFromLocalStorage<VerticalTextCarouselConfig>(LS_VERTICAL_KEY) ??
      cached?.verticalCarousel ??
      structuredClone(DEFAULT_VERTICAL_CAROUSEL_CONFIG);
    const vtcItems = ensureTextItems(rawVtc.items, rawVtc.textItems);
    const verticalCarousel: VerticalTextCarouselConfig = {
      ...rawVtc,
      items: vtcItems.items,
      textItems: vtcItems.textItems,
    };

    const instances =
      readJsonFromLocalStorage<OverlayInstance[]>(LS_INSTANCES_KEY) ??
      cached?.instances ??
      [];

    const scenes = cached?.scenes ?? structuredClone(INITIAL_OVERLAYS);

    return {
      instances,
      runningText,
      verticalCarousel,
      scenes,
    };
  }

  saveOverlaySettingsPatch(
    patch: Partial<PersistedOverlaySettings>,
    options?: ScheduleSaveOptions
  ): void {
    if (this.isHydratingFromServer) return;
    const current = this.getCurrentOverlaySettingsFallback();
    const next: PersistedOverlaySettings = {
      instances: patch.instances ?? current.instances,
      runningText: patch.runningText ?? current.runningText,
      verticalCarousel: patch.verticalCarousel ?? current.verticalCarousel,
      scenes: patch.scenes ?? current.scenes,
    };

    if (this.snapshotCache) {
      this.snapshotCache = {
        ...this.snapshotCache,
        overlaySettings: next,
      };
    }

    this.scheduleSectionSave("overlay-settings", next, options);
  }

  saveAlertConfig(
    config: OverlayConfig,
    options?: ScheduleSaveOptions
  ): void {
    if (this.isHydratingFromServer) return;
    const baseAlerts: PersistedAlertSettings = this.snapshotCache?.alertSettings
      ? { ...this.snapshotCache.alertSettings }
      : {
          follow:
            readJsonFromLocalStorage<OverlayConfig>(`${LS_PREFIX_ALERT}follow`) ??
            structuredClone(DEFAULT_OVERLAY_CONFIGS.follow),
          comment:
            readJsonFromLocalStorage<OverlayConfig>(`${LS_PREFIX_ALERT}comment`) ??
            structuredClone(DEFAULT_OVERLAY_CONFIGS.comment),
          gift:
            readJsonFromLocalStorage<OverlayConfig>(`${LS_PREFIX_ALERT}gift`) ??
            structuredClone(DEFAULT_OVERLAY_CONFIGS.gift),
          like:
            readJsonFromLocalStorage<OverlayConfig>(`${LS_PREFIX_ALERT}like`) ??
            structuredClone(DEFAULT_OVERLAY_CONFIGS.like),
          share:
            readJsonFromLocalStorage<OverlayConfig>(`${LS_PREFIX_ALERT}share`) ??
            structuredClone(DEFAULT_OVERLAY_CONFIGS.share),
          subscribe:
            readJsonFromLocalStorage<OverlayConfig>(
              `${LS_PREFIX_ALERT}subscribe`
            ) ?? structuredClone(DEFAULT_OVERLAY_CONFIGS.subscribe),
        };

    const nextAlerts: PersistedAlertSettings = {
      ...baseAlerts,
      [config.eventType]: config,
    };

    const prevStyle = this.snapshotCache?.styleSettings ?? {
      selectedByEvent: {
        follow: nextAlerts.follow.styleId,
        comment: nextAlerts.comment.styleId,
        gift: nextAlerts.gift.styleId,
        like: nextAlerts.like.styleId,
        share: nextAlerts.share.styleId,
        subscribe: nextAlerts.subscribe.styleId,
      },
    };

    const styleChanged =
      prevStyle.selectedByEvent[config.eventType] !== config.styleId;

    const nextStyleSettings: PersistedStyleSettings = {
      selectedByEvent: {
        ...prevStyle.selectedByEvent,
        [config.eventType]: config.styleId,
      },
    };

    if (this.snapshotCache) {
      this.snapshotCache = {
        ...this.snapshotCache,
        alertSettings: nextAlerts,
        styleSettings: nextStyleSettings,
      };
    }

    this.scheduleSectionSave("alert-settings", nextAlerts, options);
    if (styleChanged) {
      this.scheduleSectionSave("style-settings", nextStyleSettings);
    }

    if (config.eventType === "comment") {
      this.saveEventSettingsPatch({
        commentMaxCount: config.maxComments === 10 ? 10 : 5,
        commentShowTimestamp: config.showTimestamp !== false,
      });
    }
  }

  saveAppSettingsPatch(
    patch: Partial<PersistedAppSettings>,
    options?: ScheduleSaveOptions
  ): void {
    if (this.isHydratingFromServer) return;
    const base: PersistedAppSettings = this.metaState.appSettings ??
      readJsonFromLocalStorage<PersistedAppSettings>(LS_APP_SETTINGS_KEY) ?? {
        ...INITIAL_SETTINGS,
        autoOpenBrowser: true,
        selectedPreviewOverlayId: "ovl-main-stream",
        lastVisitedRoute: "/",
      };

    const next: PersistedAppSettings = {
      ...base,
      ...patch,
    };

    writeJsonToLocalStorage(LS_APP_SETTINGS_KEY, next);
    this.metaState = {
      ...this.metaState,
      appSettings: next,
    };
    if (this.snapshotCache) {
      this.snapshotCache = { ...this.snapshotCache, appSettings: next };
    }
    this.notifyMetaListeners();
    this.scheduleSectionSave("app-settings", next, {
      debounceMs: 500,
      ...options,
    });
  }

  saveEventSettingsPatch(patch: Partial<PersistedEventSettings>): void {
    if (this.isHydratingFromServer) return;
    const base: PersistedEventSettings = this.metaState.eventSettings ??
      readJsonFromLocalStorage<PersistedEventSettings>(LS_EVENT_SETTINGS_KEY) ?? {
        commentMaxCount: 5,
        commentShowTimestamp: true,
        defaultDurationSec: 5,
        defaultSoundVolume: 75,
      };

    const next: PersistedEventSettings = {
      ...base,
      ...patch,
    };

    writeJsonToLocalStorage(LS_EVENT_SETTINGS_KEY, next);
    this.metaState = {
      ...this.metaState,
      eventSettings: next,
    };
    if (this.snapshotCache) {
      this.snapshotCache = { ...this.snapshotCache, eventSettings: next };
    }
    this.notifyMetaListeners();
    this.scheduleSectionSave("event-settings", next);
  }

  saveConnectionSettingsPatch(
    patch: Partial<PersistedConnectionSettings>
  ): void {
    if (this.isHydratingFromServer) return;
    const base: PersistedConnectionSettings =
      this.metaState.connectionSettings ??
      readJsonFromLocalStorage<PersistedConnectionSettings>(
        LS_CONNECTION_SETTINGS_KEY
      ) ?? {
        lastTikTokUsername: null,
        autoReconnect: true,
      };

    const next: PersistedConnectionSettings = {
      ...base,
      ...patch,
    };

    writeJsonToLocalStorage(LS_CONNECTION_SETTINGS_KEY, next);
    this.metaState = {
      ...this.metaState,
      connectionSettings: next,
    };
    if (this.snapshotCache) {
      this.snapshotCache = { ...this.snapshotCache, connectionSettings: next };
    }
    this.notifyMetaListeners();
    this.scheduleSectionSave("connection-settings", next);
  }

  getEditorState(editorKey: string): PersistedEditorState | null {
    return this.metaState.editorState[editorKey] ?? null;
  }

  saveEditorState(
    editorKey: string,
    patch: Partial<Omit<PersistedEditorState, "editorKey" | "updatedAt">>
  ): void {
    if (this.isHydratingFromServer) return;
    const prev = this.metaState.editorState[editorKey];
    const nextEntry: PersistedEditorState = {
      ...(prev ?? {}),
      ...patch,
      editorKey,
      updatedAt: new Date().toISOString(),
    };

    const nextMap: PersistedEditorStateMap = {
      ...this.metaState.editorState,
      [editorKey]: nextEntry,
    };

    writeJsonToLocalStorage(LS_EDITOR_STATE_KEY, nextMap);
    this.metaState = {
      ...this.metaState,
      editorState: nextMap,
    };
    if (this.snapshotCache) {
      this.snapshotCache = { ...this.snapshotCache, editorState: nextMap };
    }
    this.notifyMetaListeners();
    this.scheduleSectionSave("editor-state", nextMap, { debounceMs: 500 });
  }

  async discardDraft(editorKey: string): Promise<void> {
    this.metaState = {
      ...this.metaState,
      recoverableDrafts: this.metaState.recoverableDrafts.filter(
        (d) => d.editorKey !== editorKey
      ),
    };
    this.notifyMetaListeners();
    try {
      await fetch(`/api/workspace/draft/${encodeURIComponent(editorKey)}`, {
        method: "DELETE",
      });
    } catch {
      // Ignore cleanup failure
    }
  }

  async createManualBackup(): Promise<WorkspaceBackupInfo | null> {
    await this.flushPending(false);
    const res = await fetch("/api/workspace/backups", {
      method: "POST",
    });
    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(err.error || "Unable to create backup.");
    }
    const data = (await res.json()) as {
      backup: WorkspaceBackupInfo;
      backups: WorkspaceBackupInfo[];
    };
    this.metaState = {
      ...this.metaState,
      backups: data.backups,
    };
    this.notifyMetaListeners();
    return data.backup;
  }

  async restoreBackupById(
    backupId: string
  ): Promise<WorkspaceHydrationResponse> {
    const res = await fetch("/api/workspace/restore", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ backupId }),
    });
    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(err.error || "Failed to restore backup.");
    }
    const payload = (await res.json()) as WorkspaceHydrationResponse;
    this.pendingSections.clear();
    this.pendingClearDraftKeys.clear();
    this.applyServerPayload(payload);
    return payload;
  }

  async restoreFromSnapshotPayload(
    snapshot: unknown
  ): Promise<WorkspaceHydrationResponse> {
    const res = await fetch("/api/workspace/restore", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ snapshot }),
    });
    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(err.error || "Invalid workspace backup file.");
    }
    const payload = (await res.json()) as WorkspaceHydrationResponse;
    this.pendingSections.clear();
    this.pendingClearDraftKeys.clear();
    this.applyServerPayload(payload);
    return payload;
  }
}

export const workspacePersistence = new WorkspacePersistenceManager();

export function useWorkspaceSaveStatus(): SaveStatusState {
  const [state, setState] = useState<SaveStatusState>(() =>
    workspacePersistence.getSaveStatusState()
  );

  useEffect(() => {
    return workspacePersistence.onSaveStatusChange(setState);
  }, []);

  return state;
}

export function useWorkspaceMeta(): WorkspaceMetaState {
  const [meta, setMeta] = useState<WorkspaceMetaState>(() =>
    workspacePersistence.getMetaState()
  );

  useEffect(() => {
    return workspacePersistence.onMetaChange(setMeta);
  }, []);

  return meta;
}
