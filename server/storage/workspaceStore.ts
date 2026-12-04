import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { INITIAL_OVERLAYS, INITIAL_SETTINGS } from "../../src/data/mockData.ts";
import { DEFAULT_OVERLAY_CONFIGS } from "../../src/data/overlayMockData.ts";
import {
  DEFAULT_RUNNING_TEXT_CONFIG,
  DEFAULT_VERTICAL_CAROUSEL_CONFIG,
  type OverlayInstance,
  type OverlayInstanceType,
  type RunningTextConfig,
  type VerticalTextCarouselConfig,
} from "../../src/types/overlay.ts";
import type { OverlayConfigUpdateMessage } from "../../src/types/realtime.ts";
import type {
  Overlay,
  OverlayConfig,
  OverlayEventType,
} from "../../src/types/stream.ts";
import {
  WORKSPACE_SCHEMA_VERSION,
  type OmsTextItem,
  type PersistedAlertSettings,
  type PersistedAppSettings,
  type PersistedConnectionSettings,
  type PersistedEditorStateMap,
  type PersistedEventSettings,
  type PersistedOverlaySettings,
  type PersistedStyleSettings,
  type PersistedTextElement,
  type PersistedTextElementsMap,
  type WorkspaceBackupInfo,
  type WorkspaceDraftEntry,
  type WorkspaceHydrationResponse,
  type WorkspaceManifest,
  type WorkspaceSectionKey,
  type WorkspaceSnapshot,
} from "../../src/types/workspace.ts";
import {
  resolveOmsUserDataPaths,
  type OmsUserDataPaths,
} from "./userDataDir.ts";

const EVENT_TYPES: OverlayEventType[] = [
  "follow",
  "comment",
  "gift",
  "like",
  "share",
  "subscribe",
];

const VALID_INSTANCE_TYPES = new Set<OverlayInstanceType>([
  "follow",
  "comment",
  "gift",
  "like",
  "share",
  "subscribe",
  "running-text",
  "vertical-text-carousel",
]);

const SECTION_FILES: Record<WorkspaceSectionKey, string> = {
  "app-settings": "app-settings.json",
  "overlay-settings": "overlay-settings.json",
  "alert-settings": "alert-settings.json",
  "text-elements": "text-elements.json",
  "style-settings": "style-settings.json",
  "event-settings": "event-settings.json",
  "connection-settings": "connection-settings.json",
  "editor-state": "editor-state.json",
};

const SAFE_KEY_REGEX = /^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,80}$/;
const SAFE_BACKUP_ID_REGEX = /^[a-zA-Z0-9][a-zA-Z0-9._-]{1,100}$/;
const MAX_BACKUPS = 15;
const AUTO_BACKUP_MIN_INTERVAL_MS = 5 * 60 * 1000;
const APP_VERSION = "0.1.0";

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function cleanString(value: unknown, fallback: string, maxLen = 500): string {
  if (typeof value !== "string") return fallback;
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").slice(0, maxLen);
}

function clampNumber(
  value: unknown,
  fallback: number,
  min: number,
  max: number
): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, value));
}

function buildTextItemsFromStrings(
  items: string[],
  existing?: OmsTextItem[]
): OmsTextItem[] {
  const now = new Date().toISOString();
  return items.map((text, idx) => {
    const prev = existing?.[idx];
    return {
      id:
        prev && typeof prev.id === "string" && prev.id.trim()
          ? prev.id
          : `txt-${crypto.randomUUID().slice(0, 8)}`,
      text,
      ...(prev?.fontFamily ? { fontFamily: prev.fontFamily } : {}),
      ...(typeof prev?.fontSize === "number" ? { fontSize: prev.fontSize } : {}),
      ...(typeof prev?.fontWeight === "number"
        ? { fontWeight: prev.fontWeight }
        : {}),
      ...(prev?.color ? { color: prev.color } : {}),
      ...(typeof prev?.opacity === "number" ? { opacity: prev.opacity } : {}),
      ...(typeof prev?.positionX === "number"
        ? { positionX: prev.positionX }
        : {}),
      ...(typeof prev?.positionY === "number"
        ? { positionY: prev.positionY }
        : {}),
      ...(typeof prev?.shadowEnabled === "boolean"
        ? { shadowEnabled: prev.shadowEnabled }
        : {}),
      ...(typeof prev?.glowEnabled === "boolean"
        ? { glowEnabled: prev.glowEnabled }
        : {}),
      ...(prev?.glowColor ? { glowColor: prev.glowColor } : {}),
      updatedAt: prev?.updatedAt ?? now,
    };
  });
}

function normalizeTextItemsList(
  rawTextItems: unknown,
  rawStrings: unknown,
  fallbackStrings: string[]
): { items: string[]; textItems: OmsTextItem[] } {
  const now = new Date().toISOString();

  if (Array.isArray(rawTextItems) && rawTextItems.length >= 1) {
    const normalized: OmsTextItem[] = [];
    const seenIds = new Set<string>();
    for (const entry of rawTextItems.slice(0, 10)) {
      if (!isPlainObject(entry)) continue;
      const rawId =
        typeof entry.id === "string" && entry.id.trim()
          ? entry.id.trim().slice(0, 64)
          : `txt-${crypto.randomUUID().slice(0, 8)}`;
      const id = seenIds.has(rawId)
        ? `txt-${crypto.randomUUID().slice(0, 8)}`
        : rawId;
      seenIds.add(id);

      const text = cleanString(entry.text, "", 200);
      normalized.push({
        id,
        text,
        ...(typeof entry.fontFamily === "string" && entry.fontFamily.trim()
          ? { fontFamily: entry.fontFamily.trim().slice(0, 48) }
          : {}),
        ...(typeof entry.fontSize === "number" && Number.isFinite(entry.fontSize)
          ? { fontSize: Math.max(12, Math.min(160, Math.round(entry.fontSize))) }
          : {}),
        ...(typeof entry.fontWeight === "number" &&
        Number.isFinite(entry.fontWeight)
          ? { fontWeight: Math.max(100, Math.min(900, Math.round(entry.fontWeight))) }
          : {}),
        ...(typeof entry.color === "string" && /^#[0-9a-fA-F]{6}$/.test(entry.color)
          ? { color: entry.color }
          : {}),
        ...(typeof entry.opacity === "number" && Number.isFinite(entry.opacity)
          ? { opacity: Math.max(0, Math.min(100, Math.round(entry.opacity))) }
          : {}),
        ...(typeof entry.positionX === "number" && Number.isFinite(entry.positionX)
          ? { positionX: Math.max(-200, Math.min(200, Math.round(entry.positionX))) }
          : {}),
        ...(typeof entry.positionY === "number" && Number.isFinite(entry.positionY)
          ? { positionY: Math.max(-200, Math.min(200, Math.round(entry.positionY))) }
          : {}),
        ...(typeof entry.shadowEnabled === "boolean"
          ? { shadowEnabled: entry.shadowEnabled }
          : {}),
        ...(typeof entry.glowEnabled === "boolean"
          ? { glowEnabled: entry.glowEnabled }
          : {}),
        ...(typeof entry.glowColor === "string" &&
        /^#[0-9a-fA-F]{6}$/.test(entry.glowColor)
          ? { glowColor: entry.glowColor }
          : {}),
        updatedAt:
          typeof entry.updatedAt === "string" ? entry.updatedAt : now,
      });
    }

    if (normalized.length >= 3) {
      return {
        items: normalized.map((t) => t.text),
        textItems: normalized,
      };
    }
  }

  const strings =
    Array.isArray(rawStrings) && rawStrings.length >= 3
      ? rawStrings.slice(0, 10).map((item) => cleanString(item, "", 200))
      : [...fallbackStrings];

  return {
    items: strings,
    textItems: buildTextItemsFromStrings(strings),
  };
}

