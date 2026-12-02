import { ArrowDown, ArrowUp, Plus, X } from "lucide-react";

type VerticalTextItemEditorProps = {
  items: string[];
  onChangeItems: (nextItems: string[]) => void;
};

const MIN_ITEMS = 3;
const MAX_ITEMS = 10;

export function VerticalTextItemEditor({
  items,
  onChangeItems,
}: VerticalTextItemEditorProps) {
  const isAtMin = items.length <= MIN_ITEMS;
  const isAtMax = items.length >= MAX_ITEMS;

  const handleEdit = (index: number, value: string) => {
    const next = [...items];
    next[index] = value;
    onChangeItems(next);
  };

  const handleMove = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    onChangeItems(next);
  };

  const handleRemove = (index: number) => {
    if (items.length <= MIN_ITEMS) return;
    const next = items.filter((_, i) => i !== index);
    onChangeItems(next);
  };

  const handleAdd = () => {
    if (items.length >= MAX_ITEMS) return;
    onChangeItems([...items, `NEW TEXT ${items.length + 1}`]);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-xs font-semibold tracking-wider text-zinc-300 uppercase">
          Text Items
        </h3>
        <span className="font-mono text-xs text-zinc-400 tabular-nums">
          {items.length} / {MAX_ITEMS} items
        </span>
      </div>

      <div className="space-y-2">
        {items.map((item, idx) => (
          <div
            key={idx}
            className="flex items-center gap-2 rounded-lg border border-white/[0.08] bg-[#090A0F] px-2.5 py-1.5"
          >
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-white/[0.05] font-mono text-[11px] font-medium text-zinc-400 tabular-nums">
              {idx + 1}
            </span>

            <input
              type="text"
              value={item}
              onChange={(e) => handleEdit(idx, e.target.value)}
              placeholder={`Item ${idx + 1}`}
              aria-label={`Text item ${idx + 1}`}
              className="min-w-0 flex-1 bg-transparent px-1.5 py-1 text-xs font-medium text-white placeholder-zinc-600 focus:outline-none"
            />

            <div className="flex shrink-0 items-center gap-0.5">
              <button
                type="button"
                onClick={() => handleMove(idx, -1)}
                disabled={idx === 0}
                title="Move up"
                aria-label={`Move item ${idx + 1} up`}
                className="rounded p-1 text-zinc-400 transition-colors hover:bg-white/[0.08] hover:text-white disabled:opacity-25 disabled:pointer-events-none cursor-pointer"
              >
                <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => handleMove(idx, 1)}
                disabled={idx === items.length - 1}
                title="Move down"
                aria-label={`Move item ${idx + 1} down`}
                className="rounded p-1 text-zinc-400 transition-colors hover:bg-white/[0.08] hover:text-white disabled:opacity-25 disabled:pointer-events-none cursor-pointer"
              >
                <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => handleRemove(idx)}
                disabled={isAtMin}
                title={
                  isAtMin
                    ? "Minimal 3 text items diperlukan."
                    : "Remove item"
                }
                aria-label={`Remove item ${idx + 1}`}
                className="rounded p-1 text-zinc-400 transition-colors hover:bg-red-500/15 hover:text-red-300 disabled:opacity-25 disabled:pointer-events-none cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {isAtMin && (
        <p className="text-[11px] text-amber-300/90">
          Minimal 3 text items diperlukan.
        </p>
      )}

      <button
        type="button"
        onClick={handleAdd}
        disabled={isAtMax}
        className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-white/15 bg-white/[0.02] px-3 py-2 text-xs font-medium text-zinc-200 transition-colors hover:border-[#7C5CFF]/50 hover:bg-[#7C5CFF]/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
      >
        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
        <span>New Text</span>
      </button>
    </div>
  );
}
