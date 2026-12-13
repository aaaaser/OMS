import type { OMSEvent, OMSEventType } from "../../src/types/tiktok.ts";
import type { OMSEventBus } from "./OMSEventBus.ts";
import type { RealtimeBroker } from "../realtimeServer.ts";

const ALERT_EVENT_TYPES: OMSEventType[] = [
  "gift",
  "comment",
  "follow",
  "like",
  "share",
  "subscribe",
];

export interface RegisterAlertEngineOptions {
  shouldSuppressComment?: (event: OMSEvent) => boolean;
}

/**
 * Connects OMSEventBus events to type-matched / targeted Individual Overlay WebSocket channels.
 * Registered once at server startup so TikTok reconnects never duplicate alert handlers.
 */
export function registerAlertEngine(
  eventBus: OMSEventBus,
  broker: RealtimeBroker,
  options?: RegisterAlertEngineOptions
): () => void {
  const unsubscribers: Array<() => void> = [];

  for (const eventType of ALERT_EVENT_TYPES) {
    const unsub = eventBus.on<OMSEvent>(eventType, (event) => {
      if (
        event.type === "comment" &&
        options?.shouldSuppressComment?.(event)
      ) {
        console.log(
          `[SONG REQUEST] Suppressed command comment from @${event.username} before Comment Alert overlay`
        );
        return;
      }

      console.log(
        `[EVENT BUS] Received ${event.type} (${event.id}, source=${event.source})`
      );

      const delivered = broker.broadcastOverlayAlert(
        event,
        event.targetOverlayId
      );

      const targetLabel = event.targetOverlayId
        ? `overlay:${event.targetOverlayId}`
        : `all '${event.type}' overlays`;
      console.log(
        `[ALERT ENGINE] Dispatched ${event.type} -> ${targetLabel} (${delivered} client${delivered === 1 ? "" : "s"})`
      );
    });

    unsubscribers.push(unsub);
  }

  return () => {
    for (const unsub of unsubscribers) {
      unsub();
    }
  };
}
