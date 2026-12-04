import { DEFAULT_OVERLAY_CONFIGS } from "../data/overlayMockData";
import {
  DEFAULT_RUNNING_TEXT_CONFIG,
  DEFAULT_VERTICAL_CAROUSEL_CONFIG,
  OverlayInstance,
  OverlayInstanceType,
  RunningTextConfig,
  VerticalTextCarouselConfig,
} from "../types/overlay";
import { OverlayConfig, OverlayEventType } from "../types/stream";
import { generateOverlayId } from "../utils/overlayUrl";
import { ensureTextItems } from "../utils/textElements";
import {
  type ScheduleSaveOptions,
  workspacePersistence,
} from "./workspacePersistence";

const VERTICAL_CAROUSEL_KEY = "ohmystream.overlay.vertical-text-carousel";
const RUNNING_TEXT_KEY = "oh-my-stream-running-text-config";
const INSTANCES_KEY = "oh-my-stream-overlay-instances";

function sanitizeItems(items: unknown, fallbackItems: string[]): string[] {
  if (!Array.isArray(items)) {
    return [...fallbackItems];
  }
  const cleaned = items
    .map((item) => (typeof item === "string" ? item : String(item ?? "")))
    .slice(0, 10);
  if (cleaned.length < 3) {
    return [...fallbackItems];
  }
  return cleaned;
}

export function createDefaultConfigForType(
  type: OverlayInstanceType
): Record<string, unknown> {
  if (type === "running-text") {
    const base = structuredClone(DEFAULT_RUNNING_TEXT_CONFIG);
    const { items, textItems } = ensureTextItems(base.items);
    return {
      ...base,
      items,
      textItems,
    } as unknown as Record<string, unknown>;
  }
  if (type === "vertical-text-carousel") {
    const base = structuredClone(DEFAULT_VERTICAL_CAROUSEL_CONFIG);
    const { items, textItems } = ensureTextItems(base.items);
    return {
      ...base,
      items,
      textItems,
    } as unknown as Record<string, unknown>;
  }
  return structuredClone(
    DEFAULT_OVERLAY_CONFIGS[type as OverlayEventType]
  ) as unknown as Record<string, unknown>;
}

const DEFAULT_INSTANCE_LABELS: Record<OverlayInstanceType, string> = {
  follow: "Follow Alert",
  comment: "Comment Alert",
  gift: "Gift Alert",
  like: "Like Alert",
  share: "Share Alert",
  subscribe: "Subscribe Alert",
  "running-text": "Running Text",
  "vertical-text-carousel": "Vertical Text Carousel",
};

function createStarterInstances(): OverlayInstance[] {
  const now = new Date().toISOString();
  return [
    {
      id: "gift-8f31a2",
      type: "gift",
      name: "Gift Alert — Celebration",
      config: createDefaultConfigForType("gift"),
      enabled: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "follow-4c92e1",
      type: "follow",
      name: "Follow Alert — Neon",
      config: createDefaultConfigForType("follow"),
      enabled: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "rt-901a4b",
      type: "running-text",
      name: "Main Stream Ticker",
      config: createDefaultConfigForType("running-text"),
      enabled: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "vtc-234d7e",
      type: "vertical-text-carousel",
      name: "Topic Rotation Carousel",
      config: createDefaultConfigForType("vertical-text-carousel"),
      enabled: true,
      createdAt: now,
      updatedAt: now,
    },
  ];
}

function normalizeInstanceConfigForSave(
  type: OverlayInstanceType,
  config: Record<string, unknown>
): Record<string, unknown> {
  if (type === "running-text" || type === "vertical-text-carousel") {
    const rawItems = Array.isArray(config.items)
      ? (config.items as string[])
      : DEFAULT_RUNNING_TEXT_CONFIG.items;
    const rawTextItems = Array.isArray(config.textItems)
      ? (config.textItems as RunningTextConfig["textItems"])
      : undefined;
    const { items, textItems } = ensureTextItems(rawItems, rawTextItems);
    return {
      ...config,
      items,
      textItems,
    };
  }
  return config;
}

function readInstancesRaw(): OverlayInstance[] {
  if (typeof window === "undefined") {
    return createStarterInstances();
  }
  try {
    const raw = window.localStorage.getItem(INSTANCES_KEY);
    if (!raw) {
      const starters = createStarterInstances();
      window.localStorage.setItem(INSTANCES_KEY, JSON.stringify(starters));
      return starters;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return createStarterInstances();
    }
    return parsed as OverlayInstance[];
  } catch {
    return createStarterInstances();
  }
}

