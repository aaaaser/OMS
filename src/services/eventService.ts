import { INITIAL_EVENTS } from "../data/mockData";
import { OverlayType, StreamEvent } from "../types/stream";

/**
 * Placeholder service for Event Engine operations.
 * Future phase: subscribe to normalized events from connectors.
 */
export const eventService = {
  getInitialEvents(): StreamEvent[] {
    return INITIAL_EVENTS;
  },

  createMockTestEvent(type: OverlayType): StreamEvent {
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, "0");
    const minutes = String(now.getMinutes()).padStart(2, "0");
    const timestamp = `${hours}:${minutes}`;

    const presets: Record<
      OverlayType,
      { username: string; message: string; value?: number }
    > = {
      follow: { username: "@khwari", message: "New follower" },
      gift: { username: "@streamer123", message: "sent Rose × 5", value: 5 },
      comment: { username: "@viewer01", message: "Mantap stream-nya!" },
      like: { username: "@viewer02", message: "sent 25 likes", value: 25 },
      share: { username: "@rizky_live", message: "Shared the broadcast" },
      subscriber: { username: "@nadiaplay", message: "Subscribed (Tier 1)", value: 1 },
      custom: { username: "@ohmystream", message: "Custom alert triggered" },
    };

    const preset = presets[type];
    return {
      id: `evt-test-${Date.now()}`,
      type,
      username: preset.username,
      message: preset.message,
      value: preset.value,
      timestamp,
      relativeTime: "Just now",
      status: "processed",
    };
  },
};