export function normalizeAlertOverlayConfig(
  eventType: OverlayEventType,
  rawInput: unknown
): OverlayConfig {
  const base = structuredClone(DEFAULT_OVERLAY_CONFIGS[eventType]);
  const raw = isPlainObject(rawInput) ? rawInput : {};
  const rawText = isPlainObject(raw.text) ? raw.text : {};
  const rawTypo = isPlainObject(raw.typography) ? raw.typography : {};
  const rawBg = isPlainObject(raw.background) ? raw.background : {};
  const rawAnim = isPlainObject(raw.animation) ? raw.animation : {};
  const rawSound = isPlainObject(raw.sound) ? raw.sound : {};

  return {
    id: cleanString(raw.id, base.id, 80),
    eventType,
    styleId: cleanString(raw.styleId, base.styleId, 80),
    enabled: typeof raw.enabled === "boolean" ? raw.enabled : base.enabled,
    text: {
      title: cleanString(rawText.title, base.text.title, 240),
      username: cleanString(rawText.username, base.text.username, 80),
    },
    typography: {
      fontFamily: cleanString(
        rawTypo.fontFamily,
        base.typography.fontFamily,
        60
      ),
      fontSize: clampNumber(rawTypo.fontSize, base.typography.fontSize, 12, 120),
      fontWeight: cleanString(
        rawTypo.fontWeight,
        base.typography.fontWeight,
        30
      ),
      color: cleanString(rawTypo.color, base.typography.color, 20),
    },
    background: {
      enabled:
        typeof rawBg.enabled === "boolean"
          ? rawBg.enabled
          : base.background.enabled,
      color: cleanString(rawBg.color, base.background.color, 20),
      opacity: clampNumber(rawBg.opacity, base.background.opacity, 0, 100),
    },
    position: cleanString(
      raw.position,
      base.position,
      40
    ) as OverlayConfig["position"],
    animation: {
      entrance: cleanString(
        rawAnim.entrance,
        base.animation.entrance,
        30
      ) as OverlayConfig["animation"]["entrance"],
      exit: cleanString(
        rawAnim.exit,
        base.animation.exit,
        30
      ) as OverlayConfig["animation"]["exit"],
      duration: clampNumber(rawAnim.duration, base.animation.duration, 1, 15),
    },
    sound: {
      enabled:
        typeof rawSound.enabled === "boolean"
          ? rawSound.enabled
          : base.sound.enabled,
      volume: clampNumber(rawSound.volume, base.sound.volume, 0, 100),
      file: cleanString(
        rawSound.file,
        base.sound.file ?? "Default Chime.wav",
        100
      ),
    },
    ...(eventType === "comment"
      ? {
          maxComments: raw.maxComments === 10 ? 10 : 5,
          showTimestamp:
            typeof raw.showTimestamp === "boolean" ? raw.showTimestamp : true,
        }
      : {}),
  };
}

export function normalizeRunningTextConfig(
  rawInput: unknown,
  idOverride?: string
): RunningTextConfig {
  const base = structuredClone(DEFAULT_RUNNING_TEXT_CONFIG);
  const raw = isPlainObject(rawInput) ? rawInput : {};
  const rawSep = isPlainObject(raw.separator) ? raw.separator : {};
  const rawAnim = isPlainObject(raw.animation) ? raw.animation : {};
  const rawTypo = isPlainObject(raw.typography) ? raw.typography : {};
  const rawFx = isPlainObject(raw.effects) ? raw.effects : {};
  const rawBg = isPlainObject(raw.background) ? raw.background : {};
  const rawLayout = isPlainObject(raw.layout) ? raw.layout : {};

  const { items, textItems } = normalizeTextItemsList(
    raw.textItems,
    raw.items,
    base.items
  );

  return {
    id: idOverride || cleanString(raw.id, base.id, 80),
    type: "running-text",
    items,
    textItems,
    separator: {
      value: cleanString(rawSep.value, base.separator.value, 16),
      color: cleanString(rawSep.color, base.separator.color, 20),
      size: clampNumber(rawSep.size, base.separator.size, 8, 80),
      spacing: clampNumber(rawSep.spacing, base.separator.spacing, 0, 120),
      animation:
        rawSep.animation === "pulse" || rawSep.animation === "glow"
          ? rawSep.animation
          : "static",
    },
    animation: {
      speed: clampNumber(rawAnim.speed, base.animation.speed, 10, 120),
      direction: rawAnim.direction === "right" ? "right" : "left",
      infiniteLoop:
        typeof rawAnim.infiniteLoop === "boolean"
          ? rawAnim.infiniteLoop
          : base.animation.infiniteLoop,
    },
    typography: {
      fontFamily: cleanString(
        rawTypo.fontFamily,
        base.typography.fontFamily,
        40
      ),
      fontSize: clampNumber(rawTypo.fontSize, base.typography.fontSize, 12, 140),
      fontWeight: clampNumber(
        rawTypo.fontWeight,
        base.typography.fontWeight,
        100,
        900
      ),
      letterSpacing: clampNumber(
        rawTypo.letterSpacing,
        base.typography.letterSpacing,
        -4,
        20
      ),
      color: cleanString(rawTypo.color, base.typography.color, 20),
      opacity: clampNumber(rawTypo.opacity, base.typography.opacity, 0, 100),
    },
    effects: {
      shadowEnabled:
        typeof rawFx.shadowEnabled === "boolean"
          ? rawFx.shadowEnabled
          : base.effects.shadowEnabled,
      shadowColor: cleanString(
        rawFx.shadowColor,
        base.effects.shadowColor,
        20
      ),
      shadowBlur: clampNumber(rawFx.shadowBlur, base.effects.shadowBlur, 0, 30),
      shadowOffsetX: clampNumber(
        rawFx.shadowOffsetX,
        base.effects.shadowOffsetX,
        -30,
        30
      ),
      shadowOffsetY: clampNumber(
        rawFx.shadowOffsetY,
        base.effects.shadowOffsetY,
        -30,
        30
      ),
      glowEnabled:
        typeof rawFx.glowEnabled === "boolean"
          ? rawFx.glowEnabled
          : base.effects.glowEnabled,
      glowColor: cleanString(rawFx.glowColor, base.effects.glowColor, 20),
      glowIntensity: clampNumber(
        rawFx.glowIntensity,
        base.effects.glowIntensity,
        0,
        100
      ),
    },
    background: {
      type:
        rawBg.type === "solid" || rawBg.type === "gradient"
          ? rawBg.type
          : "transparent",
      color: cleanString(
        rawBg.color,
        base.background.color ?? "#090A0F",
        20
      ),
      color2: cleanString(
        rawBg.color2,
        base.background.color2 ?? "#1B1638",
        20
      ),
      opacity: clampNumber(rawBg.opacity, base.background.opacity, 0, 100),
    },
    layout: {
      position:
        rawLayout.position === "top" ||
        rawLayout.position === "center" ||
        rawLayout.position === "bottom" ||
        rawLayout.position === "custom"
          ? rawLayout.position
          : base.layout.position,
      customY: clampNumber(
        rawLayout.customY,
        base.layout.customY ?? 80,
        0,
        100
      ),
      width: clampNumber(rawLayout.width, base.layout.width, 10, 100),
      verticalPadding: clampNumber(
        rawLayout.verticalPadding,
        base.layout.verticalPadding,
        0,
        80
      ),
      horizontalPadding: clampNumber(
        rawLayout.horizontalPadding,
        base.layout.horizontalPadding,
        0,
        120
      ),
    },
  };
}

