import { INITIAL_SETTINGS } from "../data/mockData";
import { AppSettings } from "../types/stream";
import { getOverlayBaseUrl } from "../utils/overlayUrl";

/**
 * Local Broadcast Server settings & URL helpers.
 */
export const serverService = {
  getInitialSettings(): AppSettings {
    return INITIAL_SETTINGS;
  },

  getBrowserSourceUrl(overlayId: string, _port?: number): string {
    const base = getOverlayBaseUrl().replace(/\/+$/, "");
    return `${base}/overlay/${encodeURIComponent(overlayId)}`;
  },
};
