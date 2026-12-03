import {
  CheckCircle2,
  Download,
  FolderOpen,
  Palette,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { OverlayAlertRenderer } from "../components/overlays/OverlayAlertRenderer";
import { OverlayStyleGrid } from "../components/overlays/OverlayStyleGrid";
import { useStreamWorkspace } from "../context/StreamWorkspaceContext";
import { ALL_OVERLAY_STYLES } from "../data/overlayStyles";
import type { OverlayEventType, OverlayStyle } from "../types/stream";

type StyleBucket = "built-in" | "custom" | "imported";

type OmsStylePackageClient = {
  format: "omsstyle/1.0";
  manifest: {
    id: string;
    name: string;
    version: string;
    author: string;
    eventType: OverlayEventType;
    description: string;
    createdAt: string;
  };
  config: {
    variant: OverlayStyle["variant"];
    accentColor: string;
    defaultBgColor: string;
    typography?: {
      fontFamily?: string;
      fontSize?: number;
      fontWeight?: string;
      color?: string;
    };
    background?: {
      enabled?: boolean;
      color?: string;
      opacity?: number;
    };
    animation?: {
      entrance?: string;
      exit?: string;
      duration?: number;
    };
  };
  preview?: {
    mimeType: string;
    dataBase64: string;
  };
};

type ListedOmsStyleClient = {
  bucket: StyleBucket;
  package: OmsStylePackageClient;
  filename?: string;
};

type StylesApiResponse = {
  builtIn: ListedOmsStyleClient[];
  custom: ListedOmsStyleClient[];
  imported: ListedOmsStyleClient[];
};

const EVENT_TYPES: OverlayEventType[] = [
  "follow",
  "comment",
  "gift",
  "like",
  "share",
  "subscribe",
];

function toOverlayStyle(pkg: OmsStylePackageClient): OverlayStyle {
  return {
    id: pkg.manifest.id,
    name: pkg.manifest.name,
    eventType: pkg.manifest.eventType,
    description: pkg.manifest.description,
    active: false,
    variant: pkg.config.variant,
    accentColor: pkg.config.accentColor,
    defaultBgColor: pkg.config.defaultBgColor,
  };
}

export function StylesPage() {
  const navigate = useNavigate();
  const {
    eventConfigs,
    selectEventStyle,
    updateEventConfig,
    saveEventConfig,
    showToast,
  } = useStreamWorkspace();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedEventFilter, setSelectedEventFilter] = useState<
    "all" | OverlayEventType
  >("all");
  const [serverStyles, setServerStyles] = useState<StylesApiResponse | null>(
    null
  );
  const [statusError, setStatusError] = useState<string | null>(null);
  const [isSavePanelOpen, setIsSavePanelOpen] = useState(false);
  const [saveEventType, setSaveEventType] = useState<OverlayEventType>("gift");
  const [saveName, setSaveName] = useState("");
  const [saveAuthor, setSaveAuthor] = useState("Creator");
  const [saveDescription, setSaveDescription] = useState("");
  const [busyAction, setBusyAction] = useState(false);

  const loadStylesFromServer = useCallback(async () => {
    try {
      const res = await fetch("/api/styles");
      if (!res.ok) return;
      const data = (await res.json()) as StylesApiResponse;
      setServerStyles(data);
    } catch {
      // Static fallback gracefully uses ALL_OVERLAY_STYLES
    }
  }, []);

  useEffect(() => {
    void loadStylesFromServer();
  }, [loadStylesFromServer]);

  const builtInStyles = useMemo(() => {
    if (serverStyles?.builtIn && serverStyles.builtIn.length > 0) {
      const byId = new Map<string, OverlayStyle>();
      for (const s of ALL_OVERLAY_STYLES) {
        byId.set(s.id, s);
      }
      for (const item of serverStyles.builtIn) {
        byId.set(item.package.manifest.id, toOverlayStyle(item.package));
      }
      return Array.from(byId.values());
    }
    return ALL_OVERLAY_STYLES;
  }, [serverStyles]);

  const filteredBuiltIn = useMemo(() => {
    if (selectedEventFilter === "all") return builtInStyles;
    return builtInStyles.filter((s) => s.eventType === selectedEventFilter);
  }, [builtInStyles, selectedEventFilter]);

  const customAndImported = useMemo(() => {
    if (!serverStyles) return [];
    const list = [...serverStyles.custom, ...serverStyles.imported];
    if (selectedEventFilter === "all") return list;
    return list.filter(
      (item) => item.package.manifest.eventType === selectedEventFilter
    );
  }, [serverStyles, selectedEventFilter]);

  const selectedByEvent = useMemo(() => {
    const map: Record<string, string> = {};
    for (const type of EVENT_TYPES) {
      map[type] = eventConfigs[type].styleId;
    }
    return map;
  }, [eventConfigs]);

  const applyPackageStyle = (pkg: OmsStylePackageClient) => {
    const type = pkg.manifest.eventType;
    selectEventStyle(type, pkg.manifest.id);

    if (
      pkg.config.typography ||
      pkg.config.background ||
      pkg.config.animation
    ) {
      updateEventConfig(type, (prev) => ({
        ...prev,
        styleId: pkg.manifest.id,
        typography: {
          ...prev.typography,
          ...(pkg.config.typography?.fontFamily
            ? { fontFamily: pkg.config.typography.fontFamily }
            : {}),
          ...(typeof pkg.config.typography?.fontSize === "number"
            ? { fontSize: pkg.config.typography.fontSize }
            : {}),
          ...(pkg.config.typography?.color
            ? { color: pkg.config.typography.color }
            : {}),
        },
        background: {
          ...prev.background,
          color: pkg.config.background?.color ?? pkg.config.defaultBgColor,
          ...(typeof pkg.config.background?.enabled === "boolean"
            ? { enabled: pkg.config.background.enabled }
            : {}),
          ...(typeof pkg.config.background?.opacity === "number"
            ? { opacity: pkg.config.background.opacity }
            : {}),
        },
        animation: {
          ...prev.animation,
          ...(typeof pkg.config.animation?.duration === "number"
            ? { duration: pkg.config.animation.duration }
            : {}),
        },
      }));
      saveEventConfig(type);
    }

    showToast(`Applied style "${pkg.manifest.name}" to ${type} alerts`);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setStatusError(null);
    setBusyAction(true);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      const res = await fetch("/api/styles/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed),
      });
      const data = (await res.json()) as {
        style?: ListedOmsStyleClient;
        error?: string;
      };
      if (!res.ok) {
        setStatusError(data.error ?? "Failed to import .omsstyle file.");
        return;
      }
      await loadStylesFromServer();
      showToast(
        `Imported "${data.style?.package.manifest.name ?? file.name}" into styles/imported`
      );
    } catch {
      setStatusError(
        "Invalid .omsstyle file. Please select a valid Oh My Stream .omsstyle JSON package."
      );
    } finally {
      setBusyAction(false);
    }
  };

  const handleSaveCustomStyle = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusError(null);
    setBusyAction(true);

    const activeConfig = eventConfigs[saveEventType];
    const baseStyle =
      ALL_OVERLAY_STYLES.find((s) => s.id === activeConfig.styleId) ??
      ALL_OVERLAY_STYLES.find((s) => s.eventType === saveEventType);

    const cleanName = saveName.trim() || `${saveEventType} Custom`;
    const slug = `${saveEventType}-${cleanName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 32)}-${Date.now().toString(36).slice(-4)}`;

    const pkg: OmsStylePackageClient = {
      format: "omsstyle/1.0",
      manifest: {
        id: slug,
        name: cleanName,
        version: "1.0.0",
        author: saveAuthor.trim() || "Creator",
        eventType: saveEventType,
        description:
          saveDescription.trim() ||
          `Custom ${saveEventType} style exported from Oh My Stream.`,
        createdAt: new Date().toISOString(),
      },
      config: {
        variant: baseStyle?.variant ?? "neon",
        accentColor: baseStyle?.accentColor ?? "#7C5CFF",
        defaultBgColor: activeConfig.background.color,
        typography: {
          fontFamily: activeConfig.typography.fontFamily,
          fontSize: activeConfig.typography.fontSize,
          fontWeight: activeConfig.typography.fontWeight,
          color: activeConfig.typography.color,
        },
        background: {
          enabled: activeConfig.background.enabled,
          color: activeConfig.background.color,
          opacity: activeConfig.background.opacity,
        },
        animation: {
          entrance: activeConfig.animation.entrance,
          exit: activeConfig.animation.exit,
          duration: activeConfig.animation.duration,
        },
      },
    };

    try {
      const res = await fetch("/api/styles/custom", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(pkg),
      });
      const data = (await res.json()) as {
        style?: ListedOmsStyleClient;
        error?: string;
      };
      if (!res.ok) {
        setStatusError(data.error ?? "Unable to save custom .omsstyle.");
        return;
      }
      setSaveName("");
      setSaveDescription("");
      setIsSavePanelOpen(false);
      await loadStylesFromServer();
      showToast(`Saved custom style "${cleanName}" to styles/custom`);
    } catch {
      setStatusError("Unable to reach local OMS server to save custom style.");
    } finally {
      setBusyAction(false);
    }
  };

  const handleExportStyle = (styleId: string) => {
    window.location.assign(
      `/api/styles/export/${encodeURIComponent(styleId)}`
    );
  };

  const handleDeleteStyle = async (
    bucket: "custom" | "imported",
    id: string,
    name: string
  ) => {
    setBusyAction(true);
    try {
      const res = await fetch(
        `/api/styles/${bucket}/${encodeURIComponent(id)}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        await loadStylesFromServer();
        showToast(`Removed "${name}"`);
      }
    } finally {
      setBusyAction(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Toolbar */}
      <section className="rounded-xl border border-white/[0.08] bg-[#11131B] p-5">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <div className="flex items-center gap-2">
              <Palette className="h-4 w-4 text-[#A78BFA]" aria-hidden="true" />
              <h2 className="font-display text-base font-semibold text-white">
                .omsstyle Style Packages
              </h2>
            </div>
            <p className="mt-1 text-xs text-zinc-400">
              Manage built-in presets, save custom alert styles, or import and
              export portable <span className="font-mono text-zinc-300">.omsstyle</span>{" "}
              packages locally without scripts or external servers.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <input
              ref={fileInputRef}
              type="file"
              accept=".omsstyle,.json"
              onChange={handleImportFile}
              className="hidden"
            />
            <button
              type="button"
              disabled={busyAction}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-zinc-100 transition-colors hover:border-[#7C5CFF]/45 hover:bg-[#7C5CFF]/15 hover:text-white disabled:opacity-50 cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Import .omsstyle</span>
            </button>

            <button
              type="button"
              onClick={() => setIsSavePanelOpen((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#7C5CFF] px-3.5 py-2 text-xs font-medium text-white shadow-[0_0_18px_rgba(124,92,255,0.25)] transition-colors hover:bg-[#6D4AFF] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Save Current as .omsstyle</span>
            </button>
          </div>
        </div>

        {statusError && (
          <div className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200">
            {statusError}
          </div>
        )}

        {isSavePanelOpen && (
          <form
            onSubmit={handleSaveCustomStyle}
            className="mt-5 grid grid-cols-1 gap-4 rounded-xl border border-[#7C5CFF]/30 bg-[#090A0F] p-4 sm:grid-cols-2"
          >
            <div>
              <label
                htmlFor="omsstyle-event-type"
                className="block text-xs font-medium text-zinc-300"
              >
                Source Event Config
              </label>
              <select
                id="omsstyle-event-type"
                value={saveEventType}
                onChange={(e) =>
                  setSaveEventType(e.target.value as OverlayEventType)
                }
                className="mt-1.5 w-full rounded-lg border border-white/12 bg-[#11131B] px-3 py-2 text-xs text-white focus:border-[#7C5CFF] focus:outline-none"
              >
                {EVENT_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type.charAt(0).toUpperCase() + type.slice(1)} Alert
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="omsstyle-name"
                className="block text-xs font-medium text-zinc-300"
              >
                Style Name
              </label>
              <input
                id="omsstyle-name"
                type="text"
                required
                maxLength={60}
                placeholder="e.g. Midnight Gold Gift"
                value={saveName}
                onChange={(e) => setSaveName(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-white/12 bg-[#11131B] px-3 py-2 text-xs text-white focus:border-[#7C5CFF] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="omsstyle-author"
                className="block text-xs font-medium text-zinc-300"
              >
                Author
              </label>
              <input
                id="omsstyle-author"
                type="text"
                maxLength={60}
                value={saveAuthor}
                onChange={(e) => setSaveAuthor(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-white/12 bg-[#11131B] px-3 py-2 text-xs text-white focus:border-[#7C5CFF] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="omsstyle-desc"
                className="block text-xs font-medium text-zinc-300"
              >
                Description
              </label>
              <input
                id="omsstyle-desc"
                type="text"
                maxLength={200}
                placeholder="Short summary for this overlay theme"
                value={saveDescription}
                onChange={(e) => setSaveDescription(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-white/12 bg-[#11131B] px-3 py-2 text-xs text-white focus:border-[#7C5CFF] focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 sm:col-span-2">
              <button
                type="button"
                onClick={() => setIsSavePanelOpen(false)}
                className="rounded-lg border border-white/12 px-3.5 py-1.5 text-xs font-medium text-zinc-300 hover:bg-white/[0.04] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busyAction}
                className="rounded-lg bg-[#7C5CFF] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#6D4AFF] disabled:opacity-50 cursor-pointer"
              >
                Save to styles/custom
              </button>
            </div>
          </form>
        )}

        {/* Filter Bar */}
        <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-white/[0.07] pt-4">
          <button
            type="button"
            onClick={() => setSelectedEventFilter("all")}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              selectedEventFilter === "all"
                ? "bg-[#7C5CFF] text-white"
                : "border border-white/10 bg-white/[0.03] text-zinc-300 hover:bg-white/[0.06]"
            }`}
          >
            All Events
          </button>
          {EVENT_TYPES.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setSelectedEventFilter(type)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition-colors cursor-pointer ${
                selectedEventFilter === type
                  ? "bg-[#7C5CFF] text-white"
                  : "border border-white/10 bg-white/[0.03] text-zinc-300 hover:bg-white/[0.06]"
              }`}
            >
              {type}
            </button>
          ))}
        </div>
      </section>

      {/* Custom & Imported Packages */}
      {customAndImported.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <FolderOpen className="h-4 w-4 text-[#A78BFA]" aria-hidden="true" />
            <h3 className="font-display text-sm font-semibold text-white">
              Custom & Imported Packages ({customAndImported.length})
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {customAndImported.map((item) => {
              const pkg = item.package;
              const style = toOverlayStyle(pkg);
              const isSelected =
                eventConfigs[pkg.manifest.eventType].styleId ===
                pkg.manifest.id;
              return (
                <article
                  key={`${item.bucket}-${pkg.manifest.id}`}
                  className={`flex flex-col justify-between overflow-hidden rounded-xl border ${
                    isSelected
                      ? "border-[#7C5CFF] bg-[#141724]"
                      : "border-white/[0.08] bg-[#11131B]"
                  }`}
                >
                  <div className="relative flex aspect-video w-full flex-col items-center justify-center overflow-hidden border-b border-white/[0.07] bg-[#090A0F] p-3">
                    {pkg.preview ? (
                      <img
                        src={`data:${pkg.preview.mimeType};base64,${pkg.preview.dataBase64}`}
                        alt={pkg.manifest.name}
                        className="h-full w-full rounded-lg object-contain"
                      />
                    ) : (
                      <OverlayAlertRenderer style={style} compact />
                    )}
                    <span className="absolute top-2.5 left-2.5 rounded border border-white/12 bg-black/70 px-2 py-0.5 font-mono text-[10px] text-zinc-300 uppercase">
                      {item.bucket}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="truncate font-display text-sm font-semibold text-white">
                          {pkg.manifest.name}
                        </h4>
                        {isSelected && (
                          <CheckCircle2
                            className="h-4 w-4 shrink-0 text-emerald-400"
                            aria-hidden="true"
                          />
                        )}
                      </div>
                      <p className="mt-1 font-mono text-[11px] text-zinc-400">
                        {pkg.manifest.eventType} · by {pkg.manifest.author} · v
                        {pkg.manifest.version}
                      </p>
                      <p className="mt-2 line-clamp-2 text-xs text-zinc-400">
                        {pkg.manifest.description}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center gap-2 border-t border-white/[0.07] pt-3">
                      <button
                        type="button"
                        onClick={() => applyPackageStyle(pkg)}
                        className="flex-1 rounded-lg bg-[#7C5CFF] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#6D4AFF] cursor-pointer"
                      >
                        Apply
                      </button>
                      <button
                        type="button"
                        title="Export .omsstyle"
                        onClick={() => handleExportStyle(pkg.manifest.id)}
                        className="rounded-lg border border-white/12 bg-white/[0.04] p-1.5 text-zinc-300 hover:text-white cursor-pointer"
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      {(item.bucket === "custom" ||
                        item.bucket === "imported") && (
                        <button
                          type="button"
                          title="Delete package"
                          onClick={() =>
                            void handleDeleteStyle(
                              item.bucket as "custom" | "imported",
                              pkg.manifest.id,
                              pkg.manifest.name
                            )
                          }
                          className="rounded-lg border border-white/12 bg-white/[0.04] p-1.5 text-zinc-400 hover:border-red-500/40 hover:text-red-300 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Built-in Style Grid */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-sm font-semibold text-white">
            Built-in Styles ({filteredBuiltIn.length})
          </h3>
          <span className="text-xs text-zinc-400">
            Select a preset or customize it in the alert editor
          </span>
        </div>

        <OverlayStyleGrid
          styles={filteredBuiltIn}
          selectedByEvent={selectedByEvent}
          onSelect={(style) => selectEventStyle(style.eventType, style.id)}
          onCustomize={(style) => {
            selectEventStyle(style.eventType, style.id);
            navigate(`/overlays/alerts/${style.eventType}`);
          }}
        />
      </section>
    </div>
  );
}