export function normalizeVerticalCarouselConfig(
  rawInput: unknown,
  idOverride?: string
): VerticalTextCarouselConfig {
  const base = structuredClone(DEFAULT_VERTICAL_CAROUSEL_CONFIG);
  const raw = isPlainObject(rawInput) ? rawInput : {};
  const rawAnim = isPlainObject(raw.animation) ? raw.animation : {};
  const rawTypo = isPlainObject(raw.typography) ? raw.typography : {};
  const rawColors = isPlainObject(raw.colors) ? raw.colors : {};
  const rawFx = isPlainObject(raw.effects) ? raw.effects : {};
  const rawBg = isPlainObject(raw.background) ? raw.background : {};

  const { items, textItems } = normalizeTextItemsList(
    raw.textItems,
    raw.items,
    base.items
  );

  return {
    id: idOverride || cleanString(raw.id, base.id, 80),
    type: "vertical-text-carousel",
    items,
    textItems,
    animation: {
      interval: clampNumber(rawAnim.interval, base.animation.interval, 1, 10),
      transitionDuration: clampNumber(
        rawAnim.transitionDuration,
        base.animation.transitionDuration,
        0.1,
        2
      ),
      direction:
        rawAnim.direction === "down" || rawAnim.direction === "alternate"
          ? rawAnim.direction
          : "up",
      infiniteLoop:
        typeof rawAnim.infiniteLoop === "boolean"
          ? rawAnim.infiniteLoop
          : base.animation.infiniteLoop,
      pauseOnHover:
        typeof rawAnim.pauseOnHover === "boolean"
          ? rawAnim.pauseOnHover
          : base.animation.pauseOnHover,
    },
    typography: {
      fontFamily: cleanString(
        rawTypo.fontFamily,
        base.typography.fontFamily,
        40
      ),
      fontSize: clampNumber(rawTypo.fontSize, base.typography.fontSize, 16, 140),
      fontWeight: clampNumber(
        rawTypo.fontWeight,
        base.typography.fontWeight,
        100,
        900
      ),
      alignment:
        rawTypo.alignment === "left" || rawTypo.alignment === "right"
          ? rawTypo.alignment
          : "center",
    },
    colors: {
      active: cleanString(rawColors.active, base.colors.active, 20),
      inactive: cleanString(rawColors.inactive, base.colors.inactive, 20),
      activeOpacity: clampNumber(
        rawColors.activeOpacity,
        base.colors.activeOpacity,
        0,
        100
      ),
      inactiveOpacity: clampNumber(
        rawColors.inactiveOpacity,
        base.colors.inactiveOpacity,
        0,
        100
      ),
    },
    effects: {
      blur: clampNumber(rawFx.blur, base.effects.blur, 0, 12),
      spacing: clampNumber(rawFx.spacing, base.effects.spacing, 0, 120),
      glowEnabled:
        typeof rawFx.glowEnabled === "boolean"
          ? rawFx.glowEnabled
          : base.effects.glowEnabled,
      glowColor: cleanString(rawFx.glowColor, base.effects.glowColor, 20),
      glowIntensity: clampNumber(
        rawFx.glowIntensity,
        base.effects.glowIntensity,
        0,
        100
      ),
    },
    background: {
      type:
        rawBg.type === "solid" || rawBg.type === "gradient"
          ? rawBg.type
          : "transparent",
      color: cleanString(
        rawBg.color,
        base.background.color ?? "#090A0F",
        20
      ),
      color2: cleanString(
        rawBg.color2,
        base.background.color2 ?? "#1B1638",
        20
      ),
      opacity: clampNumber(rawBg.opacity, base.background.opacity, 0, 100),
    },
  };
}

function createStarterInstances(): OverlayInstance[] {
  const now = new Date().toISOString();
  return [
    {
      id: "gift-8f31a2",
      type: "gift",
      name: "Gift Alert — Celebration",
      config: normalizeAlertOverlayConfig("gift", DEFAULT_OVERLAY_CONFIGS.gift) as unknown as Record<string, unknown>,
      enabled: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "follow-4c92e1",
      type: "follow",
      name: "Follow Alert — Neon",
      config: normalizeAlertOverlayConfig("follow", DEFAULT_OVERLAY_CONFIGS.follow) as unknown as Record<string, unknown>,
      enabled: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "rt-901a4b",
      type: "running-text",
      name: "Main Stream Ticker",
      config: normalizeRunningTextConfig(DEFAULT_RUNNING_TEXT_CONFIG, "rt-901a4b") as unknown as Record<string, unknown>,
      enabled: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "vtc-234d7e",
      type: "vertical-text-carousel",
      name: "Topic Rotation Carousel",
      config: normalizeVerticalCarouselConfig(DEFAULT_VERTICAL_CAROUSEL_CONFIG, "vtc-234d7e") as unknown as Record<string, unknown>,
      enabled: true,
      createdAt: now,
      updatedAt: now,
    },
  ];
}

function normalizeInstance(raw: unknown): OverlayInstance | null {
  if (!isPlainObject(raw)) return null;
  const type = raw.type;
  if (typeof type !== "string" || !VALID_INSTANCE_TYPES.has(type as OverlayInstanceType)) {
    return null;
  }
  const typed = type as OverlayInstanceType;
  const id = cleanString(raw.id, "", 80).trim();
  if (!id) return null;

  const now = new Date().toISOString();
  let normalizedConfig: Record<string, unknown>;
  if (typed === "running-text") {
    normalizedConfig = normalizeRunningTextConfig(raw.config, id) as unknown as Record<
      string,
      unknown
    >;
  } else if (typed === "vertical-text-carousel") {
    normalizedConfig = normalizeVerticalCarouselConfig(
      raw.config,
      id
    ) as unknown as Record<string, unknown>;
  } else {
    normalizedConfig = normalizeAlertOverlayConfig(
      typed,
      raw.config
    ) as unknown as Record<string, unknown>;
  }

  return {
    id,
    type: typed,
    name: cleanString(raw.name, `${typed} Overlay`, 120),
    config: normalizedConfig,
    enabled: typeof raw.enabled === "boolean" ? raw.enabled : true,
    createdAt: typeof raw.createdAt === "string" ? raw.createdAt : now,
    updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : now,
  };
}

export function createDefaultWorkspaceSnapshot(): WorkspaceSnapshot {
  const now = new Date().toISOString();
  const alertSettings = {
    follow: normalizeAlertOverlayConfig("follow", DEFAULT_OVERLAY_CONFIGS.follow),
    comment: normalizeAlertOverlayConfig("comment", DEFAULT_OVERLAY_CONFIGS.comment),
    gift: normalizeAlertOverlayConfig("gift", DEFAULT_OVERLAY_CONFIGS.gift),
    like: normalizeAlertOverlayConfig("like", DEFAULT_OVERLAY_CONFIGS.like),
    share: normalizeAlertOverlayConfig("share", DEFAULT_OVERLAY_CONFIGS.share),
    subscribe: normalizeAlertOverlayConfig(
      "subscribe",
      DEFAULT_OVERLAY_CONFIGS.subscribe
    ),
  };

  const styleSettings: PersistedStyleSettings = {
    selectedByEvent: {
      follow: alertSettings.follow.styleId,
      comment: alertSettings.comment.styleId,
      gift: alertSettings.gift.styleId,
      like: alertSettings.like.styleId,
      share: alertSettings.share.styleId,
      subscribe: alertSettings.subscribe.styleId,
    },
  };

  const instances = createStarterInstances();
  const runningText = normalizeRunningTextConfig(DEFAULT_RUNNING_TEXT_CONFIG);
  const verticalCarousel = normalizeVerticalCarouselConfig(
    DEFAULT_VERTICAL_CAROUSEL_CONFIG
  );

  const textElements = deriveTextElementsFromOverlays(
    instances,
    alertSettings,
    {}
  );

  return {
    schemaVersion: WORKSPACE_SCHEMA_VERSION,
    manifest: {
      schemaVersion: WORKSPACE_SCHEMA_VERSION,
      appVersion: APP_VERSION,
      createdAt: now,
      lastSavedAt: now,
      lastBackupAt: null,
      activeSessionDirty: false,
    },
    appSettings: {
      appName: INITIAL_SETTINGS.appName,
      theme: "Dark",
      localServerStatus: "online",
      localServerPort: INITIAL_SETTINGS.localServerPort,
      autoOpenBrowser: true,
      selectedPreviewOverlayId: "ovl-main-stream",
      lastVisitedRoute: "/",
    },
    overlaySettings: {
      instances,
      runningText,
      verticalCarousel,
      scenes: structuredClone(INITIAL_OVERLAYS),
    },
    alertSettings,
    textElements,
    styleSettings,
    eventSettings: {
      commentMaxCount: 5,
      commentShowTimestamp: true,
      defaultDurationSec: 5,
      defaultSoundVolume: 75,
    },
    connectionSettings: {
      lastTikTokUsername: null,
      autoReconnect: true,
    },
    editorState: {},
  };
}

