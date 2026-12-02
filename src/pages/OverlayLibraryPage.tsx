import { AnimatePresence, motion } from "motion/react";
import {
  Link2,
  MonitorPlay,
  Plus,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { OverlayStyleGrid } from "../components/overlays/OverlayStyleGrid";
import { RunningTextRenderer } from "../components/overlays/running-text/RunningText";
import { VerticalTextCarouselRenderer } from "../components/overlays/vertical-text-carousel/VerticalTextCarousel";
import { useStreamWorkspace } from "../context/StreamWorkspaceContext";
import {
  DEFAULT_OVERLAY_CONFIGS,
  OVERLAY_EVENT_META,
  OVERLAY_EVENT_ORDER,
} from "../data/overlayMockData";
import { ALL_OVERLAY_STYLES } from "../data/overlayStyles";
import { overlayStorage } from "../services/overlayStorage";
import { OverlayInstanceType } from "../types/overlay";
import { OverlayEventType, OverlayStyle } from "../types/stream";
import { getOverlayEditorPath } from "../utils/overlayUrl";

type LibraryFilter = "all" | OverlayEventType;

const QUICK_CREATE_TYPES: { type: OverlayInstanceType; label: string }[] = [
  { type: "follow", label: "Follow Alert" },
  { type: "comment", label: "Comment Alert" },
  { type: "gift", label: "Gift Alert" },
  { type: "like", label: "Like Alert" },
  { type: "share", label: "Share Alert" },
  { type: "subscribe", label: "Subscribe Alert" },
  { type: "running-text", label: "Running Text" },
  { type: "vertical-text-carousel", label: "Vertical Text Carousel" },
];

export function OverlayLibraryPage() {
  const navigate = useNavigate();
  const { eventConfigs, selectEventStyle, showToast } = useStreamWorkspace();
  const [filter, setFilter] = useState<LibraryFilter>("all");
  const [search, setSearch] = useState("");
  const [previewModalType, setPreviewModalType] = useState<
    "vertical-text-carousel" | "running-text" | null
  >(null);

  const carouselConfig = useMemo(
    () => overlayStorage.loadVerticalTextCarousel(),
    []
  );

  const runningTextConfig = useMemo(
    () => overlayStorage.loadRunningText(),
    []
  );

  const selectedByEvent = useMemo(() => {
    return {
      follow: eventConfigs.follow.styleId,
      comment: eventConfigs.comment.styleId,
      gift: eventConfigs.gift.styleId,
      like: eventConfigs.like.styleId,
      share: eventConfigs.share.styleId,
      subscribe: eventConfigs.subscribe.styleId,
    };
  }, [eventConfigs]);

  const showVerticalCarouselCard = useMemo(() => {
    if (filter !== "all") return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      "vertical text carousel".includes(q) ||
      "animated vertical text carousel overlay".includes(q) ||
      "carousel".includes(q)
    );
  }, [filter, search]);

  const showRunningTextCard = useMemo(() => {
    if (filter !== "all") return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      "running text".includes(q) ||
      "ticker".includes(q) ||
      "continuous horizontal scrolling text overlay".includes(q)
    );
  }, [filter, search]);

  const showInteractiveSection = showVerticalCarouselCard || showRunningTextCard;

  const filteredStyles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ALL_OVERLAY_STYLES.filter((style) => {
      const matchesEvent = filter === "all" || style.eventType === filter;
      const matchesSearch =
        !q ||
        style.name.toLowerCase().includes(q) ||
        style.eventType.toLowerCase().includes(q) ||
        style.description.toLowerCase().includes(q);
      return matchesEvent && matchesSearch;
    });
  }, [filter, search]);

  const handleSelect = (style: OverlayStyle) => {
    selectEventStyle(style.eventType, style.id);
  };

  const handleCustomize = (style: OverlayStyle) => {
    selectEventStyle(style.eventType, style.id);
    navigate(`/overlays/alerts/${style.eventType}?customize=1`);
  };

  const handleCreateInstance = (
    type: OverlayInstanceType,
    customStyle?: OverlayStyle
  ) => {
    let customConfig: Record<string, unknown> | undefined;
    let customName: string | undefined;

    if (customStyle && type !== "running-text" && type !== "vertical-text-carousel") {
      const base = structuredClone(DEFAULT_OVERLAY_CONFIGS[type as OverlayEventType]);
      customConfig = {
        ...base,
        styleId: customStyle.id,
        background: {
          ...base.background,
          color: customStyle.defaultBgColor ?? base.background.color,
        },
      };
      customName = `${OVERLAY_EVENT_META[type as OverlayEventType].label} Alert — ${customStyle.name}`;
    }

    const created = overlayStorage.createOverlayInstance(
      type,
      customName,
      customConfig
    );
    showToast(`Created "${created.name}"`);
    navigate(getOverlayEditorPath(type, created.id));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-xl font-semibold text-white">
            Overlay Library
          </h2>
          <p className="mt-1 text-sm text-zinc-400">
            Browse all{" "}
            <span className="font-mono text-zinc-200 tabular-nums">
              {ALL_OVERLAY_STYLES.length}
            </span>{" "}
            alert styles and interactive overlay templates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate("/overlays/instances")}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.03] px-3.5 py-2 text-xs font-medium text-zinc-200 transition-colors hover:border-[#7C5CFF]/40 hover:bg-[#7C5CFF]/12 hover:text-white whitespace-nowrap cursor-pointer"
          >
            <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Overlay Instances</span>
          </button>

          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search styles..."
              aria-label="Search overlay styles"
              className="w-full rounded-lg border border-white/[0.08] bg-[#11131B] py-2 pr-3 pl-9 text-xs text-white placeholder-zinc-500 transition-colors focus:border-[#7C5CFF] focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Quick Create Individual Overlay Instance Bar */}
      <section className="rounded-xl border border-white/[0.08] bg-[#11131B] p-4">
        <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
          <div>
            <h3 className="font-display text-xs font-semibold tracking-wide text-zinc-200 uppercase">
              Create New Overlay Instance
            </h3>
            <p className="mt-0.5 text-xs text-zinc-400">
              Buat instance baru dengan URL Browser Source unik untuk dipakai
              terpisah di OBS atau TikTok LIVE Studio.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {QUICK_CREATE_TYPES.map((item) => (
              <button
                key={item.type}
                type="button"
                onClick={() => handleCreateInstance(item.type)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#090A0F] px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-[#7C5CFF]/45 hover:bg-[#7C5CFF]/12 hover:text-white whitespace-nowrap cursor-pointer"
              >
                <Plus className="h-3 w-3 text-[#A78BFA]" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Filter Bar */}
      <div
        role="tablist"
        aria-label="Filter overlay styles by event"
        className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-white/[0.08] bg-[#11131B] p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={filter === "all"}
          onClick={() => setFilter("all")}
          className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            filter === "all"
              ? "bg-[#7C5CFF] text-white shadow-sm"
              : "text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-100"
          }`}
        >
          All
        </button>

        {OVERLAY_EVENT_ORDER.map((evType) => {
          const active = filter === evType;
          return (
            <button
              key={evType}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(evType)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? "bg-[#7C5CFF] text-white shadow-sm"
                  : "text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-100"
              }`}
            >
              {OVERLAY_EVENT_META[evType].label}
            </button>
          );
        })}
      </div>

      {/* Interactive Motion Overlays Section (Vertical Text Carousel + Running Text) */}
      {showInteractiveSection && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-semibold text-zinc-200">
              Interactive Overlay Templates
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {showVerticalCarouselCard && (
              <article className="group flex flex-col justify-between overflow-hidden rounded-xl border border-[#7C5CFF]/35 bg-[#11131B] transition-all duration-150 hover:border-[#7C5CFF]/65 hover:bg-[#141722] hover:shadow-[0_0_24px_rgba(124,92,255,0.16)]">
                <div className="relative aspect-video w-full overflow-hidden border-b border-white/[0.07] bg-[radial-gradient(circle_at_50%_40%,rgba(124,92,255,0.16),transparent_70%),#090A0F]">
                  <VerticalTextCarouselRenderer
                    config={carouselConfig}
                    isPlaying={true}
                    compact
                  />
                </div>

                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <h4 className="truncate font-display text-sm font-semibold text-white">
                      Vertical Text Carousel
                    </h4>
                    <p className="mt-1 text-xs font-medium text-[#A78BFA]">
                      Motion Text Overlay
                    </p>
                    <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-zinc-400">
                      Animated vertical text carousel overlay
                    </p>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/[0.07] pt-3.5">
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewModalType("vertical-text-carousel")
                      }
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.03] px-2.5 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-white/25 hover:bg-white/[0.08] hover:text-white whitespace-nowrap cursor-pointer"
                    >
                      <MonitorPlay className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Preview</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        navigate("/overlays/vertical-text-carousel")
                      }
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.03] px-2.5 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-[#7C5CFF]/40 hover:bg-[#7C5CFF]/12 hover:text-white whitespace-nowrap cursor-pointer"
                    >
                      <SlidersHorizontal
                        className="h-3.5 w-3.5"
                        aria-hidden="true"
                      />
                      <span>Customize</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        handleCreateInstance("vertical-text-carousel")
                      }
                      className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-[#7C5CFF] px-2.5 py-1.5 text-xs font-medium text-white shadow-[0_0_16px_rgba(124,92,255,0.25)] transition-colors hover:bg-[#6D4AFF] whitespace-nowrap cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Create</span>
                    </button>
                  </div>
                </div>
              </article>
            )}

            {showRunningTextCard && (
              <article className="group flex flex-col justify-between overflow-hidden rounded-xl border border-[#7C5CFF]/35 bg-[#11131B] transition-all duration-150 hover:border-[#7C5CFF]/65 hover:bg-[#141722] hover:shadow-[0_0_24px_rgba(124,92,255,0.16)]">
                <div className="relative aspect-video w-full overflow-hidden border-b border-white/[0.07] bg-[radial-gradient(circle_at_50%_50%,rgba(56,189,248,0.14),transparent_70%),#090A0F]">
                  <RunningTextRenderer
                    config={runningTextConfig}
                    isPlaying={true}
                    compact
                  />
                </div>

                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <h4 className="truncate font-display text-sm font-semibold text-white">
                      Running Text
                    </h4>
                    <p className="mt-1 text-xs font-medium text-[#A78BFA]">
                      Ticker Overlay
                    </p>
                    <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-zinc-400">
                      Continuous horizontal scrolling text overlay
                    </p>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/[0.07] pt-3.5">
                    <button
                      type="button"
                      onClick={() => setPreviewModalType("running-text")}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.03] px-2.5 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-white/25 hover:bg-white/[0.08] hover:text-white whitespace-nowrap cursor-pointer"
                    >
                      <MonitorPlay className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Preview</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => navigate("/overlays/running-text")}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.03] px-2.5 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-[#7C5CFF]/40 hover:bg-[#7C5CFF]/12 hover:text-white whitespace-nowrap cursor-pointer"
                    >
                      <SlidersHorizontal
                        className="h-3.5 w-3.5"
                        aria-hidden="true"
                      />
                      <span>Customize</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCreateInstance("running-text")}
                      className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-[#7C5CFF] px-2.5 py-1.5 text-xs font-medium text-white shadow-[0_0_16px_rgba(124,92,255,0.25)] transition-colors hover:bg-[#6D4AFF] whitespace-nowrap cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Create</span>
                    </button>
                  </div>
                </div>
              </article>
            )}
          </div>
        </section>
      )}

      {/* Existing Event Alert Styles */}
      <section className="space-y-3">
        {showInteractiveSection && (
          <h3 className="font-display text-sm font-semibold text-zinc-200">
            Alert Styles
          </h3>
        )}
        <OverlayStyleGrid
          styles={filteredStyles}
          selectedByEvent={selectedByEvent}
          onSelect={handleSelect}
          onCustomize={handleCustomize}
        />
      </section>

      {/* Quick Live Preview Modal */}
      <AnimatePresence>
        {previewModalType && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Overlay Live Preview"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="fixed inset-0 bg-black/75 backdrop-blur-xs"
              onClick={() => setPreviewModalType(null)}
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
                    {previewModalType === "vertical-text-carousel"
                      ? "Vertical Text Carousel — Live Preview"
                      : "Running Text — Live Preview"}
                  </h3>
                  <p className="mt-0.5 text-xs text-zinc-400">
                    {previewModalType === "vertical-text-carousel"
                      ? "Animated vertical text carousel dengan teks aktif di tengah."
                      : "Continuous horizontal scrolling text overlay dengan seamless loop."}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewModalType(null)}
                  className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/[0.06] hover:text-white cursor-pointer"
                  aria-label="Close preview"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="aspect-video w-full overflow-hidden rounded-lg border border-white/[0.1] bg-[#08090D]">
                {previewModalType === "vertical-text-carousel" ? (
                  <VerticalTextCarouselRenderer
                    config={carouselConfig}
                    isPlaying={true}
                  />
                ) : (
                  <RunningTextRenderer
                    config={runningTextConfig}
                    isPlaying={true}
                  />
                )}
              </div>

              <div className="mt-4 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setPreviewModalType(null)}
                  className="rounded-lg border border-white/12 bg-white/[0.03] px-4 py-2 text-xs font-medium text-zinc-300 hover:bg-white/[0.08] hover:text-white cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const target =
                      previewModalType === "vertical-text-carousel"
                        ? "/overlays/vertical-text-carousel"
                        : "/overlays/running-text";
                    setPreviewModalType(null);
                    navigate(target);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#7C5CFF] px-4 py-2 text-xs font-medium text-white hover:bg-[#6D4AFF] cursor-pointer"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Customize</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
