import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { DASHBOARD_METRICS } from "../data/mockData";
import { getOverlayStyleById } from "../data/overlayStyles";
import { eventService } from "../services/eventService";
import { overlayConfigService } from "../services/overlayConfigService";
import { sendOverlayConfigUpdate } from "../services/overlayRealtime";
import { overlayService } from "../services/overlayService";
import { serverService } from "../services/serverService";
import {
  WORKSPACE_HYDRATED_EVENT,
  workspacePersistence,
} from "../services/workspacePersistence";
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
import type { OMSGiftEvent, TikTokConnectionState } from "../types/tiktok";
import type { WorkspaceHydrationResponse } from "../types/workspace";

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
  tikTokState: TikTokConnectionState;
  tikTokGiftEvents: OMSGiftEvent[];
  tikTokActionLoading: boolean;
  setTikTokState: (state: TikTokConnectionState) => void;
  syncTikTokInitial: (
    state: TikTokConnectionState,
    recentEvents: OMSGiftEvent[]
  ) => void;
  receiveTikTokGiftEvent: (event: OMSGiftEvent) => void;
  connectTikTok: (username: string) => Promise<void>;
  disconnectTikTok: () => Promise<void>;
  triggerTestGift: () => Promise<void>;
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

  const [selectedPreviewOverlayId, setSelectedPreviewOverlayIdState] =
    useState<string>("ovl-main-stream");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingOverlay, setEditingOverlay] = useState<Overlay | null>(null);
  const [addedEventCount, setAddedEventCount] = useState(0);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [tikTokState, setTikTokState] = useState<TikTokConnectionState>({
    status: "Disconnected",
    username: null,
    connectedAt: null,
    error: null,
    enabled: true,
  });
  const [tikTokGiftEvents, setTikTokGiftEvents] = useState<OMSGiftEvent[]>([]);
  const [tikTokActionLoading, setTikTokActionLoading] = useState(false);
  const seenTikTokEventIdsRef = useRef<Set<string>>(new Set());

  const applyHydratedWorkspace = useCallback(
    (payload: WorkspaceHydrationResponse) => {
      const ws = payload.workspace;
      if (ws.overlaySettings.scenes && ws.overlaySettings.scenes.length > 0) {
        setOverlays(ws.overlaySettings.scenes);
      }
      setEventConfigs(ws.alertSettings);
      setSettings((prev) => ({
        ...prev,
        appName: ws.appSettings.appName,
        theme: ws.appSettings.theme,
        localServerPort: ws.appSettings.localServerPort,
      }));
      if (ws.appSettings.selectedPreviewOverlayId) {
        setSelectedPreviewOverlayIdState(
          ws.appSettings.selectedPreviewOverlayId
        );
      }
      const savedUser = ws.connectionSettings?.lastTikTokUsername;
      if (savedUser) {
        setTikTokState((prev) =>
          prev.username || prev.status === "LIVE" || prev.status === "Connected"
            ? prev
            : { ...prev, username: savedUser }
        );
      }
    },
    []
  );

  useEffect(() => {
    let active = true;
    void workspacePersistence.hydrateFromServer().then((payload) => {
      if (active && payload) {
        applyHydratedWorkspace(payload);
      }
    });

    const handleHydrated = (event: Event) => {
      const custom = event as CustomEvent<WorkspaceHydrationResponse>;
      if (custom.detail?.workspace) {
        applyHydratedWorkspace(custom.detail);
      }
    };

    window.addEventListener(WORKSPACE_HYDRATED_EVENT, handleHydrated);
    return () => {
      active = false;
      window.removeEventListener(WORKSPACE_HYDRATED_EVENT, handleHydrated);
    };
  }, [applyHydratedWorkspace]);

  const setSelectedPreviewOverlayId = useCallback((id: string) => {
    setSelectedPreviewOverlayIdState(id);
    workspacePersistence.saveAppSettingsPatch({
      selectedPreviewOverlayId: id,
    });
  }, []);

  const showToast = useCallback((text: string) => {
    const id = String(Date.now());
    setToast({ id, text });
    window.setTimeout(() => {
      setToast((current) => (current?.id === id ? null : current));
    }, 3000);
  }, []);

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
    setOverlays((prev) => {
      const next = [created, ...prev];
      workspacePersistence.saveOverlaySettingsPatch(
        { scenes: next },
        { immediate: true }
      );
      return next;
    });
    setIsCreateModalOpen(false);
    showToast(`Created overlay "${created.name}"`);
  };

  const updateOverlay = (
    id: string,
    updates: Partial<Pick<Overlay, "name" | "type" | "template" | "active">>
  ) => {
    setOverlays((prev) => {
      const next = prev.map((item) =>
        item.id === id ? { ...item, ...updates, updatedAt: "Just now" } : item
      );
      workspacePersistence.saveOverlaySettingsPatch(
        { scenes: next },
        { immediate: true }
      );
      return next;
    });
    setEditingOverlay(null);
    showToast("Overlay changes saved");
  };

  const duplicateOverlay = (overlay: Overlay) => {
    const copy = overlayService.duplicateOverlay(overlay);
    setOverlays((prev) => {
      const index = prev.findIndex((item) => item.id === overlay.id);
      const next = [...prev];
      if (index === -1) {
        next.unshift(copy);
      } else {
        next.splice(index + 1, 0, copy);
      }
      workspacePersistence.saveOverlaySettingsPatch(
        { scenes: next },
        { immediate: true }
      );
      return next;
    });
    showToast(`Duplicated "${overlay.name}"`);
  };

  const toggleOverlayActive = (id: string) => {
    setOverlays((prev) => {
      const next = prev.map((item) =>
        item.id === id
          ? { ...item, active: !item.active, updatedAt: "Just now" }
          : item
      );
      workspacePersistence.saveOverlaySettingsPatch(
        { scenes: next },
        { immediate: true }
      );
      return next;
    });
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
      overlayConfigService.saveConfig(updated, { immediate: true });
      sendOverlayConfigUpdate(
        `oms-live-${eventType}`,
        updated as unknown as Record<string, unknown>,
        updated.enabled,
        undefined,
        { immediate: true }
      );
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
      overlayConfigService.saveConfig(updated, { immediate: true });
      sendOverlayConfigUpdate(
        `oms-live-${eventType}`,
        updated as unknown as Record<string, unknown>,
        updated.enabled,
        undefined,
        { immediate: true }
      );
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
    setEventConfigs((prev) => {
      const nextConfig = updater(prev[eventType]);
      overlayConfigService.saveConfig(nextConfig, {
        editorKey: `alert:${eventType}`,
        draftPayload: {
          type: "alert",
          eventType,
          config: nextConfig,
        },
      });
      sendOverlayConfigUpdate(
        `oms-live-${eventType}`,
        nextConfig as unknown as Record<string, unknown>,
        nextConfig.enabled
      );
      return {
        ...prev,
        [eventType]: nextConfig,
      };
    });
  };

  const saveEventConfig = (eventType: OverlayEventType) => {
    setEventConfigs((prev) => {
      const current = prev[eventType];
      overlayConfigService.saveConfig(current, { immediate: true });
      sendOverlayConfigUpdate(
        `oms-live-${eventType}`,
        current as unknown as Record<string, unknown>,
        current.enabled,
        undefined,
        { immediate: true }
      );
      return prev;
    });
    showToast(`Saved ${eventType} overlay configuration`);
  };

  const resetEventConfig = (eventType: OverlayEventType) => {
    const fresh = overlayConfigService.resetConfig(eventType);
    sendOverlayConfigUpdate(
      `oms-live-${eventType}`,
      fresh as unknown as Record<string, unknown>,
      fresh.enabled,
      undefined,
      { immediate: true }
    );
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
    setSettings((prev) => {
      const next = { ...prev, ...updates };
      workspacePersistence.saveAppSettingsPatch(updates);
      return next;
    });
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

  const toWorkspaceStreamEvent = useCallback(
    (event: OMSGiftEvent): StreamEvent => {
      const date = new Date(event.timestamp);
      const timestamp = `${String(date.getHours()).padStart(2, "0")}:${String(
        date.getMinutes()
      ).padStart(2, "0")}`;
      const formattedUser = event.username.startsWith("@")
        ? event.username
        : `@${event.username}`;

      return {
        id: event.id,
        type: "gift",
        username: formattedUser,
        message: `sent ${event.giftName} × ${event.quantity}${
          event.source === "test" ? " (Test)" : ""
        }`,
        value: event.quantity,
        timestamp,
        relativeTime: event.source === "test" ? "Test" : "Just now",
        status: "processed",
      };
    },
    []
  );

  const receiveTikTokGiftEvent = useCallback(
    (event: OMSGiftEvent) => {
      if (seenTikTokEventIdsRef.current.has(event.id)) {
        return;
      }
      seenTikTokEventIdsRef.current.add(event.id);
      if (seenTikTokEventIdsRef.current.size > 500) {
        const oldest = seenTikTokEventIdsRef.current.values().next().value;
        if (oldest) {
          seenTikTokEventIdsRef.current.delete(oldest);
        }
      }

      setTikTokGiftEvents((prev) => {
        if (prev.some((item) => item.id === event.id)) return prev;
        return [event, ...prev].slice(0, 20);
      });

      const mapped = toWorkspaceStreamEvent(event);
      setEvents((prev) => {
        if (prev.some((item) => item.id === mapped.id)) return prev;
        return [mapped, ...prev];
      });
      setAddedEventCount((c) => c + 1);
    },
    [toWorkspaceStreamEvent]
  );

  const syncTikTokInitial = useCallback(
    (state: TikTokConnectionState, recentEvents: OMSGiftEvent[]) => {
      setTikTokState(state);
      const capped = recentEvents.slice(0, 20);
      for (const evt of capped) {
        seenTikTokEventIdsRef.current.add(evt.id);
      }
      setTikTokGiftEvents(capped);

      if (capped.length > 0) {
        const mappedList = capped.map(toWorkspaceStreamEvent);
        setEvents((prev) => {
          const existingIds = new Set(prev.map((item) => item.id));
          const unseen = mappedList.filter((item) => !existingIds.has(item.id));
          return unseen.length > 0 ? [...unseen, ...prev] : prev;
        });
      }
    },
    [toWorkspaceStreamEvent]
  );

  const connectTikTok = useCallback(
    async (username: string) => {
      const clean = username.trim().replace(/^@+/, "");
      if (clean) {
        workspacePersistence.saveConnectionSettingsPatch({
          lastTikTokUsername: clean,
        });
      }
      setTikTokActionLoading(true);
      try {
        const res = await fetch("/api/tiktok/connect", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username }),
        });
        const data = (await res.json()) as {
          state?: TikTokConnectionState;
          error?: string;
        };

        if (data.state) {
          setTikTokState(data.state);
        }

        if (!res.ok) {
          showToast(data.error ?? "Unable to connect to TikTok LIVE.");
          return;
        }

        if (data.state?.status === "LIVE" || data.state?.status === "Connected") {
          showToast(`Connected to @${data.state.username ?? username}`);
        } else if (data.state?.status === "Offline") {
          showToast("Creator is not live.");
        } else if (data.state?.error) {
          showToast(data.state.error);
        }
      } catch {
        setTikTokState((prev) => ({
          ...prev,
          status: "Error",
          error: "Unable to reach local OMS server.",
        }));
        showToast("Unable to reach local OMS server.");
      } finally {
        setTikTokActionLoading(false);
      }
    },
    [showToast]
  );

  const disconnectTikTok = useCallback(async () => {
    setTikTokActionLoading(true);
    try {
      const res = await fetch("/api/tiktok/disconnect", {
        method: "POST",
      });
      const data = (await res.json()) as { state?: TikTokConnectionState };
      if (data.state) {
        setTikTokState(data.state);
      }
      showToast("Disconnected from TikTok LIVE");
    } catch {
      showToast("Failed to disconnect TikTok LIVE.");
    } finally {
      setTikTokActionLoading(false);
    }
  }, [showToast]);

  const triggerTestGift = useCallback(async () => {
    setTikTokActionLoading(true);
    try {
      const res = await fetch("/api/tiktok/test-gift", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = (await res.json()) as {
        event?: OMSGiftEvent;
        state?: TikTokConnectionState;
      };
      if (data.state) {
        setTikTokState(data.state);
      }
      if (data.event) {
        receiveTikTokGiftEvent(data.event);
      }
      showToast("Test Gift emitted (@TestUser · Rose × 1)");
    } catch {
      showToast("Unable to emit Test Gift.");
    } finally {
      setTikTokActionLoading(false);
    }
  }, [receiveTikTokGiftEvent, showToast]);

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
    tikTokState,
    tikTokGiftEvents,
    tikTokActionLoading,
    setTikTokState,
    syncTikTokInitial,
    receiveTikTokGiftEvent,
    connectTikTok,
    disconnectTikTok,
    triggerTestGift,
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
