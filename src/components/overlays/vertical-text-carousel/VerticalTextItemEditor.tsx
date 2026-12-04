import {
  ArrowDown,
  ArrowUp,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { CAROUSEL_FONT_OPTIONS } from "../../../types/overlay";
import type { OmsTextItem } from "../../../types/workspace";
import {
  addTextItemToList,
  editTextItemById,
  ensureTextItems,
  moveTextItemById,
  removeTextItemById,
} from "../../../utils/textElements";

type VerticalTextItemEditorProps = {
  items: string[];
  textItems?: OmsTextItem[];
  onChangeItems: (nextItems: string[]) => void;
  onChangeTextItems?: (
    nextItems: string[],
    nextTextItems: OmsTextItem[]
  ) => void;
};

const MIN_ITEMS = 3;
const MAX_ITEMS = 10;

export function VerticalTextItemEditor({
  items,
  textItems,
  onChangeItems,
  onChangeTextItems,
}: VerticalTextItemEditorProps) {
  const [expandedItemId, setExpandedItemId] = useState<string | null>(null);

  const structuredList = useMemo(
    () => ensureTextItems(items, textItems).textItems,
    [items, textItems]
  );

  const isAtMin = structuredList.length <= MIN_ITEMS;
  const isAtMax = structuredList.length >= MAX_ITEMS;

  const commit = (result: { items: string[]; textItems: OmsTextItem[] }) => {
    if (onChangeTextItems) {
      onChangeTextItems(result.items, result.textItems);
    } else {
      onChangeItems(result.items);
    }
  };

  const handleEditText = (id: string, value: string) => {
    commit(editTextItemById(structuredList, id, { text: value }));
  };

  const handleEditFormat = (id: string, patch: Partial<OmsTextItem>) => {
    commit(editTextItemById(structuredList, id, patch));
  };

  const handleResetFormat = (id: string) => {
    commit(
      editTextItemById(structuredList, id, {
        fontFamily: undefined,
        fontSize: undefined,
        fontWeight: undefined,
        color: undefined,
        opacity: undefined,
        positionX: undefined,
        positionY: undefined,
      })
    );
  };

  const handleMove = (id: string, delta: -1 | 1) => {
    commit(moveTextItemById(structuredList, id, delta));
  };

  const handleRemove = (id: string) => {
    if (structuredList.length <= MIN_ITEMS) return;
    if (expandedItemId === id) setExpandedItemId(null);
    commit(removeTextItemById(structuredList, id, MIN_ITEMS));
  };

  const handleAdd = () => {
    if (structuredList.length >= MAX_ITEMS) return;
    commit(
      addTextItemToList(
        structuredList,
        `NEW TEXT ${structuredList.length + 1}`,
        MAX_ITEMS
      )
    );
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-xs font-semibold tracking-wider text-zinc-300 uppercase">
          Text Items
        </h3>
        <span className="font-mono text-xs text-zinc-400 tabular-nums">
          {structuredList.length} / {MAX_ITEMS} items
        </span>
      </div>

      <div className="space-y-2">
        {structuredList.map((item, idx) => {
          const isExpanded = expandedItemId === item.id;
          const hasCustomStyle =
            Boolean(item.fontFamily) ||
            typeof item.fontSize === "number" ||
            Boolean(item.color) ||
            typeof item.opacity === "number" ||
            (typeof item.positionX === "number" && item.positionX !== 0) ||
            (typeof item.positionY === "number" && item.positionY !== 0);

          return (
            <div
              key={item.id}
              className="rounded-lg border border-white/[0.08] bg-[#090A0F]"
            >
              <div className="flex items-center gap-2 px-2.5 py-1.5">
                <span
                  title={`Element ID: ${item.id}`}
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-white/[0.05] font-mono text-[11px] font-medium text-zinc-400 tabular-nums"
                >
                  {idx + 1}
                </span>

                <input
                  type="text"
                  value={item.text}
                  onChange={(e) => handleEditText(item.id, e.target.value)}
                  placeholder={`Item ${idx + 1}`}
                  aria-label={`Text item ${idx + 1}`}
                  className="min-w-0 flex-1 bg-transparent px-1.5 py-1 text-xs font-medium text-white placeholder-zinc-600 focus:outline-none"
                />

                <div className="flex shrink-0 items-center gap-0.5">
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedItemId(isExpanded ? null : item.id)
                    }
                    title="Format & Position for this text element"
                    aria-label={`Customize item ${idx + 1}`}
                    className={`rounded p-1 transition-colors cursor-pointer ${
                      isExpanded || hasCustomStyle
                        ? "bg-[#7C5CFF]/20 text-[#C4B5FD]"
                        : "text-zinc-400 hover:bg-white/[0.08] hover:text-white"
                    }`}
                  >
                    <SlidersHorizontal
                      className="h-3.5 w-3.5"
                      aria-hidden="true"
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMove(item.id, -1)}
                    disabled={idx === 0}
                    title="Move up"
                    aria-label={`Move item ${idx + 1} up`}
                    className="rounded p-1 text-zinc-400 transition-colors hover:bg-white/[0.08] hover:text-white disabled:opacity-25 disabled:pointer-events-none cursor-pointer"
                  >
                    <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMove(item.id, 1)}
                    disabled={idx === structuredList.length - 1}
                    title="Move down"
                    aria-label={`Move item ${idx + 1} down`}
                    className="rounded p-1 text-zinc-400 transition-colors hover:bg-white/[0.08] hover:text-white disabled:opacity-25 disabled:pointer-events-none cursor-pointer"
                  >
                    <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemove(item.id)}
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

              {isExpanded && (
                <div className="space-y-2.5 border-t border-white/[0.06] bg-[#0D0F17] px-3 py-2.5 text-[11px]">
                  <div className="flex items-center justify-between text-zinc-400">
                    <span className="font-mono text-[10px]">
                      ID: {item.id}
                    </span>
                    {hasCustomStyle && (
                      <button
                        type="button"
                        onClick={() => handleResetFormat(item.id)}
                        className="inline-flex items-center gap-1 text-[10px] text-zinc-400 hover:text-white cursor-pointer"
                      >
                        <RotateCcw className="h-3 w-3" aria-hidden="true" />
                        <span>Inherit Global</span>
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <label className="block space-y-1">
                      <span className="text-[10px] text-zinc-400">Font</span>
                      <select
                        value={item.fontFamily ?? ""}
                        onChange={(e) =>
                          handleEditFormat(item.id, {
                            fontFamily: e.target.value || undefined,
                          })
                        }
                        className="w-full rounded border border-white/10 bg-[#090A0F] px-2 py-1 text-[11px] text-zinc-200 focus:border-[#7C5CFF]/60 focus:outline-none"
                      >
                        <option value="">Global Default</option>
                        {CAROUSEL_FONT_OPTIONS.map((font) => (
                          <option key={font} value={font}>
                            {font}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="block space-y-1">
                      <span className="text-[10px] text-zinc-400">
                        Color
                      </span>
                      <div className="flex items-center gap-1.5 rounded border border-white/10 bg-[#090A0F] px-1.5 py-0.5">
                        <input
                          type="color"
                          value={item.color ?? "#FFFFFF"}
                          onChange={(e) =>
                            handleEditFormat(item.id, {
                              color: e.target.value,
                            })
                          }
                          className="h-5 w-6 shrink-0 cursor-pointer border-0 bg-transparent p-0"
                        />
                        <span className="font-mono text-[10px] text-zinc-300">
                          {item.color ?? "Default"}
                        </span>
                      </div>
                    </label>

                    <label className="block space-y-1">
                      <span className="text-[10px] text-zinc-400">
                        Size ({item.fontSize ?? "Auto"} px)
                      </span>
                      <input
                        type="range"
                        min={16}
                        max={120}
                        value={item.fontSize ?? 36}
                        onChange={(e) =>
                          handleEditFormat(item.id, {
                            fontSize: Number(e.target.value),
                          })
                        }
                        className="w-full accent-[#7C5CFF]"
                      />
                    </label>

                    <label className="block space-y-1">
                      <span className="text-[10px] text-zinc-400">
                        Opacity ({item.opacity ?? 100}%)
                      </span>
                      <input
                        type="range"
                        min={10}
                        max={100}
                        value={item.opacity ?? 100}
                        onChange={(e) =>
                          handleEditFormat(item.id, {
                            opacity: Number(e.target.value),
                          })
                        }
                        className="w-full accent-[#7C5CFF]"
                      />
                    </label>

                    <label className="block space-y-1">
                      <span className="text-[10px] text-zinc-400">
                        Offset X ({item.positionX ?? 0} px)
                      </span>
                      <input
                        type="range"
                        min={-80}
                        max={80}
                        value={item.positionX ?? 0}
                        onChange={(e) =>
                          handleEditFormat(item.id, {
                            positionX: Number(e.target.value),
                          })
                        }
                        className="w-full accent-[#7C5CFF]"
                      />
                    </label>

                    <label className="block space-y-1">
                      <span className="text-[10px] text-zinc-400">
                        Offset Y ({item.positionY ?? 0} px)
                      </span>
                      <input
                        type="range"
                        min={-80}
                        max={80}
                        value={item.positionY ?? 0}
                        onChange={(e) =>
                          handleEditFormat(item.id, {
                            positionY: Number(e.target.value),
                          })
                        }
                        className="w-full accent-[#7C5CFF]"
                      />
                    </label>
                  </div>
                </div>
              )}
            </div>
          );
        })}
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

