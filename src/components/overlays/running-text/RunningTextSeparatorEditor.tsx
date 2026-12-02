import {
  RunningTextConfig,
  SEPARATOR_PRESETS,
  SeparatorAnimationType,
} from "../../../types/overlay";

type RunningTextSeparatorEditorProps = {
  separator: RunningTextConfig["separator"];
  onChange: (next: RunningTextConfig["separator"]) => void;
};

export function RunningTextSeparatorEditor({
  separator,
  onChange,
}: RunningTextSeparatorEditorProps) {
  return (
    <div className="space-y-5">
      {/* Preset Separators */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-xs font-semibold tracking-wider text-zinc-300 uppercase">
            Separator Presets
          </h3>
          <span className="font-mono text-xs text-zinc-400">
            Active: {separator.value}
          </span>
        </div>

        <div className="grid grid-cols-6 gap-1.5">
          {SEPARATOR_PRESETS.map((symbol) => {
            const active = separator.value === symbol;
            return (
              <button
                key={symbol}
                type="button"
                onClick={() => onChange({ ...separator, value: symbol })}
                className={`flex h-9 items-center justify-center rounded-lg border text-sm transition-colors cursor-pointer ${
                  active
                    ? "border-[#7C5CFF] bg-[#7C5CFF]/22 text-white shadow-[0_0_12px_rgba(124,92,255,0.25)]"
                    : "border-white/10 bg-[#090A0F] text-zinc-200 hover:border-white/25 hover:bg-white/[0.06]"
                }`}
                title={`Select separator ${symbol}`}
              >
                {symbol}
              </button>
            );
          })}
        </div>
      </section>

      {/* Custom Separator */}
      <section className="space-y-2 border-t border-white/[0.07] pt-4">
        <label
          htmlFor="rt-custom-separator"
          className="block font-display text-xs font-semibold tracking-wider text-zinc-300 uppercase"
        >
          Custom Separator
        </label>
        <input
          id="rt-custom-separator"
          type="text"
          value={separator.value}
          onChange={(e) => onChange({ ...separator, value: e.target.value })}
          placeholder="e.g. ★ or • LIVE •"
          className="w-full rounded-lg border border-white/12 bg-[#090A0F] px-3 py-2 text-sm text-white placeholder-zinc-500 focus:border-[#7C5CFF] focus:outline-none"
        />
        <p className="text-[11px] text-zinc-500">
          Enter any symbol, emoji, or short label (e.g. • LIVE •).
        </p>
      </section>

      {/* Separator Style */}
      <section className="space-y-4 border-t border-white/[0.07] pt-4">
        <h3 className="font-display text-xs font-semibold tracking-wider text-zinc-300 uppercase">
          Separator Style
        </h3>

        <div>
          <label
            htmlFor="rt-sep-color"
            className="block text-xs font-medium text-zinc-400"
          >
            Separator Color
          </label>
          <div className="mt-1.5 flex items-center gap-2.5">
            <input
              id="rt-sep-color"
              type="color"
              value={separator.color}
              onChange={(e) =>
                onChange({ ...separator, color: e.target.value })
              }
              className="h-8 w-10 cursor-pointer rounded border border-white/12 bg-[#090A0F] p-0.5"
            />
            <span className="font-mono text-xs text-zinc-300 uppercase">
              {separator.color}
            </span>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-zinc-400">Separator Size</span>
            <span className="font-mono text-zinc-200 tabular-nums">
              {separator.size}px
            </span>
          </div>
          <input
            type="range"
            aria-label="Separator Size"
            min={12}
            max={60}
            step={1}
            value={separator.size}
            onChange={(e) =>
              onChange({ ...separator, size: Number(e.target.value) })
            }
            className="mt-2 w-full accent-[#7C5CFF]"
          />
        </div>

        <div>
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-zinc-400">
              Separator Spacing
            </span>
            <span className="font-mono text-zinc-200 tabular-nums">
              {separator.spacing}px
            </span>
          </div>
          <input
            type="range"
            aria-label="Separator Spacing"
            min={0}
            max={80}
            step={2}
            value={separator.spacing}
            onChange={(e) =>
              onChange({ ...separator, spacing: Number(e.target.value) })
            }
            className="mt-2 w-full accent-[#7C5CFF]"
          />
        </div>

        <div>
          <span className="block text-xs font-medium text-zinc-400">
            Separator Animation
          </span>
          <div className="mt-1.5 grid grid-cols-3 gap-2">
            {(["static", "pulse", "glow"] as SeparatorAnimationType[]).map(
              (anim) => {
                const active = separator.animation === anim;
                return (
                  <button
                    key={anim}
                    type="button"
                    onClick={() => onChange({ ...separator, animation: anim })}
                    className={`rounded-lg border px-3 py-2 text-xs font-medium capitalize transition-colors cursor-pointer ${
                      active
                        ? "border-[#7C5CFF] bg-[#7C5CFF]/20 text-white"
                        : "border-white/10 bg-[#090A0F] text-zinc-400 hover:border-white/20 hover:text-zinc-200"
                    }`}
                  >
                    {anim}
                  </button>
                );
              }
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
