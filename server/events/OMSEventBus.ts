import type { OMSEvent, OMSEventType } from "../../src/types/tiktok.ts";

export type OMSEventHandler<T extends OMSEvent = OMSEvent> = (event: T) => void;

const MAX_SEEN_EVENT_IDS = 500;

export class OMSEventBus {
  private handlers = new Map<OMSEventType, Set<OMSEventHandler>>();
  private seenIds = new Set<string>();
  private seenQueue: string[] = [];

  on<T extends OMSEvent = OMSEvent>(
    type: OMSEventType,
    handler: OMSEventHandler<T>
  ): () => void {
    let set = this.handlers.get(type);
    if (!set) {
      set = new Set();
      this.handlers.set(type, set);
    }
    set.add(handler as OMSEventHandler);
    return () => this.off(type, handler);
  }

  off<T extends OMSEvent = OMSEvent>(
    type: OMSEventType,
    handler: OMSEventHandler<T>
  ): void {
    const set = this.handlers.get(type);
    if (!set) return;
    set.delete(handler as OMSEventHandler);
    if (set.size === 0) {
      this.handlers.delete(type);
    }
  }

  emit(event: OMSEvent): boolean {
    if (!event || !event.id) {
      return false;
    }

    // Deduplicate by unique event.id
    if (this.seenIds.has(event.id)) {
      return false;
    }

    this.seenIds.add(event.id);
    this.seenQueue.push(event.id);
    if (this.seenQueue.length > MAX_SEEN_EVENT_IDS) {
      const oldest = this.seenQueue.shift();
      if (oldest) {
        this.seenIds.delete(oldest);
      }
    }

    const listeners = this.handlers.get(event.type);
    if (listeners) {
      for (const handler of listeners) {
        try {
          handler(event);
        } catch (err) {
          console.error(
            "[OMS EventBus] Handler error:",
            err instanceof Error ? err.message : "Unknown error"
          );
        }
      }
    }

    return true;
  }
}

export const omsEventBus = new OMSEventBus();
