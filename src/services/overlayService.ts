import { INITIAL_OVERLAYS } from "../data/mockData";
import { Overlay, OverlayTemplate, OverlayType } from "../types/stream";

/**
 * Placeholder service for Overlay Engine operations.
 * Future phase: persist overlays locally and sync with Browser Source engine.
 */
export const overlayService = {
  getInitialOverlays(): Overlay[] {
    return INITIAL_OVERLAYS;
  },

  createOverlay(input: {
    name: string;
    type: OverlayType;
    template: OverlayTemplate;
  }): Overlay {
    const cleanName = input.name.trim() || "Untitled Overlay";
    return {
      id: `ovl-${Date.now()}`,
      name: cleanName,
      type: input.type,
      template: input.template,
      active: true,
      resolution: "1920×1080",
      updatedAt: "Just now",
      description: `${input.template} layout configured for ${input.type} events.`,
    };
  },

  duplicateOverlay(source: Overlay): Overlay {
    return {
      ...source,
      id: `ovl-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      name: `${source.name} Copy`,
      active: false,
      updatedAt: "Just now",
    };
  },
};