function writeInstancesRaw(instances: OverlayInstance[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(INSTANCES_KEY, JSON.stringify(instances));
  } catch {
    // Ignore storage quota errors
  }
}

export const overlayStorage = {
  /* ---------------- Vertical Text Carousel Singleton Config ---------------- */
  loadVerticalTextCarousel(): VerticalTextCarouselConfig {
    const fallback = structuredClone(DEFAULT_VERTICAL_CAROUSEL_CONFIG);
    const defItems = ensureTextItems(fallback.items);
    fallback.textItems = defItems.textItems;

    if (typeof window === "undefined") {
      return fallback;
    }

    try {
      const raw = window.localStorage.getItem(VERTICAL_CAROUSEL_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw) as Partial<VerticalTextCarouselConfig>;
      const sanitizedStrings = sanitizeItems(parsed.items, fallback.items);
      const { items, textItems } = ensureTextItems(
        sanitizedStrings,
        parsed.textItems
      );
      return {
        ...fallback,
        ...parsed,
        id: parsed.id ?? fallback.id,
        type: "vertical-text-carousel",
        items,
        textItems,
        animation: {
          ...fallback.animation,
          ...(parsed.animation ?? {}),
        },
        typography: {
          ...fallback.typography,
          ...(parsed.typography ?? {}),
        },
        colors: {
          ...fallback.colors,
          ...(parsed.colors ?? {}),
        },
        effects: {
          ...fallback.effects,
          ...(parsed.effects ?? {}),
        },
        background: {
          ...fallback.background,
          ...(parsed.background ?? {}),
        },
      };
    } catch {
      return fallback;
    }
  },

  saveVerticalTextCarousel(
    config: VerticalTextCarouselConfig,
    options?: ScheduleSaveOptions
  ): VerticalTextCarouselConfig {
    const { items, textItems } = ensureTextItems(config.items, config.textItems);
    const normalized: VerticalTextCarouselConfig = {
      ...config,
      items,
      textItems,
    };

    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(
          VERTICAL_CAROUSEL_KEY,
          JSON.stringify(normalized)
        );
      } catch {
        // Ignore storage quota errors
      }
    }

    workspacePersistence.saveOverlaySettingsPatch(
      { verticalCarousel: normalized },
      options
    );
    return normalized;
  },

  resetVerticalTextCarousel(): VerticalTextCarouselConfig {
    const fresh = structuredClone(DEFAULT_VERTICAL_CAROUSEL_CONFIG);
    const { items, textItems } = ensureTextItems(fresh.items);
    return this.saveVerticalTextCarousel(
      { ...fresh, items, textItems },
      { immediate: true }
    );
  },

  /* -------------------- Running Text Singleton Config -------------------- */
  loadRunningText(): RunningTextConfig {
    const fallback = structuredClone(DEFAULT_RUNNING_TEXT_CONFIG);
    const defItems = ensureTextItems(fallback.items);
    fallback.textItems = defItems.textItems;

    if (typeof window === "undefined") {
      return fallback;
    }

    try {
      const raw = window.localStorage.getItem(RUNNING_TEXT_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw) as Partial<RunningTextConfig>;
      const sanitizedStrings = sanitizeItems(parsed.items, fallback.items);
      const { items, textItems } = ensureTextItems(
        sanitizedStrings,
        parsed.textItems
      );
      return {
        ...fallback,
        ...parsed,
        id: parsed.id ?? fallback.id,
        type: "running-text",
        items,
        textItems,
        separator: {
          ...fallback.separator,
          ...(parsed.separator ?? {}),
        },
        animation: {
          ...fallback.animation,
          ...(parsed.animation ?? {}),
        },
        typography: {
          ...fallback.typography,
          ...(parsed.typography ?? {}),
        },
        effects: {
          ...fallback.effects,
          ...(parsed.effects ?? {}),
        },
        background: {
          ...fallback.background,
          ...(parsed.background ?? {}),
        },
        layout: {
          ...fallback.layout,
          ...(parsed.layout ?? {}),
        },
      };
    } catch {
      return fallback;
    }
  },

  saveRunningText(
    config: RunningTextConfig,
    options?: ScheduleSaveOptions
  ): RunningTextConfig {
    const { items, textItems } = ensureTextItems(config.items, config.textItems);
    const normalized: RunningTextConfig = {
      ...config,
      items,
      textItems,
    };

    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(RUNNING_TEXT_KEY, JSON.stringify(normalized));
      } catch {
        // Ignore storage quota errors
      }
    }

    workspacePersistence.saveOverlaySettingsPatch(
      { runningText: normalized },
      options
    );
    return normalized;
  },

  resetRunningText(): RunningTextConfig {
    const fresh = structuredClone(DEFAULT_RUNNING_TEXT_CONFIG);
    const { items, textItems } = ensureTextItems(fresh.items);
    return this.saveRunningText(
      { ...fresh, items, textItems },
      { immediate: true }
    );
  },

  /* ------------------ Individual Overlay Instances CRUD ------------------ */
  getAllOverlayInstances(): OverlayInstance[] {
    return readInstancesRaw();
  },

  getOverlayInstancesByType(type: OverlayInstanceType): OverlayInstance[] {
    return readInstancesRaw().filter((inst) => inst.type === type);
  },

  getOverlayInstance(id: string): OverlayInstance | null {
    return readInstancesRaw().find((inst) => inst.id === id) ?? null;
  },

  saveOverlayInstance(
    instance: OverlayInstance,
    options?: ScheduleSaveOptions
  ): OverlayInstance {
    const all = readInstancesRaw();
    const index = all.findIndex((item) => item.id === instance.id);
    const updated: OverlayInstance = {
      ...instance,
      config: normalizeInstanceConfigForSave(instance.type, instance.config),
      updatedAt: new Date().toISOString(),
    };
    const next =
      index === -1
        ? [updated, ...all]
        : all.map((item, i) => (i === index ? updated : item));
    writeInstancesRaw(next);
    workspacePersistence.saveOverlaySettingsPatch({ instances: next }, options);
    return updated;
  },

  createOverlayInstance(
    type: OverlayInstanceType,
    name?: string,
    customConfig?: Record<string, unknown>
  ): OverlayInstance {
    const all = readInstancesRaw();
    const sameTypeCount = all.filter((item) => item.type === type).length;
    const defaultLabel = DEFAULT_INSTANCE_LABELS[type];
    const resolvedName =
      name?.trim() ||
      (sameTypeCount === 0
        ? defaultLabel
        : `${defaultLabel} #${sameTypeCount + 1}`);

    const now = new Date().toISOString();
    const id = generateOverlayId();
    const config = customConfig
      ? normalizeInstanceConfigForSave(type, structuredClone(customConfig))
      : createDefaultConfigForType(type);

    const instance: OverlayInstance = {
      id,
      type,
      name: resolvedName,
      config,
      enabled: true,
      createdAt: now,
      updatedAt: now,
    };

    const next = [instance, ...all];
    writeInstancesRaw(next);
    workspacePersistence.saveOverlaySettingsPatch(
      { instances: next },
      { immediate: true }
    );
    return instance;
  },

  updateOverlayInstance(
    id: string,
    updates: Partial<Pick<OverlayInstance, "name" | "enabled" | "config">>,
    options?: ScheduleSaveOptions
  ): OverlayInstance | null {
    const all = readInstancesRaw();
    const index = all.findIndex((item) => item.id === id);
    if (index === -1) return null;

    const current = all[index];
    const nextEnabled =
      updates.enabled !== undefined ? updates.enabled : current.enabled;
    const nextConfig = updates.config ?? current.config;

    const normalizedConfig = normalizeInstanceConfigForSave(
      current.type,
      nextConfig
    );

    const syncedConfig =
      typeof normalizedConfig === "object" &&
      normalizedConfig !== null &&
      "enabled" in normalizedConfig
        ? { ...(normalizedConfig as unknown as OverlayConfig), enabled: nextEnabled }
        : normalizedConfig;

    const updated: OverlayInstance = {
      ...current,
      name: updates.name !== undefined ? updates.name : current.name,
      enabled: nextEnabled,
      config: syncedConfig as Record<string, unknown>,
      updatedAt: new Date().toISOString(),
    };

    const next = [...all];
    next[index] = updated;
    writeInstancesRaw(next);
    workspacePersistence.saveOverlaySettingsPatch({ instances: next }, options);
    return updated;
  },

  deleteOverlayInstance(id: string): void {
    const all = readInstancesRaw();
    const next = all.filter((item) => item.id !== id);
    writeInstancesRaw(next);
    workspacePersistence.saveOverlaySettingsPatch(
      { instances: next },
      { immediate: true }
    );
  },

  ensureInstanceForType(type: OverlayInstanceType): OverlayInstance {
    const existing = this.getOverlayInstancesByType(type);
    if (existing.length > 0) {
      return existing[0];
    }
    return this.createOverlayInstance(type);
  },
};

