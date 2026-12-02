import { AnimatePresence, motion } from "motion/react";
import {
  Copy,
  ExternalLink,
  MonitorPlay,
  Plus,
  Power,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { resolveOverlayRenderer } from "../components/overlays/renderer/resolveOverlayRenderer";
import { copyTextToClipboard } from "../components/overlays/OverlayUrlCard";
import { useStreamWorkspace } from "../context/StreamWorkspaceContext";
import { getOverlayStyleById } from "../data/overlayStyles";
import { sendOverlayConfigUpdate } from "../services/overlayRealtime";
import { overlayStorage } from "../services/overlayStorage";
import { OverlayInstance, OverlayInstanceType } from "../types/overlay";
import { OverlayConfig } from "../types/stream";
import {
  generateOverlayUrl,
  getOverlayEditorPath,
} from "../utils/overlayUrl";

const TYPE_LABELS: Record<OverlayInstanceType, string> = {
  follow: "Follow Alert",
  comment: "Comment Alert",
  gift: "Gift Alert",
  like: "Like Alert",
  share: "Share Alert",
  subscribe: "Subscribe Alert",
  "running-text": "Running Text",
  "vertical-text-carousel": "Vertical Text Carousel",
};

const ALL_INSTANCE_TYPES: OverlayInstanceType[] = [
  "follow",
  "comment",
  "gift",
  "like",
  "share",
  "subscribe",
  "running-text",
  "vertical-text-carousel",
];

function getInstanceSubtitle(instance: OverlayInstance): string {
  if (instance.type === "running-text") {
    return "Style: Horizontal Ticker";
  }
  if (instance.type === "vertical-text-carousel") {
    return "Style: Vertical Carousel";
  }
  const cfg = instance.config as Partial<OverlayConfig>;
  const style = cfg.styleId ? getOverlayStyleById(cfg.styleId) : undefined;
  return `Style: ${style?.name ?? "Default"}`;
}

export function OverlayInstancesPage() {
  const navigate = useNavigate();
  const { showToast } = useStreamWorkspace();
  const [instances, setInstances] = useState<OverlayInstance[]>(() =>
    overlayStorage.getAllOverlayInstances()
  );
  const [filterType, setFilterType] = useState<"all" | OverlayInstanceType>(
    "all"
  );
  const [newInstanceType, setNewInstanceType] =
    useState<OverlayInstanceType>("gift");
  const [previewInstance, setPreviewInstance] =
    useState<OverlayInstance | null>(null);

  const filteredInstances = useMemo(() => {
    if (filterType === "all") return instances;
    return instances.filter((inst) => inst.type === filterType);
  }, [instances, filterType]);

  const refreshInstances = () => {
    setInstances(overlayStorage.getAllOverlayInstances());
  };

  const handleCreate = () => {
    const created = overlayStorage.createOverlayInstance(newInstanceType);
    refreshInstances();
    showToast(`Created "${created.name}"`);
    navigate(getOverlayEditorPath(created.type, created.id));
  };

  const handleToggleEnabled = (instance: OverlayInstance) => {
    const updated = overlayStorage.updateOverlayInstance(instance.id, {
      enabled: !instance.enabled,
    });
    if (updated) {
      sendOverlayConfigUpdate(
        updated.id,
        updated.config,
        updated.enabled,
        updated.updatedAt,
        { immediate: true }
      );
    }
    refreshInstances();
    showToast(
      `${instance.name} ${!instance.enabled ? "enabled" : "disabled"}`
    );
  };

  const handleDelete = (instance: OverlayInstance) => {
    overlayStorage.deleteOverlayInstance(instance.id);
    refreshInstances();
    showToast(`Deleted "${instance.name}"`);
  };

  const handleCopyUrl = async (instance: OverlayInstance) => {
    sendOverlayConfigUpdate(
      instance.id,
      instance.config,
      instance.enabled,
      instance.updatedAt,
      { immediate: true }
    );
    const url = generateOverlayUrl(instance.type, instance.id);
    await copyTextToClipboard(url);
    showToast("Overlay URL copied!");
  };

  return (
    <div className="space-y-6">
      {/* Header & Quick Create */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-white/[0.08] bg-[#11131B] px-6 py-5 lg:flex-row lg:items-center">
        <div>
          <h2 className="font-display text-xl font-semibold text-white">
            Overlay Instances
          </h2>
          <p className="mt-1 text-sm text-zinc-400">
            Kelola setiap overlay secara terpisah dan salin URL uniknya untuk
            OBS atau TikTok LIVE Studio.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Select overlay type to create"
            value={newInstanceType}
            onChange={(e) =>
              setNewInstanceType(e.target.value as OverlayInstanceType)
            }
            className="rounded-lg border border-white/12 bg-[#090A0F] px-3 py-2 text-xs font-medium text-white focus:border-[#7C5CFF] focus:outline-none"
          >
            {ALL_INSTANCE_TYPES.map((t) => (
              <option key={t} value={t}>
                {TYPE_LABELS[t]}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleCreate}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#7C5CFF] px-4 py-2 text-xs font-medium text-white shadow-[0_0_18px_rgba(124,92,255,0.28)] transition-colors hover:bg-[#6D4AFF] whitespace-nowrap cursor-pointer"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Create Overlay</span>
          </button>
        </div>
      </div>

      {/* Type Filter Bar */}
      <div
        role="tablist"
        aria-label="Filter overlay instances by type"
        className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-white/[0.08] bg-[#11131B] p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={filterType === "all"}
          onClick={() => setFilterType("all")}
          className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            filterType === "all"
              ? "bg-[#7C5CFF] text-white shadow-sm"
              : "text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-100"
          }`}
        >
          All ({instances.length})
        </button>

        {ALL_INSTANCE_TYPES.map((t) => {
          const active = filterType === t;
          return (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilterType(t)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? "bg-[#7C5CFF] text-white shadow-sm"
                  : "text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-100"
              }`}
            >
              {TYPE_LABELS[t]}
            </button>
          );
        })}
      </div>

      {/* Instances Grid */}
      {filteredInstances.length === 0 ? (
        <div className="rounded-xl border border-white/[0.08] bg-[#11131B] px-6 py-12 text-center">
          <p className="font-display text-sm font-medium text-white">
            Belum ada instance untuk kategori ini
          </p>
          <p className="mt-1 text-xs text-zinc-400">
            Klik Create Overlay untuk membuat instance dengan URL uniknya
            sendiri.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredInstances.map((instance) => {
            const Renderer = resolveOverlayRenderer(instance.type);
            const url = generateOverlayUrl(instance.type, instance.id);

            return (
              <article
                key={instance.id}
                className="flex flex-col justify-between overflow-hidden rounded-xl border border-white/[0.08] bg-[#11131B] transition-colors hover:border-[#7C5CFF]/35"
              >
                {/* 16:9 Live Preview Thumbnail */}
                <div className="relative aspect-video w-full overflow-hidden border-b border-white/[0.07] bg-[radial-gradient(circle_at_50%_40%,rgba(124,92,255,0.12),transparent_70%),#090A0F]">
                  <Renderer instance={instance} compact />
                  <span className="pointer-events-none absolute top-2.5 left-2.5 rounded border border-white/10 bg-[#0C0E14]/85 px-2 py-0.5 font-mono text-[10px] text-zinc-400">
                    {instance.id}
                  </span>
                </div>

                {/* Details */}
                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="truncate font-display text-sm font-semibold text-white">
                          {instance.name}
                        </h3>
                        <p className="mt-0.5 text-xs text-zinc-400">
                          {TYPE_LABELS[instance.type]} ·{" "}
                          {getInstanceSubtitle(instance)}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleToggleEnabled(instance)}
                        title="Toggle enabled"
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium transition-colors hover:bg-white/[0.06] cursor-pointer"
                      >
                        <span
                          className={`h-2 w-2 rounded-full ${
                            instance.enabled ? "bg-emerald-400" : "bg-zinc-500"
                          }`}
                          aria-hidden="true"
                        />
                        <span
                          className={
                            instance.enabled
                              ? "text-emerald-400"
                              : "text-zinc-400"
                          }
                        >
                          {instance.enabled ? "Active" : "Disabled"}
                        </span>
                      </button>
                    </div>

                    <div className="mt-3 truncate rounded-md border border-white/[0.06] bg-[#090A0F] px-2.5 py-1.5 font-mono text-[11px] text-zinc-400">
                      {url}
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/[0.07] pt-3.5">
                    <button
                      type="button"
                      onClick={() => setPreviewInstance(instance)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-white/20 hover:bg-white/[0.07] hover:text-white whitespace-nowrap cursor-pointer"
                    >
                      <MonitorPlay className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Preview</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        navigate(
                          getOverlayEditorPath(instance.type, instance.id)
                        )
                      }
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-[#7C5CFF]/40 hover:bg-[#7C5CFF]/12 hover:text-white whitespace-nowrap cursor-pointer"
                    >
                      <SlidersHorizontal
                        className="h-3.5 w-3.5"
                        aria-hidden="true"
                      />
                      <span>Customize</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopyUrl(instance)}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#7C5CFF] px-3 py-1.5 text-xs font-medium text-white shadow-[0_0_14px_rgba(124,92,255,0.22)] transition-colors hover:bg-[#6D4AFF] whitespace-nowrap cursor-pointer"
                    >
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Copy URL</span>
                    </button>

                    <a
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Open standalone overlay"
                      aria-label={`Open ${instance.name} in new tab`}
                      className="inline-flex items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] p-1.5 text-zinc-300 transition-colors hover:border-white/25 hover:bg-white/[0.08] hover:text-white"
                    >
                      <ExternalLink
                        className="h-3.5 w-3.5"
                        aria-hidden="true"
                      />
                    </a>

                    <button
                      type="button"
                      onClick={() => handleToggleEnabled(instance)}
                      title={instance.enabled ? "Disable" : "Enable"}
                      aria-label={`${instance.enabled ? "Disable" : "Enable"} ${instance.name}`}
                      className="inline-flex items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] p-1.5 text-zinc-300 transition-colors hover:border-white/25 hover:bg-white/[0.08] hover:text-white cursor-pointer"
                    >
                      <Power className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(instance)}
                      title="Delete instance"
                      aria-label={`Delete ${instance.name}`}
                      className="inline-flex items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] p-1.5 text-zinc-400 transition-colors hover:border-red-500/35 hover:bg-red-500/15 hover:text-red-300 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Preview Modal */}
      <AnimatePresence>
        {previewInstance && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Overlay Instance Preview"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="fixed inset-0 bg-black/75 backdrop-blur-xs"
              onClick={() => setPreviewInstance(null)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 w-full max-w-3xl overflow-hidden rounded-xl border border-white/[0.1] bg-[#11131B] p-5 shadow-[0_24px_60px_rgba(0,0,0,0.7)]"
            >
              <div className="mb-4 flex items-center justify-between gap-4">
                <div>
                  <h3 className="font-display text-base font-semibold text-white">
                    {previewInstance.name}
                  </h3>
                  <p className="mt-0.5 font-mono text-xs text-zinc-400">
                    {generateOverlayUrl(
                      previewInstance.type,
                      previewInstance.id
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewInstance(null)}
                  className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/[0.06] hover:text-white cursor-pointer"
                  aria-label="Close preview"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div
                className="aspect-video w-full overflow-hidden rounded-lg border border-white/[0.1]"
                style={{
                  backgroundImage:
                    "linear-gradient(45deg, #161925 25%, transparent 25%), linear-gradient(-45deg, #161925 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #161925 75%), linear-gradient(-45deg, transparent 75%, #161925 75%)",
                  backgroundSize: "24px 24px",
                  backgroundPosition: "0 0, 0 12px, 12px -12px, -12px 0",
                  backgroundColor: "#0A0C12",
                }}
              >
                {(() => {
                  const Renderer = resolveOverlayRenderer(previewInstance.type);
                  return <Renderer instance={previewInstance} />;
                })()}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5">
                <button
                  type="button"
                  onClick={() => handleCopyUrl(previewInstance)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-zinc-200 hover:bg-white/[0.08] cursor-pointer"
                >
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copy URL</span>
                </button>

                <div className="flex items-center gap-2">
                  <a
                    href={generateOverlayUrl(
                      previewInstance.type,
                      previewInstance.id
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-zinc-200 hover:bg-white/[0.08]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Open Overlay</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      const target = getOverlayEditorPath(
                        previewInstance.type,
                        previewInstance.id
                      );
                      setPreviewInstance(null);
                      navigate(target);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#7C5CFF] px-4 py-2 text-xs font-medium text-white hover:bg-[#6D4AFF] cursor-pointer"
                  >
                    <SlidersHorizontal
                      className="h-3.5 w-3.5"
                      aria-hidden="true"
                    />
                    <span>Customize</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
