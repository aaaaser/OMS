import { INITIAL_SETTINGS } from "../data/mockData";
import { AppSettings } from "../types/stream";

/**
 * Placeholder service for Local Broadcast Server settings & state.
 * Note: Prototype only — does not start a real HTTP/HTTPS or WebSocket server.
 */
export const serverService = {
  getInitialSettings(): AppSettings {
    return INITIAL_SETTINGS;
  },

  getBrowserSourceUrl(overlayId: string, port: number): string {
    return `http://localhost:${port}/overlay/${overlayId}`;
  },
};