function deriveTextElementsFromOverlays(
  instances: OverlayInstance[],
  alertSettings: PersistedAlertSettings,
  existingMap: PersistedTextElementsMap
): PersistedTextElementsMap {
  const now = new Date().toISOString();
  const next: PersistedTextElementsMap = { ...existingMap };

  for (const inst of instances) {
    if (inst.type === "running-text" || inst.type === "vertical-text-carousel") {
      const cfg = inst.config as Partial<RunningTextConfig | VerticalTextCarouselConfig>;
      const textItems = Array.isArray(cfg.textItems)
        ? cfg.textItems
        : buildTextItemsFromStrings(
            Array.isArray(cfg.items) ? cfg.items : [],
            undefined
          );
      next[inst.id] = textItems.map((item, idx) => ({
        id: item.id,
        scopeId: inst.id,
        scopeType: inst.type,
        order: idx,
        text: item.text,
        format: {
          fontFamily: item.fontFamily ?? cfg.typography?.fontFamily,
          fontSize: item.fontSize ?? cfg.typography?.fontSize,
          fontWeight: item.fontWeight ?? cfg.typography?.fontWeight,
          color: item.color,
          opacity: item.opacity,
          shadowEnabled: item.shadowEnabled,
          glowEnabled: item.glowEnabled,
          glowColor: item.glowColor,
        },
        position: {
          x: item.positionX ?? 0,
          y: item.positionY ?? 0,
        },
        createdAt: existingMap[inst.id]?.find((e) => e.id === item.id)?.createdAt ?? now,
        updatedAt: item.updatedAt ?? now,
      }));
    } else {
      const alertCfg = normalizeAlertOverlayConfig(inst.type, inst.config);
      next[inst.id] = [
        {
          id: `${inst.id}:title`,
          scopeId: inst.id,
          scopeType: inst.type,
          order: 0,
          text: alertCfg.text.title,
          format: {
            fontFamily: alertCfg.typography.fontFamily,
            fontSize: alertCfg.typography.fontSize,
            fontWeight: alertCfg.typography.fontWeight,
            color: alertCfg.typography.color,
          },
          position: { anchor: alertCfg.position },
          createdAt:
            existingMap[inst.id]?.find((e) => e.id === `${inst.id}:title`)
              ?.createdAt ?? now,
          updatedAt: inst.updatedAt || now,
        },
        {
          id: `${inst.id}:username`,
          scopeId: inst.id,
          scopeType: inst.type,
          order: 1,
          text: alertCfg.text.username,
          format: {
            fontFamily: alertCfg.typography.fontFamily,
            fontSize: alertCfg.typography.fontSize,
            fontWeight: alertCfg.typography.fontWeight,
            color: alertCfg.typography.color,
          },
          position: { anchor: alertCfg.position },
          createdAt:
            existingMap[inst.id]?.find((e) => e.id === `${inst.id}:username`)
              ?.createdAt ?? now,
          updatedAt: inst.updatedAt || now,
        },
      ];
    }
  }

  for (const eventType of EVENT_TYPES) {
    const scopeKey = `alert:${eventType}`;
    const cfg = alertSettings[eventType];
    next[scopeKey] = [
      {
        id: `${scopeKey}:title`,
        scopeId: scopeKey,
        scopeType: eventType,
        order: 0,
        text: cfg.text.title,
        format: {
          fontFamily: cfg.typography.fontFamily,
          fontSize: cfg.typography.fontSize,
          fontWeight: cfg.typography.fontWeight,
          color: cfg.typography.color,
        },
        position: { anchor: cfg.position },
        createdAt:
          existingMap[scopeKey]?.find((e) => e.id === `${scopeKey}:title`)
            ?.createdAt ?? now,
        updatedAt: now,
      },
      {
        id: `${scopeKey}:username`,
        scopeId: scopeKey,
        scopeType: eventType,
        order: 1,
        text: cfg.text.username,
        format: {
          fontFamily: cfg.typography.fontFamily,
          fontSize: cfg.typography.fontSize,
          fontWeight: cfg.typography.fontWeight,
          color: cfg.typography.color,
        },
        position: { anchor: cfg.position },
        createdAt:
          existingMap[scopeKey]?.find((e) => e.id === `${scopeKey}:username`)
            ?.createdAt ?? now,
        updatedAt: now,
      },
    ];
  }

  return next;
}

export class OmsWorkspaceStore {
  public readonly paths: OmsUserDataPaths;
  private snapshot: WorkspaceSnapshot;
  private recoveredFromBackup = false;
  private lastAutoBackupAtMs = 0;

  constructor(appRoot: string) {
    this.paths = resolveOmsUserDataPaths(appRoot);
    this.snapshot = this.loadOrRecoverWorkspace();
  }

  private atomicWriteJson(targetPath: string, data: unknown): void {
    const resolvedBase = path.resolve(this.paths.workspaceDir);
    const resolvedTarget = path.resolve(targetPath);
    if (!resolvedTarget.startsWith(resolvedBase + path.sep)) {
      throw new Error("Refusing to write outside workspace directory.");
    }

    fs.mkdirSync(path.dirname(resolvedTarget), { recursive: true });

    if (fs.existsSync(resolvedTarget)) {
      try {
        const existingRaw = fs.readFileSync(resolvedTarget, "utf8");
        JSON.parse(existingRaw);
        const bakPath = `${resolvedTarget}.bak`;
        const bakTmp = `${bakPath}.tmp.${process.pid}.${crypto.randomUUID().slice(0, 6)}`;
        fs.writeFileSync(bakTmp, existingRaw, "utf8");
        fs.renameSync(bakTmp, bakPath);
      } catch {
        // Never overwrite a valid .bak with corrupted primary content
      }
    }

    const encoded = JSON.stringify(data, null, 2) + "\n";
    const tmpPath = `${resolvedTarget}.tmp.${process.pid}.${crypto.randomUUID().slice(0, 6)}`;
    fs.writeFileSync(tmpPath, encoded, "utf8");
    fs.renameSync(tmpPath, resolvedTarget);
  }

  private readJsonWithFallback<T>(
    filePath: string,
    validator: (raw: unknown) => T | null
  ): { value: T | null; usedFallback: boolean } {
    for (const candidate of [filePath, `${filePath}.bak`]) {
      try {
        if (!fs.existsSync(candidate)) continue;
        const rawText = fs.readFileSync(candidate, "utf8");
        if (!rawText.trim()) continue;
        const parsed = JSON.parse(rawText) as unknown;
        const validated = validator(parsed);
        if (validated !== null) {
          return {
            value: validated,
            usedFallback: candidate !== filePath,
          };
        }
      } catch {
        // Try backup candidate next
      }
    }
    return { value: null, usedFallback: false };
  }

