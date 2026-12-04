import { ChevronRight, Power, Save, SlidersHorizontal } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useStreamWorkspace } from "../../context/StreamWorkspaceContext";
import {
  DEFAULT_OVERLAY_CONFIGS,
  OVERLAY_EVENT_META,
} from "../../data/overlayMockData";
import {
  getOverlayStyleById,
  OVERLAY_STYLES_BY_EVENT,
} from "../../data/overlayStyles";
import {
  sendOverlayConfigUpdate,
  SendRealtimeOptions,
} from "../../services/overlayRealtime";
import { overlayStorage } from "../../services/overlayStorage";
import {
  WORKSPACE_HYDRATED_EVENT,
  workspacePersistence,
} from "../../services/workspacePersistence";
import { OverlayInstance } from "../../types/overlay";
import {
  OverlayConfig,
  OverlayEventType,
  OverlayStyle,
  OverlayTriggerPayload,
} from "../../types/stream";
import type { WorkspaceDraftEntry } from "../../types/workspace";
import { OverlayCustomizer } from "./OverlayCustomizer";
import { OverlayPreview } from "./OverlayPreview";
import { OverlayStyleGrid } from "./OverlayStyleGrid";
import { OverlayTestControls } from "./OverlayTestControls";
import { OverlayUrlCard } from "./OverlayUrlCard";

type OverlayEventPageProps = {
  eventType: OverlayEventType;
};

function resolveAlertInstance(
  eventType: OverlayEventType,
  instanceId: string | null
): OverlayInstance {
  const editorKey = `alert:${eventType}`;
  const savedId =
    instanceId ??
    workspacePersistence.getEditorState(editorKey)?.activeInstanceId ??
    null;
  if (savedId) {
    const found = overlayStorage.getOverlayInstance(savedId);
    if (found && found.type === eventType) {
      return found;
    }
  }
  return overlayStorage.ensureInstanceForType(eventType);
}

function normalizeAlertConfig(
  eventType: OverlayEventType,
  instance: OverlayInstance
): OverlayConfig {
  const base = structuredClone(DEFAULT_OVERLAY_CONFIGS[eventType]);
  const raw = (instance.config ?? {}) as Partial<OverlayConfig>;
  return {
    ...base,
    ...raw,
    eventType,
    enabled: instance.enabled,
    animation: { ...base.animation, ...(raw.animation ?? {}) },
    text: { ...base.text, ...(raw.text ?? {}) },
    typography: { ...base.typography, ...(raw.typography ?? {}) },
    background: { ...base.background, ...(raw.background ?? {}) },
    sound: { ...base.sound, ...(raw.sound ?? {}) },
    ...(eventType === "comment"
      ? {
          maxComments: raw.maxComments === 10 ? 10 : 5,
          showTimestamp:
            typeof raw.showTimestamp === "boolean" ? raw.showTimestamp : true,
        }
      : {}),
  };
}

