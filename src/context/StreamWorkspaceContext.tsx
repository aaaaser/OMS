import React, { createContext, useContext, useMemo, useState } from "react";
import { DASHBOARD_METRICS } from "../data/mockData";
import { getOverlayStyleById } from "../data/overlayStyles";
import { eventService } from "../services/eventService";
import { overlayConfigService } from "../services/overlayConfigService";
import { overlayService } from "../services/overlayService";
import { serverService } from "../services/serverService";
import {
  AppSettings,
  Overlay,
  OverlayConfig,
  OverlayEventType,
  OverlayTemplate,
  OverlayTriggerPayload,
  OverlayType,
  ServerStatusState,
  StreamEvent,
} from "../types/stream";

type ToastMessage = {
  id: string;
  text: string;
};

type StreamWorkspaceContextValue = {
  overlays: Overlay[];
  events: StreamEvent[];
  settings: AppSettings;
  selectedPreviewOverlayId: string;
  editingOverlay: Overlay | null;
  isCreateModalOpen: boolean;
  totalEventsCount: number;
  eventsTodayCount: number;
  activeOverlayCount: number;
  primaryOverlay: Overlay;
  toast: ToastMessage | null;
  eventConfigs: Record<OverlayEventType, OverlayConfig>;
  openCreateModal: () => void;
  closeCreateModal: () => void;
  openEditOverlay: (overlay: Overlay) => void;
  closeEditOverlay: () => void;
  createOverlay: (input: {
    name: string;
    type: OverlayType;
    template: OverlayTemplate;
  }) => void;
  updateOverlay: (
    id: string,
    updates: Partial<Pick<Overlay, "name" | "type" | "template" | "active">>
  ) => void;
  duplicateOverlay: (overlay: Overlay) => void;
  toggleOverlayActive: (id: string) => void;
  setSelectedPreviewOverlayId: (id: string) => void;
  triggerMockEvent: (type: OverlayType) => StreamEvent;
  updateSettings: (updates: Partial<AppSettings>) => void;
  toggleDummyServerStatus: (status?: ServerStatusState) => void;
  showToast: (text: string) => void;
  dismissToast: () => void;
  selectEventStyle: (eventType: OverlayEventType, styleId: string) => void;
  toggleEventOverlayEnabled: (eventType: OverlayEventType) => void;
  updateEventConfig: (
    eventType: OverlayEventType,
    updater: (prev: OverlayConfig) => OverlayConfig
  ) => void;
  saveEventConfig: (eventType: OverlayEventType) => void;
  resetEventConfig: (eventType: OverlayEventType) => void;
  triggerOverlayEvent: (payload: OverlayTriggerPayload) => StreamEvent;
};

const StreamWorkspaceContext = createContext<StreamWorkspaceContextValue | null>(
  null
);

