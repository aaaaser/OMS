import { MonitorPlay, Pencil, UserPlus } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useStreamWorkspace } from "../../context/StreamWorkspaceContext";
import { STREAM_ASSETS } from "../../data/mockData";

export function ActiveOverlayCard() {
  const navigate = useNavigate();
  const {
    primaryOverlay,
    openEditOverlay,
    setSelectedPreviewOverlayId,
  } = useStreamWorkspace();
  const [imgError, setImgError] = useState(false);

  const handleOpenPreview = () => {
    setSelectedPreviewOverlayId(primaryOverlay.id);
    navigate("/preview");
  };

  const displayName =
    primaryOverlay.name === "Main Stream"
      ? "Main Stream Overlay"
      : primaryOverlay.name;

  return (
    <section className="flex flex-col justify-between rounded-xl border border-white/[0.08] bg-[#11131B] p-5 lg:p-6">
      <div className="flex items-center justify-between gap-4">
        <h2 className="font-display text-base font-semibold text-white">
          Active Overlay
        </h2>
        <div className="flex items-center gap-2 text-xs font-medium">
          <span
            className={`h-2 w-2 rounded-full ${
              primaryOverlay.active ? "bg-emerald-400" : "bg-zinc-500"
            }`}
            aria-hidden="true"
          />
          <span
            className={
              primaryOverlay.active ? "text-emerald-400" : "text-zinc-400"
            }
          >
            {primaryOverlay.active ? "Active" : "Inactive"}
          </span>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-12 md:items-center">
        {/* 16:9 Miniature Preview Stage */}
        <div className="md:col-span-7">
          <div className="relative aspect-video w-full overflow-hidden rounded-lg border border-white/[0.1] bg-[#090A0F]">
            {!imgError ? (
              <img
                src={STREAM_ASSETS.stageBackdropUrl}
                alt="Stream stage preview backdrop"
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="h-full w-full object-cover opacity-55"
              />
            ) : (
              <div className="h-full w-full bg-[radial-gradient(circle_at_30%_30%,rgba(124,92,255,0.18),transparent_60%),linear-gradient(135deg,#0B0D14,#131624)]" />
            )}

            <div className="absolute inset-0 bg-gradient-to-t from-[#090A0F]/90 via-[#090A0F]/25 to-transparent" />

            {/* Center Placeholder Label */}
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="font-mono text-[11px] font-medium tracking-[0.22em] text-zinc-300/80">
                STREAM PREVIEW
              </span>
            </div>

            {/* Bottom-right Simulated Follow Overlay Notification */}
            <div className="absolute right-3 bottom-3 flex items-center gap-2.5 rounded-lg border border-[#7C5CFF]/40 bg-[#11131B]/92 px-3 py-2 shadow-[0_8px_24px_rgba(0,0,0,0.5)] backdrop-blur-sm">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#7C5CFF]/20 text-[#A78BFA]">
                <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
              </div>
              <div className="leading-tight">
                <p className="text-[11px] font-semibold text-white">
                  New Follow
                </p>
                <p className="font-mono text-[10px] text-zinc-300">@username</p>
              </div>
            </div>
          </div>
        </div>

        {/* Overlay Metadata & Controls */}
        <div className="flex flex-col justify-between gap-5 md:col-span-5">
          <div>
            <p className="text-xs font-medium text-zinc-400">
              Selected Broadcast Scene
            </p>
            <h3 className="mt-1 font-display text-lg font-semibold text-white">
              {displayName}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-zinc-400">
              {primaryOverlay.description}
            </p>
            <div className="mt-3 flex items-center gap-2 font-mono text-xs text-zinc-500 tabular-nums">
              <span>{primaryOverlay.resolution}</span>
              <span aria-hidden="true">·</span>
              <span>{primaryOverlay.template}</span>
              <span aria-hidden="true">·</span>
              <span>{primaryOverlay.updatedAt}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => openEditOverlay(primaryOverlay)}
              className="inline-flex items-center gap-2 rounded-lg border border-white/12 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-zinc-100 transition-colors hover:border-white/20 hover:bg-white/[0.08] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Pencil className="h-3.5 w-3.5 text-zinc-300" aria-hidden="true" />
              <span>Edit Overlay</span>
            </button>
            <button
              type="button"
              onClick={handleOpenPreview}
              className="inline-flex items-center gap-2 rounded-lg bg-[#7C5CFF] px-3.5 py-2 text-xs font-medium text-white shadow-[0_0_20px_rgba(124,92,255,0.28)] transition-all hover:bg-[#6D4AFF] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <MonitorPlay className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Open Preview</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
