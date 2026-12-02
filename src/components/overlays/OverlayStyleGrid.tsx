import { OverlayStyle } from "../../types/stream";
import { OverlayStyleCard } from "./OverlayStyleCard";

type OverlayStyleGridProps = {
  styles: OverlayStyle[];
  selectedStyleId?: string;
  selectedByEvent?: Record<string, string>;
  onSelect: (style: OverlayStyle) => void;
  onCustomize: (style: OverlayStyle) => void;
};

export function OverlayStyleGrid({
  styles,
  selectedStyleId,
  selectedByEvent,
  onSelect,
  onCustomize,
}: OverlayStyleGridProps) {
  if (styles.length === 0) {
    return (
      <div className="rounded-xl border border-white/[0.08] bg-[#11131B] px-6 py-12 text-center">
        <p className="font-display text-sm font-medium text-white">
          No styles found
        </p>
        <p className="mt-1 text-xs text-zinc-400">
          Try clearing your search filter to view available styles.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {styles.map((style) => {
        const isSelected = selectedByEvent
          ? selectedByEvent[style.eventType] === style.id
          : selectedStyleId === style.id;
        return (
          <OverlayStyleCard
            key={style.id}
            style={style}
            selected={isSelected}
            onSelect={onSelect}
            onCustomize={onCustomize}
          />
        );
      })}
    </div>
  );
}