export function OverlayEventPage({ eventType }: OverlayEventPageProps) {
  const {
    selectEventStyle,
    updateEventConfig,
    saveEventConfig,
    triggerOverlayEvent,
    showToast,
  } = useStreamWorkspace();

  const [searchParams, setSearchParams] = useSearchParams();
  const requestedInstanceId = searchParams.get("instanceId");
  const editorKey = `alert:${eventType}`;

  const [activeInstance, setActiveInstance] = useState<OverlayInstance>(() =>
    resolveAlertInstance(eventType, requestedInstanceId)
  );
  const [allInstancesOfType, setAllInstancesOfType] = useState<
    OverlayInstance[]
  >(() => overlayStorage.getOverlayInstancesByType(eventType));

  const [isCustomizerOpen, setIsCustomizerOpenState] = useState<boolean>(
    () =>
      Boolean(
        workspacePersistence.getEditorState(editorKey)?.isCustomizerOpen
      )
  );
  const [activePayload, setActivePayload] =
    useState<OverlayTriggerPayload | null>(null);
  const [triggerKey, setTriggerKey] = useState(0);
  const timerRef = useRef<number | null>(null);
  const realtimeTestTimerRef = useRef<number | null>(null);

  const setIsCustomizerOpen = useCallback(
    (open: boolean) => {
      setIsCustomizerOpenState(open);
      workspacePersistence.saveEditorState(editorKey, {
        isCustomizerOpen: open,
      });
    },
    [editorKey]
  );

  const refreshInstancesList = useCallback(() => {
    setAllInstancesOfType(overlayStorage.getOverlayInstancesByType(eventType));
  }, [eventType]);

  const syncFromStorage = useCallback(() => {
    const resolved = resolveAlertInstance(eventType, requestedInstanceId);
    setActiveInstance(resolved);
    refreshInstancesList();
    const savedEditor = workspacePersistence.getEditorState(editorKey);
    if (typeof savedEditor?.isCustomizerOpen === "boolean") {
      setIsCustomizerOpenState(savedEditor.isCustomizerOpen);
    }
    sendOverlayConfigUpdate(
      resolved.id,
      resolved.config,
      resolved.enabled,
      resolved.updatedAt,
      { immediate: true }
    );
  }, [editorKey, eventType, requestedInstanceId, refreshInstancesList]);

  // Sync instance whenever route eventType or ?instanceId changes
  useEffect(() => {
    syncFromStorage();
    if (requestedInstanceId) {
      workspacePersistence.saveEditorState(editorKey, {
        activeInstanceId: requestedInstanceId,
      });
    }
  }, [editorKey, requestedInstanceId, syncFromStorage]);

  useEffect(() => {
    const handleHydrated = () => {
      syncFromStorage();
    };

    const handleRestoreDraft = (event: Event) => {
      const draft = (event as CustomEvent<WorkspaceDraftEntry>).detail;
      if (draft?.editorKey !== editorKey) return;
      const draftCfg = draft.payload?.config as
        | Partial<OverlayConfig>
        | undefined;
      if (!draftCfg) return;
      const merged: OverlayConfig = {
        ...normalizeAlertConfig(eventType, activeInstance),
        ...draftCfg,
        eventType,
      };
      const updated = overlayStorage.updateOverlayInstance(
        activeInstance.id,
        { config: merged as unknown as Record<string, unknown> },
        { immediate: true, editorKey }
      );
      if (updated) {
        setActiveInstance(updated);
        refreshInstancesList();
      }
      updateEventConfig(eventType, () => merged);
      showToast(`Recovered unsaved ${eventType} draft`);
    };

    window.addEventListener(WORKSPACE_HYDRATED_EVENT, handleHydrated);
    window.addEventListener("oms-restore-draft", handleRestoreDraft);
    return () => {
      window.removeEventListener(WORKSPACE_HYDRATED_EVENT, handleHydrated);
      window.removeEventListener("oms-restore-draft", handleRestoreDraft);
    };
  }, [
    activeInstance,
    editorKey,
    eventType,
    refreshInstancesList,
    showToast,
    syncFromStorage,
    updateEventConfig,
  ]);

  // Open customizer automatically if navigated with ?customize=1
  useEffect(() => {
    if (searchParams.get("customize") === "1") {
      setIsCustomizerOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete("customize");
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setIsCustomizerOpen, setSearchParams]);

  // Reset transient test state when switching between event routes
  useEffect(() => {
    setActivePayload(null);
    setTriggerKey((k) => k + 1);
    return () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
      }
      if (realtimeTestTimerRef.current) {
        window.clearTimeout(realtimeTestTimerRef.current);
      }
    };
  }, [eventType]);

  const meta = OVERLAY_EVENT_META[eventType];
  const styles = OVERLAY_STYLES_BY_EVENT[eventType];

  const config = useMemo(
    () => normalizeAlertConfig(eventType, activeInstance),
    [eventType, activeInstance]
  );

  const activeStyle =
    getOverlayStyleById(config.styleId) ??
    styles.find((s) => s.active) ??
    styles[0];

  const isPrimaryInstance =
    allInstancesOfType.length > 0 &&
    allInstancesOfType[0].id === activeInstance.id;

  const persistInstanceConfig = (
    nextConfig: OverlayConfig,
    nextEnabled?: boolean,
    realtimeOptions?: SendRealtimeOptions
  ) => {
    const resolvedEnabled =
      nextEnabled !== undefined ? nextEnabled : activeInstance.enabled;
    const updated = overlayStorage.updateOverlayInstance(
      activeInstance.id,
      {
        config: nextConfig as unknown as Record<string, unknown>,
        enabled: resolvedEnabled,
      },
      {
        immediate: Boolean(realtimeOptions?.immediate),
        editorKey,
        draftPayload: {
          type: "alert",
          eventType,
          instanceId: activeInstance.id,
          config: nextConfig,
        },
      }
    );
    if (updated) {
      setActiveInstance(updated);
      refreshInstancesList();
      sendOverlayConfigUpdate(
        updated.id,
        updated.config,
        updated.enabled,
        updated.updatedAt,
        realtimeOptions
      );
    }
    if (isPrimaryInstance) {
      updateEventConfig(eventType, () => nextConfig);
    }
  };

  const handleSelectStyle = (style: OverlayStyle) => {
    const nextConfig: OverlayConfig = {
      ...config,
      styleId: style.id,
      background: {
        ...config.background,
        color: style.defaultBgColor ?? config.background.color,
      },
    };
    persistInstanceConfig(nextConfig, undefined, { immediate: true });
    if (isPrimaryInstance) {
      selectEventStyle(eventType, style.id);
    } else {
      showToast(`Selected "${style.name}" style for ${activeInstance.name}`);
    }
    setTriggerKey((k) => k + 1);
  };

  const handleCustomizeStyle = (style: OverlayStyle) => {
    if (config.styleId !== style.id) {
      handleSelectStyle(style);
    }
    setIsCustomizerOpen(true);
  };

  const handleToggleEnabled = () => {
    const nextEnabled = !activeInstance.enabled;
    const nextConfig: OverlayConfig = { ...config, enabled: nextEnabled };
    persistInstanceConfig(nextConfig, nextEnabled, { immediate: true });
    showToast(
      `${activeInstance.name} ${nextEnabled ? "enabled" : "disabled"}`
    );
  };

  const handleUpdateConfig = (
    updater: (prev: OverlayConfig) => OverlayConfig
  ) => {
    const nextConfig = updater(config);
    // Debounce continuous typing/slider updates to avoid excessive WS traffic
    persistInstanceConfig(nextConfig, undefined, { debounceMs: 180 });
  };

  const handleSave = () => {
    const updated = overlayStorage.updateOverlayInstance(
      activeInstance.id,
      {
        config: config as unknown as Record<string, unknown>,
        enabled: activeInstance.enabled,
      },
      { immediate: true, editorKey }
    );
    if (updated) {
      setActiveInstance(updated);
      sendOverlayConfigUpdate(
        updated.id,
        updated.config,
        updated.enabled,
        updated.updatedAt,
        { immediate: true }
      );
    }
    if (isPrimaryInstance) {
      saveEventConfig(eventType);
    } else {
      showToast(`Saved "${activeInstance.name}" configuration`);
    }
    refreshInstancesList();
  };

  const handleReset = () => {
    const fresh = structuredClone(DEFAULT_OVERLAY_CONFIGS[eventType]);
    persistInstanceConfig(fresh, fresh.enabled, { immediate: true });
    showToast(`Reset "${activeInstance.name}" to defaults`);
  };

  const handleSelectInstance = (id: string) => {
    workspacePersistence.saveEditorState(editorKey, {
      activeInstanceId: id,
    });
    const next = new URLSearchParams(searchParams);
    next.set("instanceId", id);
    setSearchParams(next);
  };

  const handleCreateNewInstance = () => {
    const created = overlayStorage.createOverlayInstance(eventType);
    refreshInstancesList();
    setActiveInstance(created);
    workspacePersistence.saveEditorState(editorKey, {
      activeInstanceId: created.id,
    });
    sendOverlayConfigUpdate(
      created.id,
      created.config,
      created.enabled,
      created.updatedAt,
      { immediate: true }
    );
    const next = new URLSearchParams(searchParams);
    next.set("instanceId", created.id);
    setSearchParams(next);
    showToast(`Created "${created.name}"`);
  };

  const handleTestRealtime = () => {
    if (realtimeTestTimerRef.current) {
      window.clearTimeout(realtimeTestTimerRef.current);
    }
    const temporaryConfig: OverlayConfig = {
      ...config,
      typography: {
        ...config.typography,
        fontSize: 72,
      },
    };
    sendOverlayConfigUpdate(
      activeInstance.id,
      temporaryConfig as unknown as Record<string, unknown>,
      activeInstance.enabled,
      new Date().toISOString(),
      { immediate: true }
    );
    showToast("Sent temporary realtime test (72px) — restoring in 2.5s");

    realtimeTestTimerRef.current = window.setTimeout(() => {
      sendOverlayConfigUpdate(
        activeInstance.id,
        config as unknown as Record<string, unknown>,
        activeInstance.enabled,
        activeInstance.updatedAt,
        { immediate: true }
      );
      realtimeTestTimerRef.current = null;
    }, 2500);
  };

  const handleTriggerTest = () => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
    }
    const payload = meta.defaultSamplePayload;
    triggerOverlayEvent(payload);
    setActivePayload(payload);
    setTriggerKey((k) => k + 1);

    const testBody: Record<string, unknown> = {
      type: eventType,
      overlayId: activeInstance.id,
      username: payload.username,
    };
    if (payload.type === "gift") {
      testBody.giftName = payload.giftName;
      testBody.quantity = payload.quantity;
    } else if (payload.type === "comment") {
      testBody.comment = payload.comment;
    } else if (payload.type === "like") {
      testBody.count = payload.count;
    }

    void fetch("/api/tiktok/test-event", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(testBody),
    }).catch(() => {
      // Studio preview already updated locally if offline
    });

    const durationMs = Math.max(1500, config.animation.duration * 1000);
    timerRef.current = window.setTimeout(() => {
      setActivePayload(null);
    }, durationMs);
  };

  return (
    <div className="space-y-6">
      {/* Breadcrumb & Header */}
      <section className="flex flex-col justify-between gap-4 rounded-xl border border-white/[0.08] bg-[#11131B] px-6 py-5 lg:flex-row lg:items-center">
        <div>
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 text-xs text-zinc-400"
          >
            <Link
              to="/overlays/library"
              className="transition-colors hover:text-zinc-200"
            >
              Overlays
            </Link>
            <ChevronRight
              className="h-3.5 w-3.5 text-zinc-600"
              aria-hidden="true"
            />
            <span>Alerts</span>
            <ChevronRight
              className="h-3.5 w-3.5 text-zinc-600"
              aria-hidden="true"
            />
            <span className="font-medium text-zinc-200">{meta.label}</span>
          </nav>

          <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight text-white">
            {meta.pageTitle}
          </h2>
          <p className="mt-1 text-sm text-zinc-400">{meta.pageSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 rounded-lg border border-white/[0.08] bg-[#090A0F] px-3 py-2 text-xs font-medium">
            <span
              className={`h-2 w-2 rounded-full ${
                config.enabled ? "bg-emerald-400" : "bg-zinc-500"
              }`}
              aria-hidden="true"
            />
            <span
              className={config.enabled ? "text-emerald-400" : "text-zinc-400"}
            >
              {config.enabled ? "Active" : "Disabled"}
            </span>
          </div>

          <button
            type="button"
            onClick={handleToggleEnabled}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              config.enabled
                ? "border-white/12 bg-white/[0.04] text-zinc-200 hover:border-white/25 hover:bg-white/[0.08]"
                : "border-emerald-500/35 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
            }`}
          >
            <Power className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{config.enabled ? "Disable" : "Enable"}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsCustomizerOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-zinc-200 transition-colors hover:border-[#7C5CFF]/40 hover:bg-[#7C5CFF]/15 hover:text-white whitespace-nowrap cursor-pointer"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Customize</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#7C5CFF] px-4 py-2 text-xs font-medium text-white shadow-[0_0_18px_rgba(124,92,255,0.28)] transition-colors hover:bg-[#6D4AFF] whitespace-nowrap cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Save</span>
          </button>
        </div>
      </section>

      {/* Large 16:9 Preview + Test Event */}
      <section className="space-y-4 rounded-xl border border-white/[0.08] bg-[#11131B] p-5 lg:p-6">
        <OverlayPreview
          config={config}
          style={activeStyle}
          activePayload={activePayload}
          triggerKey={triggerKey}
        />

        <OverlayTestControls
          eventType={eventType}
          isTesting={Boolean(activePayload)}
          onTriggerTest={handleTriggerTest}
        />
      </section>

      {/* Individual Overlay URL Card */}
      <OverlayUrlCard
        instance={activeInstance}
        allInstancesOfType={allInstancesOfType}
        onSelectInstance={handleSelectInstance}
        onCreateNewInstance={handleCreateNewInstance}
        onTestRealtime={handleTestRealtime}
      />

      {/* Style Library for this Event */}
      <section className="space-y-4">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div>
            <h3 className="font-display text-lg font-semibold text-white">
              Choose a style
            </h3>
            <p className="mt-0.5 text-xs text-zinc-400">
              Select a visual template for {meta.label.toLowerCase()} alerts.
              Active style:{" "}
              <span className="font-medium text-[#A78BFA]">
                {activeStyle.name}
              </span>
            </p>
          </div>
          <span className="font-mono text-xs text-zinc-500 tabular-nums">
            {styles.length} styles available
          </span>
        </div>

        <OverlayStyleGrid
          styles={styles}
          selectedStyleId={config.styleId}
          onSelect={handleSelectStyle}
          onCustomize={handleCustomizeStyle}
        />
      </section>

      {/* Customizer Drawer */}
      <OverlayCustomizer
        isOpen={isCustomizerOpen}
        config={config}
        styleName={activeStyle.name}
        onClose={() => setIsCustomizerOpen(false)}
        onChange={handleUpdateConfig}
        onSave={handleSave}
        onReset={handleReset}
      />
    </div>
  );
}