  private validateSection(
    section: WorkspaceSectionKey,
    raw: unknown
  ): unknown | null {
    const defaults = createDefaultWorkspaceSnapshot();

    switch (section) {
      case "app-settings": {
        if (!isPlainObject(raw)) return null;
        const def = defaults.appSettings;
        const port =
          typeof raw.localServerPort === "number" &&
          Number.isInteger(raw.localServerPort) &&
          raw.localServerPort >= 1024 &&
          raw.localServerPort <= 65535
            ? raw.localServerPort
            : def.localServerPort;
        return {
          appName: cleanString(raw.appName, def.appName, 80) || def.appName,
          theme: "Dark",
          localServerStatus:
            raw.localServerStatus === "offline" ? "offline" : "online",
          localServerPort: port,
          autoOpenBrowser:
            typeof raw.autoOpenBrowser === "boolean"
              ? raw.autoOpenBrowser
              : def.autoOpenBrowser,
          selectedPreviewOverlayId: cleanString(
            raw.selectedPreviewOverlayId,
            def.selectedPreviewOverlayId,
            80
          ),
          lastVisitedRoute: cleanString(raw.lastVisitedRoute, "/", 160) || "/",
        } satisfies PersistedAppSettings;
      }

      case "overlay-settings": {
        if (!isPlainObject(raw)) return null;
        if (!Array.isArray(raw.instances)) return null;
        const instances: OverlayInstance[] = [];
        const seenIds = new Set<string>();
        for (const item of raw.instances) {
          const normalized = normalizeInstance(item);
          if (normalized && !seenIds.has(normalized.id)) {
            seenIds.add(normalized.id);
            instances.push(normalized);
          }
        }
        // Prevent accidental wipe with empty array if invalid
        if (raw.instances.length > 0 && instances.length === 0) {
          return null;
        }
        const scenes: Overlay[] = Array.isArray(raw.scenes)
          ? raw.scenes
              .filter(
                (s): s is Overlay =>
                  isPlainObject(s) &&
                  typeof s.id === "string" &&
                  typeof s.name === "string"
              )
              .slice(0, 100)
          : defaults.overlaySettings.scenes;

        return {
          instances,
          runningText: normalizeRunningTextConfig(raw.runningText),
          verticalCarousel: normalizeVerticalCarouselConfig(
            raw.verticalCarousel
          ),
          scenes,
        } satisfies PersistedOverlaySettings;
      }

      case "alert-settings": {
        if (!isPlainObject(raw)) return null;
        const result = {} as PersistedAlertSettings;
        let matchedCount = 0;
        for (const evType of EVENT_TYPES) {
          if (isPlainObject(raw[evType])) {
            matchedCount += 1;
          }
          result[evType] = normalizeAlertOverlayConfig(evType, raw[evType]);
        }
        if (matchedCount === 0 && Object.keys(raw).length > 0) {
          return null;
        }
        return result;
      }

      case "text-elements": {
        if (!isPlainObject(raw)) return null;
        const cleaned: PersistedTextElementsMap = {};
        for (const [scopeId, entries] of Object.entries(raw)) {
          if (!scopeId.trim() || !Array.isArray(entries)) continue;
          const validEntries: PersistedTextElement[] = [];
          for (let idx = 0; idx < entries.length; idx += 1) {
            const e = entries[idx];
            if (!isPlainObject(e) || typeof e.id !== "string" || !e.id.trim()) {
              continue;
            }
            const fmt = isPlainObject(e.format) ? e.format : {};
            const pos = isPlainObject(e.position) ? e.position : {};
            validEntries.push({
              id: e.id.trim().slice(0, 80),
              scopeId: cleanString(e.scopeId, scopeId, 80),
              scopeType: cleanString(
                e.scopeType,
                "running-text",
                40
              ) as PersistedTextElement["scopeType"],
              order:
                typeof e.order === "number" && Number.isFinite(e.order)
                  ? e.order
                  : idx,
              text: cleanString(e.text, "", 300),
              format: {
                ...(typeof fmt.fontFamily === "string"
                  ? { fontFamily: cleanString(fmt.fontFamily, "Inter", 48) }
                  : {}),
                ...(typeof fmt.fontSize === "number"
                  ? { fontSize: clampNumber(fmt.fontSize, 28, 12, 160) }
                  : {}),
                ...(fmt.fontWeight !== undefined
                  ? {
                      fontWeight:
                        typeof fmt.fontWeight === "number"
                          ? clampNumber(fmt.fontWeight, 700, 100, 900)
                          : cleanString(fmt.fontWeight, "Bold", 30),
                    }
                  : {}),
                ...(typeof fmt.color === "string"
                  ? { color: cleanString(fmt.color, "#FFFFFF", 20) }
                  : {}),
                ...(typeof fmt.opacity === "number"
                  ? { opacity: clampNumber(fmt.opacity, 100, 0, 100) }
                  : {}),
                ...(fmt.alignment === "left" ||
                fmt.alignment === "center" ||
                fmt.alignment === "right"
                  ? { alignment: fmt.alignment }
                  : {}),
                ...(typeof fmt.shadowEnabled === "boolean"
                  ? { shadowEnabled: fmt.shadowEnabled }
                  : {}),
                ...(typeof fmt.glowEnabled === "boolean"
                  ? { glowEnabled: fmt.glowEnabled }
                  : {}),
                ...(typeof fmt.glowColor === "string"
                  ? { glowColor: cleanString(fmt.glowColor, "#7C5CFF", 20) }
                  : {}),
              },
              position: {
                ...(typeof pos.x === "number"
                  ? { x: clampNumber(pos.x, 0, -500, 500) }
                  : {}),
                ...(typeof pos.y === "number"
                  ? { y: clampNumber(pos.y, 0, -500, 500) }
                  : {}),
                ...(typeof pos.anchor === "string"
                  ? { anchor: cleanString(pos.anchor, "Bottom Center", 40) }
                  : {}),
              },
              createdAt:
                typeof e.createdAt === "string"
                  ? e.createdAt
                  : new Date().toISOString(),
              updatedAt:
                typeof e.updatedAt === "string"
                  ? e.updatedAt
                  : new Date().toISOString(),
            });
          }
          cleaned[scopeId] = validEntries;
        }
        return cleaned;
      }

      case "style-settings": {
        if (!isPlainObject(raw)) return null;
        const selected = isPlainObject(raw.selectedByEvent)
          ? raw.selectedByEvent
          : {};
        const result: PersistedStyleSettings = {
          selectedByEvent: { ...defaults.styleSettings.selectedByEvent },
        };
        for (const evType of EVENT_TYPES) {
          if (typeof selected[evType] === "string" && selected[evType].trim()) {
            result.selectedByEvent[evType] = cleanString(
              selected[evType],
              result.selectedByEvent[evType],
              80
            );
          }
        }
        return result;
      }

      case "event-settings": {
        if (!isPlainObject(raw)) return null;
        return {
          commentMaxCount: raw.commentMaxCount === 10 ? 10 : 5,
          commentShowTimestamp:
            typeof raw.commentShowTimestamp === "boolean"
              ? raw.commentShowTimestamp
              : true,
          defaultDurationSec: clampNumber(raw.defaultDurationSec, 5, 1, 15),
          defaultSoundVolume: clampNumber(raw.defaultSoundVolume, 75, 0, 100),
        } satisfies PersistedEventSettings;
      }

      case "connection-settings": {
        if (!isPlainObject(raw)) return null;
        const rawUser =
          typeof raw.lastTikTokUsername === "string"
            ? raw.lastTikTokUsername.trim().replace(/^@+/, "").slice(0, 64)
            : null;
        return {
          lastTikTokUsername: rawUser || null,
          autoReconnect:
            typeof raw.autoReconnect === "boolean" ? raw.autoReconnect : true,
        } satisfies PersistedConnectionSettings;
      }

      case "editor-state": {
        if (!isPlainObject(raw)) return null;
        const out: PersistedEditorStateMap = {};
        for (const [key, val] of Object.entries(raw)) {
          if (!SAFE_KEY_REGEX.test(key) || !isPlainObject(val)) continue;
          out[key] = {
            editorKey: key,
            ...(typeof val.activeInstanceId === "string" &&
            val.activeInstanceId.trim()
              ? { activeInstanceId: val.activeInstanceId.trim().slice(0, 80) }
              : {}),
            ...(typeof val.activeTab === "string" && val.activeTab.trim()
              ? { activeTab: val.activeTab.trim().slice(0, 40) }
              : {}),
            ...(typeof val.isCustomizerOpen === "boolean"
              ? { isCustomizerOpen: val.isCustomizerOpen }
              : {}),
            ...(typeof val.isPlaying === "boolean"
              ? { isPlaying: val.isPlaying }
              : {}),
            updatedAt:
              typeof val.updatedAt === "string"
                ? val.updatedAt
                : new Date().toISOString(),
          };
        }
        return out;
      }
    }
  }

