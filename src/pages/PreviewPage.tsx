import { Gift, Heart, MessageSquare, RotateCcw, UserPlus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { OverlayPreview } from "../components/preview/OverlayPreview";
import { useStreamWorkspace } from "../context/StreamWorkspaceContext";
import { OverlayType, StreamEvent } from "../types/stream";

export function PreviewPage() {
  const {
    overlays,
    selectedPreviewOverlayId,
    setSelectedPreviewOverlayId,
    triggerMockEvent,
  } = useStreamWorkspace();

  const [activeAlert, setActiveAlert] = useState<StreamEvent | null>(null);
  const [backdropMode, setBackdropMode] = useState<"studio" | "transparent">(
    "studio"
  );
  const timerRef = useRef<number | null>(null);

  const selectedOverlay =
    overlays.find((o) => o.id === selectedPreviewOverlayId) ?? overlays[0];

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleTestTrigger = (type: OverlayType) => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
    }
    const simulated = triggerMockEvent(type);
    setActiveAlert(simulated);
    timerRef.current = window.setTimeout(() => {
      setActiveAlert(null);
    }, 3500);
  };

  const handleClearAlert = () => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
    }
    setActiveAlert(null);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-white/[0.08] bg-[#11131B] p-5 lg:p-6">
        <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              Overlay Preview
            </h2>
            <p className="mt-0.5 text-xs text-zinc-400">
              16:9 placeholder canvas for testing simulated overlay alerts.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Select overlay to preview"
              value={selectedOverlay.id}
              onChange={(e) => setSelectedPreviewOverlayId(e.target.value)}
              className="rounded-lg border border-white/12 bg-[#090A0F] px-3 py-1.5 text-xs font-medium text-white focus:border-[#7C5CFF] focus:outline-none"
            >
              {overlays.map((ovl) => (
                <option key={ovl.id} value={ovl.id}>
                  {ovl.name}
                </option>
              ))}
            </select>

            <div className="inline-flex rounded-lg border border-white/10 bg-[#090A0F] p-0.5">
              <button
                type="button"
                onClick={() => setBackdropMode("studio")}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  backdropMode === "studio"
                    ? "bg-white/10 text-white"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                Studio
              </button>
              <button
                type="button"
                onClick={() => setBackdropMode("transparent")}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  backdropMode === "transparent"
                    ? "bg-white/10 text-white"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                Alpha Grid
              </button>
            </div>
          </div>
        </div>

        <OverlayPreview
          overlay={selectedOverlay}
          activeAlert={activeAlert}
          backdropMode={backdropMode}
        />

        {/* Test Event Controls */}
        <div className="mt-6 border-t border-white/[0.08] pt-5">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h3 className="font-display text-sm font-semibold text-white">
                Test Event
              </h3>
              <p className="mt-0.5 text-xs text-zinc-400">
                Trigger a sample notification inside the preview stage above.
              </p>
            </div>

            {activeAlert && (
              <button
                type="button"
                onClick={handleClearAlert}
                className="inline-flex items-center gap-1.5 self-start rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:bg-white/[0.08] hover:text-white cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Clear Alert</span>
              </button>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => handleTestTrigger("follow")}
              className="inline-flex items-center gap-2 rounded-lg border border-[#7C5CFF]/40 bg-[#7C5CFF]/15 px-4 py-2.5 text-xs font-medium text-white transition-all hover:bg-[#7C5CFF]/25 active:scale-[0.98] whitespace-nowrap cursor-pointer"
            >
              <UserPlus className="h-4 w-4 text-[#A78BFA]" aria-hidden="true" />
              <span>Test Follow</span>
            </button>

            <button
              type="button"
              onClick={() => handleTestTrigger("gift")}
              className="inline-flex items-center gap-2 rounded-lg border border-amber-500/35 bg-amber-500/12 px-4 py-2.5 text-xs font-medium text-white transition-all hover:bg-amber-500/20 active:scale-[0.98] whitespace-nowrap cursor-pointer"
            >
              <Gift className="h-4 w-4 text-amber-300" aria-hidden="true" />
              <span>Test Gift</span>
            </button>

            <button
              type="button"
              onClick={() => handleTestTrigger("comment")}
              className="inline-flex items-center gap-2 rounded-lg border border-sky-500/35 bg-sky-500/12 px-4 py-2.5 text-xs font-medium text-white transition-all hover:bg-sky-500/20 active:scale-[0.98] whitespace-nowrap cursor-pointer"
            >
              <MessageSquare
                className="h-4 w-4 text-sky-300"
                aria-hidden="true"
              />
              <span>Test Comment</span>
            </button>

            <button
              type="button"
              onClick={() => handleTestTrigger("like")}
              className="inline-flex items-center gap-2 rounded-lg border border-rose-500/35 bg-rose-500/12 px-4 py-2.5 text-xs font-medium text-white transition-all hover:bg-rose-500/20 active:scale-[0.98] whitespace-nowrap cursor-pointer"
            >
              <Heart className="h-4 w-4 text-rose-300" aria-hidden="true" />
              <span>Test Like</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
