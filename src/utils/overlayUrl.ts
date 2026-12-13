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

export const LOCAL_OVERLAY_HOSTNAME = "oms.local";
export const LOCAL_OVERLAY_HOST_IP = "127.0.0.1";
export const DEFAULT_LOCAL_OVERLAY_PORT = 3000;
export const DEFAULT_LOCAL_OVERLAY_URL = "http://oms.local:3000";

export function getOverlayBaseUrl(): string {
  const envBase = import.meta.env.VITE_OVERLAY_BASE_URL as string | undefined;
  if (envBase && envBase.trim().length > 0) {
    return envBase.trim().replace(/\/+$/, "");
  }

  if (typeof window !== "undefined" && window.location?.origin) {
    const hostname = window.location.hostname.toLowerCase();
    const port = window.location.port || String(DEFAULT_LOCAL_OVERLAY_PORT);

    if (hostname === LOCAL_OVERLAY_HOSTNAME) {
      return window.location.origin;
    }

    if (hostname === "localhost" || hostname === "127.0.0.1") {
      return `${window.location.protocol}//${LOCAL_OVERLAY_HOSTNAME}:${port}`;
    }

    return window.location.origin;
  }

  return DEFAULT_LOCAL_OVERLAY_URL;
}

export async function checkLocalHostnameAccess(
  targetBaseUrl: string
): Promise<boolean> {
  if (typeof window === "undefined") return false;

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 2500);

  try {
    const base = targetBaseUrl.replace(/\/+$/, "");
    const res = await fetch(`${base}/health`, {
      method: "GET",
      cache: "no-store",
      signal: controller.signal,
    });
    return res.ok;
  } catch {
    try {
      const base = targetBaseUrl.replace(/\/+$/, "");
      await fetch(`${base}/`, {
        method: "HEAD",
        mode: "no-cors",
        cache: "no-store",
        signal: controller.signal,
      });
      return true;
    } catch {
      return false;
    }
  } finally {
    window.clearTimeout(timeoutId);
  }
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

export function getSongRequestOverlayUrl(
  type: "song-now-playing" | "song-queue"
): string {
  return `${getOverlayBaseUrl()}/overlay/${type}`;
}

export function getSongPlaylistOverlayUrl(overlayId: string): string {
  const cleanId = overlayId.trim() || "default";
  return `${getOverlayBaseUrl()}/overlay/song-request/playlist/${encodeURIComponent(cleanId)}`;
}