  private migrateSnapshot(raw: unknown): WorkspaceSnapshot {
    const defaults = createDefaultWorkspaceSnapshot();
    if (!isPlainObject(raw)) return defaults;

    const appSettings =
      (this.validateSection(
        "app-settings",
        raw.appSettings
      ) as PersistedAppSettings | null) ?? defaults.appSettings;
    const overlaySettings =
      (this.validateSection(
        "overlay-settings",
        raw.overlaySettings
      ) as PersistedOverlaySettings | null) ?? defaults.overlaySettings;
    const alertSettings =
      (this.validateSection(
        "alert-settings",
        raw.alertSettings
      ) as PersistedAlertSettings | null) ?? defaults.alertSettings;
    const styleSettings =
      (this.validateSection(
        "style-settings",
        raw.styleSettings
      ) as PersistedStyleSettings | null) ?? defaults.styleSettings;
    const eventSettings =
      (this.validateSection(
        "event-settings",
        raw.eventSettings
      ) as PersistedEventSettings | null) ?? defaults.eventSettings;
    const connectionSettings =
      (this.validateSection(
        "connection-settings",
        raw.connectionSettings
      ) as PersistedConnectionSettings | null) ?? defaults.connectionSettings;
    const editorState =
      (this.validateSection(
        "editor-state",
        raw.editorState
      ) as PersistedEditorStateMap | null) ?? defaults.editorState;
    const existingTextElements =
      (this.validateSection(
        "text-elements",
        raw.textElements
      ) as PersistedTextElementsMap | null) ?? {};

    const mergedTextElements = deriveTextElementsFromOverlays(
      overlaySettings.instances,
      alertSettings,
      existingTextElements
    );

    const rawManifest = isPlainObject(raw.manifest) ? raw.manifest : {};
    const now = new Date().toISOString();

    return {
      schemaVersion: WORKSPACE_SCHEMA_VERSION,
      manifest: {
        schemaVersion: WORKSPACE_SCHEMA_VERSION,
        appVersion: APP_VERSION,
        createdAt:
          typeof rawManifest.createdAt === "string"
            ? rawManifest.createdAt
            : defaults.manifest.createdAt,
        lastSavedAt:
          typeof rawManifest.lastSavedAt === "string"
            ? rawManifest.lastSavedAt
            : now,
        lastBackupAt:
          typeof rawManifest.lastBackupAt === "string"
            ? rawManifest.lastBackupAt
            : null,
        activeSessionDirty: Boolean(rawManifest.activeSessionDirty),
      },
      appSettings,
      overlaySettings,
      alertSettings,
      textElements: mergedTextElements,
      styleSettings,
      eventSettings,
      connectionSettings,
      editorState,
    };
  }

  private loadOrRecoverWorkspace(): WorkspaceSnapshot {
    const defaults = createDefaultWorkspaceSnapshot();
    const manifestPath = path.join(this.paths.workspaceDir, "manifest.json");
    const hasExistingFiles =
      fs.existsSync(manifestPath) ||
      Object.values(SECTION_FILES).some((file) =>
        fs.existsSync(path.join(this.paths.workspaceDir, file))
      );

    if (!hasExistingFiles) {
      this.writeAllSections(defaults);
      return defaults;
    }

    let usedFallback = false;

    const readManifest = this.readJsonWithFallback<WorkspaceManifest>(
      manifestPath,
      (raw) => {
        if (!isPlainObject(raw)) return null;
        return {
          schemaVersion:
            typeof raw.schemaVersion === "number"
              ? raw.schemaVersion
              : WORKSPACE_SCHEMA_VERSION,
          appVersion: cleanString(raw.appVersion, APP_VERSION, 30),
          createdAt: cleanString(
            raw.createdAt,
            defaults.manifest.createdAt,
            60
          ),
          lastSavedAt: cleanString(
            raw.lastSavedAt,
            defaults.manifest.lastSavedAt,
            60
          ),
          lastBackupAt:
            typeof raw.lastBackupAt === "string" ? raw.lastBackupAt : null,
          activeSessionDirty: Boolean(raw.activeSessionDirty),
        };
      }
    );
    if (readManifest.usedFallback) usedFallback = true;

    const loadSec = <T>(key: WorkspaceSectionKey, fallback: T): T => {
      const target = path.join(this.paths.workspaceDir, SECTION_FILES[key]);
      const res = this.readJsonWithFallback<T>(
        target,
        (raw) => this.validateSection(key, raw) as T | null
      );
      if (res.usedFallback) usedFallback = true;
      if (res.value !== null) return res.value;

      // Try latest valid full backup file if primary & .bak failed
      const recovered = this.tryLoadLatestValidBackup();
      if (recovered) {
        usedFallback = true;
        const map: Record<WorkspaceSectionKey, unknown> = {
          "app-settings": recovered.appSettings,
          "overlay-settings": recovered.overlaySettings,
          "alert-settings": recovered.alertSettings,
          "text-elements": recovered.textElements,
          "style-settings": recovered.styleSettings,
          "event-settings": recovered.eventSettings,
          "connection-settings": recovered.connectionSettings,
          "editor-state": recovered.editorState,
        };
        if (map[key] !== undefined) {
          return map[key] as T;
        }
      }
      return fallback;
    };

    const appSettings = loadSec("app-settings", defaults.appSettings);
    const overlaySettings = loadSec(
      "overlay-settings",
      defaults.overlaySettings
    );
    const alertSettings = loadSec("alert-settings", defaults.alertSettings);
    const textElements = loadSec("text-elements", defaults.textElements);
    const styleSettings = loadSec("style-settings", defaults.styleSettings);
    const eventSettings = loadSec("event-settings", defaults.eventSettings);
    const connectionSettings = loadSec(
      "connection-settings",
      defaults.connectionSettings
    );
    const editorState = loadSec("editor-state", defaults.editorState);

    const hydrated = this.migrateSnapshot({
      schemaVersion: readManifest.value?.schemaVersion ?? 1,
      manifest: readManifest.value ?? defaults.manifest,
      appSettings,
      overlaySettings,
      alertSettings,
      textElements,
      styleSettings,
      eventSettings,
      connectionSettings,
      editorState,
    });

    this.recoveredFromBackup = usedFallback;

    // Ensure all domain files exist & are schema-migrated cleanly
    this.writeAllSections(hydrated);
    return hydrated;
  }

  private tryLoadLatestValidBackup(): WorkspaceSnapshot | null {
    const backups = this.listBackups();
    for (const info of backups) {
      try {
        const filePath = this.resolveSafeBackupFile(info.filename);
        const parsed = JSON.parse(fs.readFileSync(filePath, "utf8")) as unknown;
        if (isPlainObject(parsed) && isPlainObject(parsed.workspace)) {
          return this.migrateSnapshot(parsed.workspace);
        }
        if (isPlainObject(parsed) && isPlainObject(parsed.overlaySettings)) {
          return this.migrateSnapshot(parsed);
        }
      } catch {
        // Try older backup
      }
    }
    return null;
  }

  private writeAllSections(snapshot: WorkspaceSnapshot): void {
    this.atomicWriteJson(
      path.join(this.paths.workspaceDir, "manifest.json"),
      snapshot.manifest
    );
    this.atomicWriteJson(
      path.join(this.paths.workspaceDir, SECTION_FILES["app-settings"]),
      snapshot.appSettings
    );
    this.atomicWriteJson(
      path.join(this.paths.workspaceDir, SECTION_FILES["overlay-settings"]),
      snapshot.overlaySettings
    );
    this.atomicWriteJson(
      path.join(this.paths.workspaceDir, SECTION_FILES["alert-settings"]),
      snapshot.alertSettings
    );
    this.atomicWriteJson(
      path.join(this.paths.workspaceDir, SECTION_FILES["text-elements"]),
      snapshot.textElements
    );
    this.atomicWriteJson(
      path.join(this.paths.workspaceDir, SECTION_FILES["style-settings"]),
      snapshot.styleSettings
    );
    this.atomicWriteJson(
      path.join(this.paths.workspaceDir, SECTION_FILES["event-settings"]),
      snapshot.eventSettings
    );
    this.atomicWriteJson(
      path.join(this.paths.workspaceDir, SECTION_FILES["connection-settings"]),
      snapshot.connectionSettings
    );
    this.atomicWriteJson(
      path.join(this.paths.workspaceDir, SECTION_FILES["editor-state"]),
      snapshot.editorState
    );
  }

