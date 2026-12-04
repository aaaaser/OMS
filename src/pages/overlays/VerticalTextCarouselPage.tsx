import { ChevronRight, Power } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { OverlayUrlCard } from "../../components/overlays/OverlayUrlCard";
import { VerticalTextCarouselEditor } from "../../components/overlays/vertical-text-carousel/VerticalTextCarouselEditor";
import { VerticalTextCarouselPreview } from "../../components/overlays/vertical-text-carousel/VerticalTextCarouselPreview";
import { useStreamWorkspace } from "../../context/StreamWorkspaceContext";
import {
  sendOverlayConfigUpdate,
  SendRealtimeOptions,
} from "../../services/overlayRealtime";
import { overlayStorage } from "../../services/overlayStorage";
import {
  WORKSPACE_HYDRATED_EVENT,
  workspacePersistence,
} from "../../services/workspacePersistence";
import {
  DEFAULT_VERTICAL_CAROUSEL_CONFIG,
  OverlayInstance,
  VerticalTextCarouselConfig,
  VerticalTextCarouselPreset,
} from "../../types/overlay";
import type { WorkspaceDraftEntry } from "../../types/workspace";
import { ensureTextItems } from "../../utils/textElements";

const EDITOR_KEY = "vertical-text-carousel";

function resolveCarouselInstance(
  instanceId: string | null
): OverlayInstance {
  const savedId =
    instanceId ??
    workspacePersistence.getEditorState(EDITOR_KEY)?.activeInstanceId ??
    null;
  if (savedId) {
    const found = overlayStorage.getOverlayInstance(savedId);
    if (found && found.type === "vertical-text-carousel") {
      return found;
    }
  }
  return overlayStorage.ensureInstanceForType("vertical-text-carousel");
}

function normalizeCarouselConfig(
  instance: OverlayInstance
): VerticalTextCarouselConfig {
  const base = structuredClone(DEFAULT_VERTICAL_CAROUSEL_CONFIG);
  const raw = (instance.config ?? {}) as Partial<VerticalTextCarouselConfig>;
  const rawItems =
    Array.isArray(raw.items) && raw.items.length >= 3
      ? raw.items.slice(0, 10)
      : base.items;
  const { items, textItems } = ensureTextItems(rawItems, raw.textItems);
  return {
    ...base,
    ...raw,
    id: instance.id,
    type: "vertical-text-carousel",
    items,
    textItems,
    animation: { ...base.animation, ...(raw.animation ?? {}) },
    typography: { ...base.typography, ...(raw.typography ?? {}) },
    colors: { ...base.colors, ...(raw.colors ?? {}) },
    effects: { ...base.effects, ...(raw.effects ?? {}) },
    background: { ...base.background, ...(raw.background ?? {}) },
  };
}

