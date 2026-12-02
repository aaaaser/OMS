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
  DEFAULT_VERTICAL_CAROUSEL_CONFIG,
  OverlayInstance,
  VerticalTextCarouselConfig,
  VerticalTextCarouselPreset,
} from "../../types/overlay";

function resolveCarouselInstance(
  instanceId: string | null
): OverlayInstance {
  if (instanceId) {
    const found = overlayStorage.getOverlayInstance(instanceId);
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
  return {
    ...base,
    ...raw,
    id: instance.id,
    type: "vertical-text-carousel",
    items:
      Array.isArray(raw.items) && raw.items.length >= 3
        ? raw.items.slice(0, 10)
        : base.items,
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
  const [isPlaying, setIsPlaying] = useState(true);
  const [virtualStep, setVirtualStep] = useState(0);
  const realtimeTestTimerRef = useRef<number | null>(null);

  const refreshInstancesList = useCallback(() => {
    setAllInstancesOfType(
      overlayStorage.getOverlayInstancesByType("vertical-text-carousel")
    );
  }, []);

  useEffect(() => {
    const resolved = resolveCarouselInstance(requestedInstanceId);
    setActiveInstance(resolved);
    setConfig(normalizeCarouselConfig(resolved));
    refreshInstancesList();
    sendOverlayConfigUpdate(
      resolved.id,
      resolved.config,
      resolved.enabled,
      resolved.updatedAt,
      { immediate: true }
    );
  }, [requestedInstanceId, refreshInstancesList]);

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
      const updated = overlayStorage.updateOverlayInstance(activeInstance.id, {
        config: nextConfig as unknown as Record<string, unknown>,
      });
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
      overlayStorage.saveVerticalTextCarousel(nextConfig);
    },
    [activeInstance.id, refreshInstancesList]
  );

  const handleUpdate = (
    updater: (prev: VerticalTextCarouselConfig) => VerticalTextCarouselConfig
  ) => {
    setConfig((prev) => {
      const next = updater(prev);
      persistConfig(next, { debounceMs: 180 });
      return next;
    });
  };

  const handleApplyPreset = (preset: VerticalTextCarouselPreset) => {
    setConfig((prev) => {
      const next: VerticalTextCarouselConfig = {
        ...prev,
        animation: { ...prev.animation, ...preset.patch.animation },
        typography: { ...prev.typography, ...preset.patch.typography },
        colors: { ...prev.colors, ...preset.patch.colors },
        effects: { ...prev.effects, ...preset.patch.effects },
        background: { ...prev.background, ...preset.patch.background },
      };
      persistConfig(next, { immediate: true });
      return next;
    });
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
    const fresh = structuredClone(DEFAULT_VERTICAL_CAROUSEL_CONFIG);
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
    const updated = overlayStorage.updateOverlayInstance(activeInstance.id, {
      enabled: nextEnabled,
    });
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
    setConfig(normalizeCarouselConfig(created));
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