  private resolveSafeDraftFile(editorKey: string): string {
    const normalized = editorKey.trim();
    if (!SAFE_KEY_REGEX.test(normalized)) {
      throw new Error("Invalid draft editor key.");
    }
    const safeName = normalized.replace(/[^a-zA-Z0-9._-]/g, "_");
    const baseDir = path.resolve(this.paths.draftsDir);
    const resolved = path.resolve(baseDir, `${safeName}.json`);
    if (!resolved.startsWith(baseDir + path.sep)) {
      throw new Error("Invalid draft path.");
    }
    return resolved;
  }

  private resolveSafeBackupFile(filenameOrId: string): string {
    const clean = filenameOrId.trim().replace(/\.json$/i, "");
    if (!SAFE_BACKUP_ID_REGEX.test(clean)) {
      throw new Error("Invalid backup identifier.");
    }
    const baseDir = path.resolve(this.paths.backupsDir);
    const resolved = path.resolve(baseDir, `${clean}.json`);
    if (!resolved.startsWith(baseDir + path.sep)) {
      throw new Error("Invalid backup file path.");
    }
    return resolved;
  }

  getSnapshot(): WorkspaceSnapshot {
    return structuredClone(this.snapshot);
  }

  getHydrationPayload(migratedFromLegacy = false): WorkspaceHydrationResponse {
    return {
      workspace: this.getSnapshot(),
      storageInfo: {
        userDataDir: this.paths.userDataDir,
        workspaceDir: this.paths.workspaceDir,
        stylesDir: this.paths.stylesDir,
        configPath: path.join(this.paths.configDir, "oms.config.json"),
        schemaVersion: WORKSPACE_SCHEMA_VERSION,
        lastSavedAt: this.snapshot.manifest.lastSavedAt,
        migratedFromLegacy,
        recoveredFromBackup: this.recoveredFromBackup,
      },
      recoverableDrafts: this.getRecoverableDrafts(),
      backups: this.listBackups(),
    };
  }

  updateSection(section: WorkspaceSectionKey, rawPayload: unknown): WorkspaceSnapshot {
    const validated = this.validateSection(section, rawPayload);
    if (validated === null) {
      throw new Error(`Invalid or empty payload for section "${section}".`);
    }

    const now = new Date().toISOString();
    switch (section) {
      case "app-settings":
        this.snapshot.appSettings = validated as PersistedAppSettings;
        break;
      case "overlay-settings":
        this.snapshot.overlaySettings = validated as PersistedOverlaySettings;
        this.snapshot.textElements = deriveTextElementsFromOverlays(
          this.snapshot.overlaySettings.instances,
          this.snapshot.alertSettings,
          this.snapshot.textElements
        );
        this.atomicWriteJson(
          path.join(this.paths.workspaceDir, SECTION_FILES["text-elements"]),
          this.snapshot.textElements
        );
        break;
      case "alert-settings":
        this.snapshot.alertSettings = validated as PersistedAlertSettings;
        this.snapshot.textElements = deriveTextElementsFromOverlays(
          this.snapshot.overlaySettings.instances,
          this.snapshot.alertSettings,
          this.snapshot.textElements
        );
        this.atomicWriteJson(
          path.join(this.paths.workspaceDir, SECTION_FILES["text-elements"]),
          this.snapshot.textElements
        );
        break;
      case "text-elements":
        this.snapshot.textElements = validated as PersistedTextElementsMap;
        break;
      case "style-settings":
        this.snapshot.styleSettings = validated as PersistedStyleSettings;
        break;
      case "event-settings":
        this.snapshot.eventSettings = validated as PersistedEventSettings;
        break;
      case "connection-settings":
        this.snapshot.connectionSettings =
          validated as PersistedConnectionSettings;
        break;
      case "editor-state":
        this.snapshot.editorState = validated as PersistedEditorStateMap;
        break;
    }

    this.snapshot.manifest = {
      ...this.snapshot.manifest,
      schemaVersion: WORKSPACE_SCHEMA_VERSION,
      lastSavedAt: now,
      activeSessionDirty: false,
    };

    this.atomicWriteJson(
      path.join(this.paths.workspaceDir, SECTION_FILES[section]),
      validated
    );
    this.atomicWriteJson(
      path.join(this.paths.workspaceDir, "manifest.json"),
      this.snapshot.manifest
    );

    this.maybeRunAutoBackup();
    return this.getSnapshot();
  }

  flushBatch(rawSections: unknown): WorkspaceSnapshot {
    if (!isPlainObject(rawSections)) {
      throw new Error("Expected sections object in batch flush.");
    }

    const keys: WorkspaceSectionKey[] = [
      "app-settings",
      "overlay-settings",
      "alert-settings",
      "text-elements",
      "style-settings",
      "event-settings",
      "connection-settings",
      "editor-state",
    ];

    for (const key of keys) {
      if (rawSections[key] !== undefined) {
        this.updateSection(key, rawSections[key]);
      }
    }

    return this.getSnapshot();
  }

  saveDraft(editorKey: string, rawPayload: unknown): WorkspaceDraftEntry {
    if (!isPlainObject(rawPayload)) {
      throw new Error("Draft payload must be a JSON object.");
    }
    const serialized = JSON.stringify(rawPayload);
    if (serialized.length > 512 * 1024) {
      throw new Error("Draft payload exceeds safety limit.");
    }

    const draftPath = this.resolveSafeDraftFile(editorKey);
    const entry: WorkspaceDraftEntry = {
      editorKey: editorKey.trim(),
      schemaVersion: WORKSPACE_SCHEMA_VERSION,
      dirty: true,
      savedAt: new Date().toISOString(),
      payload: rawPayload,
    };

    this.atomicWriteJson(draftPath, entry);
    return entry;
  }

  clearDraft(editorKey: string): void {
    try {
      const draftPath = this.resolveSafeDraftFile(editorKey);
      if (fs.existsSync(draftPath)) {
        fs.unlinkSync(draftPath);
      }
      const bakPath = `${draftPath}.bak`;
      if (fs.existsSync(bakPath)) {
        fs.unlinkSync(bakPath);
      }
    } catch {
      // Ignore invalid or missing draft cleanup
    }
  }

  getRecoverableDrafts(): WorkspaceDraftEntry[] {
    let entries: string[] = [];
    try {
      entries = fs
        .readdirSync(this.paths.draftsDir)
        .filter((f) => f.endsWith(".json"));
    } catch {
      return [];
    }

    const drafts: WorkspaceDraftEntry[] = [];
    for (const filename of entries) {
      const baseDir = path.resolve(this.paths.draftsDir);
      const resolved = path.resolve(baseDir, filename);
      if (!resolved.startsWith(baseDir + path.sep)) continue;
      try {
        const parsed = JSON.parse(
          fs.readFileSync(resolved, "utf8")
        ) as unknown;
        if (
          isPlainObject(parsed) &&
          typeof parsed.editorKey === "string" &&
          parsed.dirty === true &&
          isPlainObject(parsed.payload)
        ) {
          drafts.push({
            editorKey: parsed.editorKey,
            schemaVersion:
              typeof parsed.schemaVersion === "number"
                ? parsed.schemaVersion
                : WORKSPACE_SCHEMA_VERSION,
            dirty: true,
            savedAt:
              typeof parsed.savedAt === "string"
                ? parsed.savedAt
                : new Date().toISOString(),
            payload: parsed.payload,
          });
        }
      } catch {
        // Ignore malformed draft file
      }
    }

    return drafts.sort((a, b) => b.savedAt.localeCompare(a.savedAt));
  }