export function VerticalTextCarouselPage() {
  const { showToast } = useStreamWorkspace();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedInstanceId = searchParams.get("instanceId");

  const [activeInstance, setActiveInstance] = useState<OverlayInstance>(() =>
    resolveCarouselInstance(requestedInstanceId)
  );
  const [allInstancesOfType, setAllInstancesOfType] = useState<
    OverlayInstance[]
  >(() => overlayStorage.getOverlayInstancesByType("vertical-text-carousel"));
  const [config, setConfig] = useState<VerticalTextCarouselConfig>(() =>
    normalizeCarouselConfig(resolveCarouselInstance(requestedInstanceId))
  );
  const configRef = useRef(config);
  configRef.current = config;

  const [isPlaying, setIsPlayingState] = useState<boolean>(() => {
    const saved = workspacePersistence.getEditorState(EDITOR_KEY)?.isPlaying;
    return typeof saved === "boolean" ? saved : true;
  });
  const [virtualStep, setVirtualStep] = useState(0);
  const realtimeTestTimerRef = useRef<number | null>(null);

  const setIsPlaying = useCallback((playing: boolean) => {
    setIsPlayingState(playing);
    workspacePersistence.saveEditorState(EDITOR_KEY, { isPlaying: playing });
  }, []);

  const refreshInstancesList = useCallback(() => {
    setAllInstancesOfType(
      overlayStorage.getOverlayInstancesByType("vertical-text-carousel")
    );
  }, []);

  const syncFromStorage = useCallback(() => {
    const resolved = resolveCarouselInstance(requestedInstanceId);
    const normalized = normalizeCarouselConfig(resolved);
    setActiveInstance(resolved);
    setConfig(normalized);
    configRef.current = normalized;
    refreshInstancesList();
    const savedPlay =
      workspacePersistence.getEditorState(EDITOR_KEY)?.isPlaying;
    if (typeof savedPlay === "boolean") {
      setIsPlayingState(savedPlay);
    }
    sendOverlayConfigUpdate(
      resolved.id,
      resolved.config,
      resolved.enabled,
      resolved.updatedAt,
      { immediate: true }
    );
  }, [requestedInstanceId, refreshInstancesList]);

  useEffect(() => {
    syncFromStorage();
    if (requestedInstanceId) {
      workspacePersistence.saveEditorState(EDITOR_KEY, {
        activeInstanceId: requestedInstanceId,
      });
    }
  }, [requestedInstanceId, syncFromStorage]);

  useEffect(() => {
    const handleHydrated = () => {
      syncFromStorage();
    };
    const handleRestoreDraft = (event: Event) => {
      const draft = (event as CustomEvent<WorkspaceDraftEntry>).detail;
      if (draft?.editorKey !== EDITOR_KEY) return;
      const draftCfg = draft.payload?.config as
        | Partial<VerticalTextCarouselConfig>
        | undefined;
      if (!draftCfg) return;
      const merged: VerticalTextCarouselConfig = {
        ...configRef.current,
        ...draftCfg,
        id: activeInstance.id,
        type: "vertical-text-carousel",
      };
      setConfig(merged);
      configRef.current = merged;
      overlayStorage.updateOverlayInstance(
        activeInstance.id,
        { config: merged as unknown as Record<string, unknown> },
        { immediate: true, editorKey: EDITOR_KEY }
      );
      overlayStorage.saveVerticalTextCarousel(merged, {
        immediate: true,
        editorKey: EDITOR_KEY,
      });
      showToast("Recovered unsaved Vertical Carousel draft");
    };

    window.addEventListener(WORKSPACE_HYDRATED_EVENT, handleHydrated);
    window.addEventListener("oms-restore-draft", handleRestoreDraft);
    return () => {
      window.removeEventListener(WORKSPACE_HYDRATED_EVENT, handleHydrated);
      window.removeEventListener("oms-restore-draft", handleRestoreDraft);
    };
  }, [activeInstance.id, showToast, syncFromStorage]);

  useEffect(() => {
    return () => {
      if (realtimeTestTimerRef.current) {
        window.clearTimeout(realtimeTestTimerRef.current);
      }
    };
  }, []);

  const persistConfig = useCallback(
    (
      nextConfig: VerticalTextCarouselConfig,
      realtimeOptions?: SendRealtimeOptions
    ) => {
      const saveOpts = {
        immediate: Boolean(realtimeOptions?.immediate),
        editorKey: EDITOR_KEY,
        draftPayload: {
          type: "vertical-text-carousel",
          instanceId: activeInstance.id,
          config: nextConfig,
        },
      };
      const updated = overlayStorage.updateOverlayInstance(
        activeInstance.id,
        {
          config: nextConfig as unknown as Record<string, unknown>,
        },
        saveOpts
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
      overlayStorage.saveVerticalTextCarousel(nextConfig, saveOpts);
    },
    [activeInstance.id, refreshInstancesList]
  );

  const handleUpdate = (
    updater: (prev: VerticalTextCarouselConfig) => VerticalTextCarouselConfig
  ) => {
    const next = updater(configRef.current);
    configRef.current = next;
    setConfig(next);
    persistConfig(next, { debounceMs: 180 });
  };

  const handleApplyPreset = (preset: VerticalTextCarouselPreset) => {
    const prev = configRef.current;
    const next: VerticalTextCarouselConfig = {
      ...prev,
      animation: { ...prev.animation, ...preset.patch.animation },
      typography: { ...prev.typography, ...preset.patch.typography },
      colors: { ...prev.colors, ...preset.patch.colors },
      effects: { ...prev.effects, ...preset.patch.effects },
      background: { ...prev.background, ...preset.patch.background },
    };
    configRef.current = next;
    setConfig(next);
    persistConfig(next, { immediate: true });
    showToast(`Applied "${preset.name}" preset`);
  };

  const handleSave = () => {
    if (config.items.length < 3 || config.items.length > 10) {
      showToast("Minimal 3 dan maksimal 10 text items diperlukan.");
      return;
    }
    persistConfig(config, { immediate: true });
    showToast("Vertical Text Carousel configuration saved");
  };

  const handleResetDefaults = () => {
    const base = structuredClone(DEFAULT_VERTICAL_CAROUSEL_CONFIG);
    const { items, textItems } = ensureTextItems(base.items);
    const fresh: VerticalTextCarouselConfig = {
      ...base,
      id: activeInstance.id,
      items,
      textItems,
    };
    configRef.current = fresh;
    setConfig(fresh);
    persistConfig(fresh, { immediate: true });
    setVirtualStep(0);
    setIsPlaying(true);
    showToast("Reset Vertical Text Carousel to defaults");
  };

  const handleTestCarousel = () => {
    setVirtualStep(0);
    setIsPlaying(true);
    showToast("Carousel reset to item 1 and playing");
  };

  const handleNext = () => {
    setVirtualStep((prev) =>
      config.animation.direction === "down" ? prev - 1 : prev + 1
    );
  };

  const handleResetPlayback = () => {
    setVirtualStep(0);
  };

  const handleToggleEnabled = () => {
    const nextEnabled = !activeInstance.enabled;
    const updated = overlayStorage.updateOverlayInstance(
      activeInstance.id,
      {
        enabled: nextEnabled,
      },
      { immediate: true }
    );
    if (updated) {
      setActiveInstance(updated);
      refreshInstancesList();
      sendOverlayConfigUpdate(
        updated.id,
        updated.config,
        updated.enabled,
        updated.updatedAt,
        { immediate: true }
      );
    }
    showToast(
      `${activeInstance.name} ${nextEnabled ? "enabled" : "disabled"}`
    );
  };

  const handleSelectInstance = (id: string) => {
    workspacePersistence.saveEditorState(EDITOR_KEY, {
      activeInstanceId: id,
    });
    const next = new URLSearchParams(searchParams);
    next.set("instanceId", id);
    setSearchParams(next);
  };

  const handleCreateNewInstance = () => {
    const created = overlayStorage.createOverlayInstance(
      "vertical-text-carousel"
    );
    refreshInstancesList();
    setActiveInstance(created);
    const normalized = normalizeCarouselConfig(created);
    configRef.current = normalized;
    setConfig(normalized);
    workspacePersistence.saveEditorState(EDITOR_KEY, {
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
    const temporaryConfig: VerticalTextCarouselConfig = {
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

  return (
    <div className="space-y-6">
      {/* Breadcrumb & Header */}
      <section className="flex flex-col justify-between gap-4 rounded-xl border border-white/[0.08] bg-[#11131B] px-6 py-5 sm:flex-row sm:items-center">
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
            <Link
              to="/overlays/library"
              className="transition-colors hover:text-zinc-200"
            >
              Overlay Library
            </Link>
            <ChevronRight
              className="h-3.5 w-3.5 text-zinc-600"
              aria-hidden="true"
            />
            <span className="font-medium text-zinc-200">
              Vertical Text Carousel
            </span>
          </nav>

          <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight text-white">
            Vertical Text Carousel
          </h2>
          <p className="mt-1 text-sm text-zinc-400">
            Animated vertical text carousel dengan teks aktif di tengah dan
            efek blur serta transparansi bertingkat.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 rounded-lg border border-white/[0.08] bg-[#090A0F] px-3 py-2 text-xs font-medium">
            <span
              className={`h-2 w-2 rounded-full ${
                isPlaying ? "bg-emerald-400" : "bg-amber-400"
              }`}
              aria-hidden="true"
            />
            <span className={isPlaying ? "text-emerald-400" : "text-amber-300"}>
              {isPlaying ? "Auto Rotating" : "Paused"}
            </span>
          </div>

          <button
            type="button"
            onClick={handleToggleEnabled}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              activeInstance.enabled
                ? "border-white/12 bg-white/[0.04] text-zinc-200 hover:border-white/25 hover:bg-white/[0.08]"
                : "border-emerald-500/35 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
            }`}
          >
            <Power className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{activeInstance.enabled ? "Disable" : "Enable"}</span>
          </button>
        </div>
      </section>

      {/* Left/Center: Live Preview | Right: Settings & Item Editor */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 xl:items-start">
        <div className="space-y-6 xl:col-span-7">
          <VerticalTextCarouselPreview
            config={config}
            isPlaying={isPlaying}
            virtualStep={virtualStep}
            onStepChange={setVirtualStep}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            onReset={handleResetPlayback}
            onTestCarousel={handleTestCarousel}
            onNext={handleNext}
          />

          <OverlayUrlCard
            instance={activeInstance}
            allInstancesOfType={allInstancesOfType}
            onSelectInstance={handleSelectInstance}
            onCreateNewInstance={handleCreateNewInstance}
            onTestRealtime={handleTestRealtime}
          />
        </div>

        <div className="xl:col-span-5">
          <VerticalTextCarouselEditor
            config={config}
            onUpdate={handleUpdate}
            onApplyPreset={handleApplyPreset}
            onSave={handleSave}
            onResetDefaults={handleResetDefaults}
          />
        </div>
      </div>
    </div>
  );
}
