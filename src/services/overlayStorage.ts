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
    return structuredClone(DEFAULT_RUNNING_TEXT_CONFIG) as unknown as Record<
      string,
      unknown
    >;
  }
  if (type === "vertical-text-carousel") {
    return structuredClone(
      DEFAULT_VERTICAL_CAROUSEL_CONFIG
    ) as unknown as Record<string, unknown>;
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
    // Ignore storage quota errors in prototype mode
  }
}

export const overlayStorage = {
  /* ---------------- Vertical Text Carousel Singleton Config ---------------- */
  loadVerticalTextCarousel(): VerticalTextCarouselConfig {
    const fallback = structuredClone(DEFAULT_VERTICAL_CAROUSEL_CONFIG);
    if (typeof window === "undefined") {
      return fallback;
    }

    try {
      const raw = window.localStorage.getItem(VERTICAL_CAROUSEL_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw) as Partial<VerticalTextCarouselConfig>;
      return {
        ...fallback,
        ...parsed,
        id: parsed.id ?? fallback.id,
        type: "vertical-text-carousel",
        items: sanitizeItems(parsed.items, fallback.items),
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
    config: VerticalTextCarouselConfig
  ): VerticalTextCarouselConfig {
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(
          VERTICAL_CAROUSEL_KEY,
          JSON.stringify(config)
        );
      } catch {
        // Ignore storage quota errors in prototype mode
      }
    }
    return config;
  },

  resetVerticalTextCarousel(): VerticalTextCarouselConfig {
    const fresh = structuredClone(DEFAULT_VERTICAL_CAROUSEL_CONFIG);
    return this.saveVerticalTextCarousel(fresh);
  },

  /* -------------------- Running Text Singleton Config -------------------- */
  loadRunningText(): RunningTextConfig {
    const fallback = structuredClone(DEFAULT_RUNNING_TEXT_CONFIG);
    if (typeof window === "undefined") {
      return fallback;
    }

    try {
      const raw = window.localStorage.getItem(RUNNING_TEXT_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw) as Partial<RunningTextConfig>;
      return {
        ...fallback,
        ...parsed,
        id: parsed.id ?? fallback.id,
        type: "running-text",
        items: sanitizeItems(parsed.items, fallback.items),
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

  saveRunningText(config: RunningTextConfig): RunningTextConfig {
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(RUNNING_TEXT_KEY, JSON.stringify(config));
      } catch {
        // Ignore storage quota errors in prototype mode
      }
    }
    return config;
  },

  resetRunningText(): RunningTextConfig {
    const fresh = structuredClone(DEFAULT_RUNNING_TEXT_CONFIG);
    return this.saveRunningText(fresh);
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

  saveOverlayInstance(instance: OverlayInstance): OverlayInstance {
    const all = readInstancesRaw();
    const index = all.findIndex((item) => item.id === instance.id);
    const updated: OverlayInstance = {
      ...instance,
      updatedAt: new Date().toISOString(),
    };
    if (index === -1) {
      writeInstancesRaw([updated, ...all]);
    } else {
      const next = [...all];
      next[index] = updated;
      writeInstancesRaw(next);
    }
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
      ? structuredClone(customConfig)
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

    writeInstancesRaw([instance, ...all]);
    return instance;
  },

  updateOverlayInstance(
    id: string,
    updates: Partial<Pick<OverlayInstance, "name" | "enabled" | "config">>
  ): OverlayInstance | null {
    const all = readInstancesRaw();
    const index = all.findIndex((item) => item.id === id);
    if (index === -1) return null;

    const current = all[index];
    const nextEnabled =
      updates.enabled !== undefined ? updates.enabled : current.enabled;
    const nextConfig = updates.config ?? current.config;

    // Keep alert config.enabled synced if present
    const syncedConfig =
      typeof nextConfig === "object" &&
      nextConfig !== null &&
      "enabled" in nextConfig
        ? { ...(nextConfig as OverlayConfig), enabled: nextEnabled }
        : nextConfig;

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
    return updated;
  },

  deleteOverlayInstance(id: string): void {
    const all = readInstancesRaw();
    writeInstancesRaw(all.filter((item) => item.id !== id));
  },

  ensureInstanceForType(type: OverlayInstanceType): OverlayInstance {
    const existing = this.getOverlayInstancesByType(type);
    if (existing.length > 0) {
      return existing[0];
    }
    return this.createOverlayInstance(type);
  },
};
