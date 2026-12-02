import { Plus } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { OverlayCard } from "../components/overlays/OverlayCard";
import { useStreamWorkspace } from "../context/StreamWorkspaceContext";
import { Overlay } from "../types/stream";

export function OverlaysPage() {
  const navigate = useNavigate();
  const {
    overlays,
    activeOverlayCount,
    openCreateModal,
    openEditOverlay,
    duplicateOverlay,
    toggleOverlayActive,
    setSelectedPreviewOverlayId,
  } = useStreamWorkspace();

  const handlePreview = (overlay: Overlay) => {
    setSelectedPreviewOverlayId(overlay.id);
    navigate("/preview");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-xl font-semibold text-white">
            Overlay Library
          </h2>
          <p className="mt-1 text-sm text-zinc-400">
            <span className="font-mono text-zinc-200 tabular-nums">
              {overlays.length}
            </span>{" "}
            scenes configured ·{" "}
            <span className="font-mono text-emerald-400 tabular-nums">
              {activeOverlayCount}
            </span>{" "}
            active
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 self-start rounded-lg bg-[#7C5CFF] px-4 py-2.5 text-xs font-medium text-white shadow-[0_0_20px_rgba(124,92,255,0.28)] transition-colors hover:bg-[#6D4AFF] sm:self-auto whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Create Overlay</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {overlays.map((overlay) => (
          <OverlayCard
            key={overlay.id}
            overlay={overlay}
            onEdit={openEditOverlay}
            onPreview={handlePreview}
            onDuplicate={duplicateOverlay}
            onToggleActive={toggleOverlayActive}
          />
        ))}
      </div>
    </div>
  );
}