export function StreamWorkspaceProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [overlays, setOverlays] = useState<Overlay[]>(() =>
    overlayService.getInitialOverlays()
  );
  const [events, setEvents] = useState<StreamEvent[]>(() =>
    eventService.getInitialEvents()
  );
  const [settings, setSettings] = useState<AppSettings>(() =>
    serverService.getInitialSettings()
  );
  const [eventConfigs, setEventConfigs] = useState<
    Record<OverlayEventType, OverlayConfig>
  >(() => overlayConfigService.loadAllConfigs());

  const [selectedPreviewOverlayId, setSelectedPreviewOverlayId] =
    useState<string>("ovl-main-stream");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingOverlay, setEditingOverlay] = useState<Overlay | null>(null);
  const [addedEventCount, setAddedEventCount] = useState(0);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = (text: string) => {
    const id = String(Date.now());
    setToast({ id, text });
    window.setTimeout(() => {
      setToast((current) => (current?.id === id ? null : current));
    }, 3000);
  };

  const dismissToast = () => setToast(null);

  const openCreateModal = () => setIsCreateModalOpen(true);
  const closeCreateModal = () => setIsCreateModalOpen(false);

  const openEditOverlay = (overlay: Overlay) => setEditingOverlay(overlay);
  const closeEditOverlay = () => setEditingOverlay(null);

  const createOverlay = (input: {
    name: string;
    type: OverlayType;
    template: OverlayTemplate;
  }) => {
    const created = overlayService.createOverlay(input);
    setOverlays((prev) => [created, ...prev]);
    setIsCreateModalOpen(false);
    showToast(`Created overlay "${created.name}"`);
  };

  const updateOverlay = (
    id: string,
    updates: Partial<Pick<Overlay, "name" | "type" | "template" | "active">>
  ) => {
    setOverlays((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, ...updates, updatedAt: "Just now" } : item
      )
    );
    setEditingOverlay(null);
    showToast("Overlay changes saved");
  };

  const duplicateOverlay = (overlay: Overlay) => {
    const copy = overlayService.duplicateOverlay(overlay);
    setOverlays((prev) => {
      const index = prev.findIndex((item) => item.id === overlay.id);
      if (index === -1) return [copy, ...prev];
      const next = [...prev];
      next.splice(index + 1, 0, copy);
      return next;
    });
    showToast(`Duplicated "${overlay.name}"`);
  };

  const toggleOverlayActive = (id: string) => {
    setOverlays((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, active: !item.active, updatedAt: "Just now" }
          : item
      )
    );
  };

  const triggerMockEvent = (type: OverlayType): StreamEvent => {
    const simulated = eventService.createMockTestEvent(type);
    setEvents((prev) => [simulated, ...prev]);
    setAddedEventCount((c) => c + 1);
    return simulated;
  };

  const selectEventStyle = (eventType: OverlayEventType, styleId: string) => {
    const style = getOverlayStyleById(styleId);
    setEventConfigs((prev) => {
      const current = prev[eventType];
      const updated: OverlayConfig = {
        ...current,
        styleId,
        background: {
          ...current.background,
          color: style?.defaultBgColor ?? current.background.color,
        },
      };
      overlayConfigService.saveConfig(updated);
      return {
        ...prev,
        [eventType]: updated,
      };
    });
    if (style) {
      showToast(`Selected "${style.name}" style for ${eventType}`);
    }
  };

  const toggleEventOverlayEnabled = (eventType: OverlayEventType) => {
    setEventConfigs((prev) => {
      const current = prev[eventType];
      const updated: OverlayConfig = {
        ...current,
        enabled: !current.enabled,
      };
      overlayConfigService.saveConfig(updated);
      return {
        ...prev,
        [eventType]: updated,
      };
    });
  };

  const updateEventConfig = (
    eventType: OverlayEventType,
    updater: (prev: OverlayConfig) => OverlayConfig
  ) => {
    setEventConfigs((prev) => ({
      ...prev,
      [eventType]: updater(prev[eventType]),
    }));
  };

  const saveEventConfig = (eventType: OverlayEventType) => {
    setEventConfigs((prev) => {
      const current = prev[eventType];
      overlayConfigService.saveConfig(current);
      return prev;
    });
    showToast(`Saved ${eventType} overlay configuration`);
  };

  const resetEventConfig = (eventType: OverlayEventType) => {
    const fresh = overlayConfigService.resetConfig(eventType);
    setEventConfigs((prev) => ({
      ...prev,
      [eventType]: fresh,
    }));
    showToast(`Reset ${eventType} overlay to defaults`);
  };

  const triggerOverlayEvent = (payload: OverlayTriggerPayload): StreamEvent => {
    const now = new Date();
    const timestamp = `${String(now.getHours()).padStart(2, "0")}:${String(
      now.getMinutes()
    ).padStart(2, "0")}`;

    let mappedType: OverlayType = "follow";
    let message = "";
    let value: number | undefined;

    switch (payload.type) {
      case "follow":
        mappedType = "follow";
        message = "JUST FOLLOWED!";
        break;
      case "comment":
        mappedType = "comment";
        message = payload.comment;
        break;
      case "gift":
        mappedType = "gift";
        message = `sent ${payload.giftName} × ${payload.quantity}`;
        value = payload.quantity;
        break;
      case "like":
        mappedType = "like";
        message = `sent ${payload.count} likes`;
        value = payload.count;
        break;
      case "share":
        mappedType = "share";
        message = "shared your LIVE";
        break;
      case "subscribe":
        mappedType = "subscriber";
        message = "SUBSCRIBED!";
        value = 1;
        break;
    }

    const formattedUser = payload.username.startsWith("@")
      ? payload.username
      : `@${payload.username}`;

    const simulated: StreamEvent = {
      id: `evt-ovl-${Date.now()}`,
      type: mappedType,
      username: formattedUser,
      message,
      value,
      timestamp,
      relativeTime: "Just now",
      status: "processed",
    };

    setEvents((prev) => [simulated, ...prev]);
    setAddedEventCount((c) => c + 1);
    return simulated;
  };

  const updateSettings = (updates: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...updates }));
    showToast("Workspace preferences updated");
  };

  const toggleDummyServerStatus = (status?: ServerStatusState) => {
    setSettings((prev) => {
      const nextStatus: ServerStatusState =
        status ?? (prev.localServerStatus === "offline" ? "online" : "offline");
      return {
        ...prev,
        localServerStatus: nextStatus,
      };
    });
  };

  const activeOverlayCount = useMemo(
    () => overlays.filter((o) => o.active).length,
    [overlays]
  );

  const primaryOverlay = useMemo(
    () => overlays.find((o) => o.active) ?? overlays[0],
    [overlays]
  );

  const value: StreamWorkspaceContextValue = {
    overlays,
    events,
    settings,
    selectedPreviewOverlayId,
    editingOverlay,
    isCreateModalOpen,
    totalEventsCount: DASHBOARD_METRICS.totalEvents + addedEventCount,
    eventsTodayCount: DASHBOARD_METRICS.eventsToday + addedEventCount,
    activeOverlayCount,
    primaryOverlay,
    toast,
    eventConfigs,
    openCreateModal,
    closeCreateModal,
    openEditOverlay,
    closeEditOverlay,
    createOverlay,
    updateOverlay,
    duplicateOverlay,
    toggleOverlayActive,
    setSelectedPreviewOverlayId,
    triggerMockEvent,
    updateSettings,
    toggleDummyServerStatus,
    showToast,
    dismissToast,
    selectEventStyle,
    toggleEventOverlayEnabled,
    updateEventConfig,
    saveEventConfig,
    resetEventConfig,
    triggerOverlayEvent,
  };

  return (
    <StreamWorkspaceContext.Provider value={value}>
      {children}
    </StreamWorkspaceContext.Provider>
  );
}

export function useStreamWorkspace() {
  const ctx = useContext(StreamWorkspaceContext);
  if (!ctx) {
    throw new Error(
      "useStreamWorkspace must be used inside StreamWorkspaceProvider"
    );
  }
  return ctx;
}