  private maybeRunAutoBackup(): void {
    const nowMs = Date.now();
    if (nowMs - this.lastAutoBackupAtMs < AUTO_BACKUP_MIN_INTERVAL_MS) {
      return;
    }
    this.lastAutoBackupAtMs = nowMs;
    try {
      this.createBackup("auto");
    } catch {
      // Non-fatal if background auto-backup fails
    }
  }

  createBackup(
    reason: WorkspaceBackupInfo["reason"] = "manual"
  ): WorkspaceBackupInfo {
    const now = new Date();
    const stamp = now
      .toISOString()
      .replace(/[:.]/g, "-")
      .replace("T", "_")
      .replace("Z", "");
    const suffix = crypto.randomUUID().slice(0, 4);
    const id = `oms-backup-${stamp}-${reason}-${suffix}`;
    const filename = `${id}.json`;
    const targetPath = this.resolveSafeBackupFile(filename);

    const envelope = {
      format: "oms-workspace-backup/1.0",
      schemaVersion: WORKSPACE_SCHEMA_VERSION,
      createdAt: now.toISOString(),
      reason,
      workspace: this.getSnapshot(),
    };

    this.atomicWriteJson(targetPath, envelope);
    const stats = fs.statSync(targetPath);

    this.snapshot.manifest.lastBackupAt = now.toISOString();
    this.atomicWriteJson(
      path.join(this.paths.workspaceDir, "manifest.json"),
      this.snapshot.manifest
    );

    this.pruneOldBackups();

    return {
      id,
      filename,
      createdAt: now.toISOString(),
      reason,
      sizeBytes: stats.size,
      schemaVersion: WORKSPACE_SCHEMA_VERSION,
    };
  }

  private pruneOldBackups(): void {
    const list = this.listBackups();
    if (list.length <= MAX_BACKUPS) return;
    for (const stale of list.slice(MAX_BACKUPS)) {
      try {
        const target = this.resolveSafeBackupFile(stale.filename);
        if (fs.existsSync(target)) fs.unlinkSync(target);
        if (fs.existsSync(`${target}.bak`)) fs.unlinkSync(`${target}.bak`);
      } catch {
        // Ignore prune failure
      }
    }
  }

  listBackups(): WorkspaceBackupInfo[] {
    let files: string[] = [];
    try {
      files = fs
        .readdirSync(this.paths.backupsDir)
        .filter((f) => f.endsWith(".json"));
    } catch {
      return [];
    }

    const items: WorkspaceBackupInfo[] = [];
    for (const filename of files) {
      const baseDir = path.resolve(this.paths.backupsDir);
      const resolved = path.resolve(baseDir, filename);
      if (!resolved.startsWith(baseDir + path.sep)) continue;
      try {
        const stat = fs.statSync(resolved);
        const raw = JSON.parse(fs.readFileSync(resolved, "utf8")) as unknown;
        if (!isPlainObject(raw)) continue;
        const reason =
          raw.reason === "auto" ||
          raw.reason === "manual" ||
          raw.reason === "pre-restore" ||
          raw.reason === "shutdown"
            ? raw.reason
            : "manual";
        items.push({
          id: filename.replace(/\.json$/i, ""),
          filename,
          createdAt:
            typeof raw.createdAt === "string"
              ? raw.createdAt
              : stat.mtime.toISOString(),
          reason,
          sizeBytes: stat.size,
          schemaVersion:
            typeof raw.schemaVersion === "number"
              ? raw.schemaVersion
              : WORKSPACE_SCHEMA_VERSION,
        });
      } catch {
        // Ignore corrupt backup entry
      }
    }

    return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  restoreBackupById(backupId: string): WorkspaceSnapshot {
    const filePath = this.resolveSafeBackupFile(backupId);
    if (!fs.existsSync(filePath)) {
      throw new Error("Backup snapshot not found.");
    }
    const raw = JSON.parse(fs.readFileSync(filePath, "utf8")) as unknown;
    return this.restoreFromSnapshotPayload(raw);
  }

  restoreFromSnapshotPayload(rawInput: unknown): WorkspaceSnapshot {
    if (!isPlainObject(rawInput)) {
      throw new Error("Invalid backup payload: expected JSON object.");
    }
    const candidate = isPlainObject(rawInput.workspace)
      ? rawInput.workspace
      : rawInput;

    if (
      !isPlainObject(candidate.overlaySettings) &&
      !isPlainObject(candidate.alertSettings)
    ) {
      throw new Error(
        "Invalid workspace backup: missing overlaySettings or alertSettings."
      );
    }

    // Always preserve current state before restoring
    try {
      this.createBackup("pre-restore");
    } catch {
      // Non-fatal
    }

    const migrated = this.migrateSnapshot(candidate);
    migrated.manifest.lastSavedAt = new Date().toISOString();
    migrated.manifest.activeSessionDirty = false;
    this.snapshot = migrated;
    this.writeAllSections(migrated);
    return this.getSnapshot();
  }

  resolveOverlayForRenderer(overlayId: string): {
    instance: OverlayInstance | null;
    alertFallback: OverlayConfig | null;
    textElements: PersistedTextElement[];
  } {
    const cleanId = overlayId.trim();
    const instance =
      this.snapshot.overlaySettings.instances.find((i) => i.id === cleanId) ??
      null;

    if (instance) {
      return {
        instance,
        alertFallback:
          instance.type !== "running-text" &&
          instance.type !== "vertical-text-carousel"
            ? this.snapshot.alertSettings[instance.type]
            : null,
        textElements: this.snapshot.textElements[instance.id] ?? [],
      };
    }

    // Check if unified live channel ID like "oms-live-gift"
    if (cleanId.startsWith("oms-live-")) {
      const eventType = cleanId.replace("oms-live-", "") as OverlayEventType;
      if (EVENT_TYPES.includes(eventType)) {
        const cfg = this.snapshot.alertSettings[eventType];
        const now = this.snapshot.manifest.lastSavedAt;
        return {
          instance: {
            id: cleanId,
            type: eventType,
            name: `${eventType} Overlay`,
            config: cfg as unknown as Record<string, unknown>,
            enabled: cfg.enabled,
            createdAt: now,
            updatedAt: now,
          },
          alertFallback: cfg,
          textElements: this.snapshot.textElements[`alert:${eventType}`] ?? [],
        };
      }
    }

    return { instance: null, alertFallback: null, textElements: [] };
  }

  getRealtimeSeedMessages(): OverlayConfigUpdateMessage[] {
    const messages: OverlayConfigUpdateMessage[] = [];
    const seenIds = new Set<string>();

    for (const inst of this.snapshot.overlaySettings.instances) {
      seenIds.add(inst.id);
      messages.push({
        type: "overlay-config-update",
        overlayId: inst.id,
        config: inst.config,
        enabled: inst.enabled,
        updatedAt: inst.updatedAt,
      });
    }

    for (const eventType of EVENT_TYPES) {
      const liveChannel = `oms-live-${eventType}`;
      if (!seenIds.has(liveChannel)) {
        const cfg = this.snapshot.alertSettings[eventType];
        messages.push({
          type: "overlay-config-update",
          overlayId: liveChannel,
          config: cfg as unknown as Record<string, unknown>,
          enabled: cfg.enabled,
          updatedAt: this.snapshot.manifest.lastSavedAt,
        });
      }
    }

    return messages;
  }

  setLastTikTokUsername(username: string | null): void {
    const clean = username ? username.trim().replace(/^@+/, "").slice(0, 64) : null;
    if (this.snapshot.connectionSettings.lastTikTokUsername === clean) return;
    this.snapshot.connectionSettings = {
      ...this.snapshot.connectionSettings,
      lastTikTokUsername: clean || null,
    };
    this.atomicWriteJson(
      path.join(
        this.paths.workspaceDir,
        SECTION_FILES["connection-settings"]
      ),
      this.snapshot.connectionSettings
    );
  }
}
