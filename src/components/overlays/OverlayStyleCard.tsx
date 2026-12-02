import { Check, SlidersHorizontal } from "lucide-react";
import { OverlayStyle } from "../../types/stream";
import { EventBadge } from "./EventBadge";
import { OverlayAlertRenderer } from "./OverlayAlertRenderer";

type OverlayStyleCardProps = {
  style: OverlayStyle;
  selected: boolean;
  onSelect: (style: OverlayStyle) => void;
  onCustomize: (style: OverlayStyle) => void;
};

export function OverlayStyleCard({
  style,
  selected,
  onSelect,
  onCustomize,
}: OverlayStyleCardProps) {
  return (
    <article
      className={`group flex flex-col justify-between overflow-hidden rounded-xl border transition-all duration-150 ${
        selected
          ? "border-[#7C5CFF] bg-[#141724] shadow-[0_0_26px_rgba(124,92,255,0.2)]"
          : "border-white/[0.08] bg-[#11131B] hover:border-white/20 hover:bg-[#141722]"
      }`}
    >
      {/* Miniature Overlay Preview */}
      <div className="relative flex aspect-video w-full flex-col items-center justify-center overflow-hidden border-b border-white/[0.07] bg-[radial-gradient(circle_at_50%_30%,rgba(124,92,255,0.12),transparent_70%),#090A0F] p-3">
        <span className="mb-2 font-mono text-[9px] tracking-[0.22em] text-zinc-500">
          OVERLAY PREVIEW
        </span>
        <OverlayAlertRenderer style={style} compact />
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="truncate font-display text-sm font-semibold text-white">
                {style.name}
              </h3>
              <div className="mt-1">
                <EventBadge eventType={style.eventType} showIcon={false} />
              </div>
            </div>

            {selected && (
              <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-emerald-400">
                <span
                  className="h-2 w-2 rounded-full bg-emerald-400"
                  aria-hidden="true"
                />
                <span>Selected</span>
              </span>
            )}
          </div>

          <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-zinc-400">
            {style.description}
          </p>
        </div>

        <div className="mt-4 flex items-center gap-2 border-t border-white/[0.07] pt-3.5">
          <button
            type="button"
            onClick={() => onSelect(style)}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              selected
                ? "border border-[#7C5CFF]/50 bg-[#7C5CFF] text-white"
                : "border border-white/12 bg-white/[0.04] text-zinc-200 hover:border-white/25 hover:bg-white/[0.08] hover:text-white"
            }`}
          >
            {selected && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
            <span>{selected ? "Selected" : "Select"}</span>
          </button>

          <button
            type="button"
            onClick={() => onCustomize(style)}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-[#7C5CFF]/40 hover:bg-[#7C5CFF]/15 hover:text-white whitespace-nowrap cursor-pointer"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Customize</span>
          </button>
        </div>
      </div>
    </article>
  );
}
