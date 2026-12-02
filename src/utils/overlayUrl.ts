import { OverlayInstanceType } from "../types/overlay";

/**
 * Generates an opaque, URL-safe unique ID for an overlay instance.
 * Contains no user-identifying or sensitive information.
 */
export function generateOverlayId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID().replace(/-/g, "").slice(0, 8);
  }
  const random = Math.floor(Math.random() * 0xffffffff)
    .toString(16)
    .padStart(8, "0");
  const time = Date.now().toString(16).slice(-4);
  return `${random.slice(0, 4)}${time}`;
}

export function getOverlayBaseUrl(): string {
  const envBase = import.meta.env.VITE_OVERLAY_BASE_URL as string | undefined;
  if (envBase && envBase.trim().length > 0) {
    return envBase.trim().replace(/\/+$/, "");
  }
  if (typeof window !== "undefined" && window.location?.origin) {
    return window.location.origin;
  }
  return "";
}

export function generateOverlayPath(
  type: OverlayInstanceType,
  id: string
): string {
  return `/overlay/${type}/${encodeURIComponent(id)}`;
}

export function generateOverlayUrl(
  type: OverlayInstanceType,
  id: string
): string {
  return `${getOverlayBaseUrl()}${generateOverlayPath(type, id)}`;
}

export function getOverlayEditorPath(
  type: OverlayInstanceType,
  instanceId?: string
): string {
  const basePath =
    type === "running-text"
      ? "/overlays/running-text"
      : type === "vertical-text-carousel"
        ? "/overlays/vertical-text-carousel"
        : `/overlays/alerts/${type}`;

  if (instanceId) {
    return `${basePath}?instanceId=${encodeURIComponent(instanceId)}`;
  }
  return basePath;
}
