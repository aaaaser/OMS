import { DEFAULT_OVERLAY_CONFIGS } from "../data/overlayMockData";
import { OverlayConfig, OverlayEventType } from "../types/stream";
import {
  type ScheduleSaveOptions,
  workspacePersistence,
} from "./workspacePersistence";

const STORAGE_KEY_PREFIX = "ohmystream.overlay.";

export function getOverlayStorageKey(eventType: OverlayEventType): string {
  return `${STORAGE_KEY_PREFIX}${eventType}`;
}

export const overlayConfigService = {
  loadConfig(eventType: OverlayEventType): OverlayConfig {
    const fallback = structuredClone(DEFAULT_OVERLAY_CONFIGS[eventType]);
    if (typeof window === "undefined") {
      return fallback;
    }

    try {
      const raw = window.localStorage.getItem(getOverlayStorageKey(eventType));
      if (!raw) return fallback;
      const parsed = JSON.parse(raw) as Partial<OverlayConfig>;
      return {
        ...fallback,
        ...parsed,
        eventType,
        text: { ...fallback.text, ...(parsed.text ?? {}) },
        typography: { ...fallback.typography, ...(parsed.typography ?? {}) },
        background: { ...fallback.background, ...(parsed.background ?? {}) },
        animation: { ...fallback.animation, ...(parsed.animation ?? {}) },
        sound: { ...fallback.sound, ...(parsed.sound ?? {}) },
        ...(eventType === "comment"
          ? {
              maxComments: parsed.maxComments === 10 ? 10 : 5,
              showTimestamp:
                typeof parsed.showTimestamp === "boolean"
                  ? parsed.showTimestamp
                  : true,
            }
          : {}),
      };
    } catch {
      return fallback;
    }
  },

  loadAllConfigs(): Record<OverlayEventType, OverlayConfig> {
    return {
      follow: this.loadConfig("follow"),
      comment: this.loadConfig("comment"),
      gift: this.loadConfig("gift"),
      like: this.loadConfig("like"),
      share: this.loadConfig("share"),
      subscribe: this.loadConfig("subscribe"),
    };
  },

  saveConfig(
    config: OverlayConfig,
    options?: ScheduleSaveOptions
  ): OverlayConfig {
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(
          getOverlayStorageKey(config.eventType),
          JSON.stringify(config)
        );
      } catch {
        // Ignore storage quota issues
      }
    }
    workspacePersistence.saveAlertConfig(config, options);
    return config;
  },

  resetConfig(eventType: OverlayEventType): OverlayConfig {
    const fresh = structuredClone(DEFAULT_OVERLAY_CONFIGS[eventType]);
    return this.saveConfig(fresh, { immediate: true });
  },
};

