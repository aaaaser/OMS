import { AlignCenter, AlignLeft, AlignRight } from "lucide-react";
import {
  CAROUSEL_FONT_OPTIONS,
  CAROUSEL_WEIGHT_OPTIONS,
  CarouselAlignment,
  CarouselBackgroundType,
  CarouselDirection,
  VERTICAL_CAROUSEL_PRESETS,
  VerticalTextCarouselConfig,
  VerticalTextCarouselPreset,
} from "../../../types/overlay";

export type SettingsSectionTab = "motion" | "style";

type VerticalTextCarouselSettingsProps = {
  config: VerticalTextCarouselConfig;
  section: SettingsSectionTab;
  onUpdate: (
    updater: (prev: VerticalTextCarouselConfig) => VerticalTextCarouselConfig
  ) => void;
  onApplyPreset: (preset: VerticalTextCarouselPreset) => void;
};

export function VerticalTextCarouselSettings({
  config,
  section,
  onUpdate,
  onApplyPreset,
}: VerticalTextCarouselSettingsProps) {
  if (section === "motion") {
    return (
      <div className="space-y-5">
        {/* Speed Control */}
        <section className="space-y-4">
          <h3 className="font-display text-xs font-semibold tracking-wider text-zinc-300 uppercase">
            Speed Control
          </h3>

          <div>
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-zinc-300">
                Animation Speed: {config.animation.interval.toFixed(1)}s
              </span>
              <span className="font-mono text-[11px] text-zinc-500 tabular-nums">
                1.0s – 10.0s
              </span>
            </div>
            <input
              type="range"
              aria-label="Animation Speed"
              min={1}
              max={10}
              step={0.5}
              value={config.animation.interval}
              onChange={(e) =>
                onUpdate((prev) => ({
                  ...prev,
                  animation: {
                    ...prev.animation,
                    interval: Number(e.target.value),
                  },
                }))
              }
              className="mt-2 w-full accent-[#7C5CFF]"
            />
            <div className="mt-1 flex justify-between text-[10px] text-zinc-500">
              <span>Fast (1s)</span>
              <span>Slow (10s)</span>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-zinc-300">
                Transition Duration
              </span>
              <span className="font-mono text-zinc-200 tabular-nums">
                {config.animation.transitionDuration.toFixed(1)}s
              </span>
            </div>
            <input
              type="range"
              aria-label="Transition Duration"
              min={0.2}
              max={1.5}
              step={0.1}
              value={config.animation.transitionDuration}
              onChange={(e) =>
                onUpdate((prev) => ({
                  ...prev,
                  animation: {
                    ...prev.animation,
                    transitionDuration: Number(e.target.value),
                  },
                }))
              }
              className="mt-2 w-full accent-[#7C5CFF]"
            />
            <div className="mt-1 flex justify-between text-[10px] text-zinc-500">
              <span>0.2s</span>
              <span>1.5s</span>
            </div>
          </div>
        </section>

        {/* Animation Direction */}
        <section className="space-y-3 border-t border-white/[0.07] pt-4">
          <h3 className="font-display text-xs font-semibold tracking-wider text-zinc-300 uppercase">
            Animation Direction
          </h3>
          <div className="grid grid-cols-3 gap-2">
            {(["up", "down", "alternate"] as CarouselDirection[]).map((dir) => {
              const active = config.animation.direction === dir;
              return (
                <button
                  key={dir}
                  type="button"
                  onClick={() =>
                    onUpdate((prev) => ({
                      ...prev,
                      animation: { ...prev.animation, direction: dir },
                    }))
                  }
                  className={`rounded-lg border px-3 py-2 text-xs font-medium capitalize transition-colors cursor-pointer ${
                    active
                      ? "border-[#7C5CFF] bg-[#7C5CFF]/20 text-white"
                      : "border-white/10 bg-[#090A0F] text-zinc-400 hover:border-white/20 hover:text-zinc-200"
                  }`}
                >
                  {dir}
                </button>
              );
            })}
          </div>
        </section>

        {/* Loop & Hover */}
        <section className="space-y-2.5 border-t border-white/[0.07] pt-4">
          <label className="flex cursor-pointer items-center justify-between rounded-lg border border-white/[0.08] bg-[#090A0F] px-3.5 py-2.5">
            <div>
              <span className="block text-xs font-medium text-zinc-200">
                Infinite Loop
              </span>
              <span className="text-[11px] text-zinc-500">
                Continuously cycle through items
              </span>
            </div>
            <input
              type="checkbox"
              checked={config.animation.infiniteLoop}
              onChange={(e) =>
                onUpdate((prev) => ({
                  ...prev,
                  animation: {
                    ...prev.animation,
                    infiniteLoop: e.target.checked,
                  },
                }))
              }
              className="h-4 w-4 rounded accent-[#7C5CFF]"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between rounded-lg border border-white/[0.08] bg-[#090A0F] px-3.5 py-2.5">
            <div>
              <span className="block text-xs font-medium text-zinc-200">
                Pause on Hover
              </span>
              <span className="text-[11px] text-zinc-500">
                Pause rotation when cursor enters preview
              </span>
            </div>
            <input
              type="checkbox"
              checked={config.animation.pauseOnHover}
              onChange={(e) =>
                onUpdate((prev) => ({
                  ...prev,
                  animation: {
                    ...prev.animation,
                    pauseOnHover: e.target.checked,
                  },
                }))
              }
              className="h-4 w-4 rounded accent-[#7C5CFF]"
            />
          </label>
        </section>

        {/* Typography */}
        <section className="space-y-3 border-t border-white/[0.07] pt-4">
          <h3 className="font-display text-xs font-semibold tracking-wider text-zinc-300 uppercase">
            Typography
          </h3>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="vtc-font-family"
                className="block text-xs font-medium text-zinc-400"
              >
                Font Family
              </label>
              <select
                id="vtc-font-family"
                value={config.typography.fontFamily}
                onChange={(e) =>
                  onUpdate((prev) => ({
                    ...prev,
                    typography: {
                      ...prev.typography,
                      fontFamily: e.target.value,
                    },
                  }))
                }
                className="mt-1.5 w-full rounded-lg border border-white/12 bg-[#090A0F] px-3 py-2 text-xs text-white focus:border-[#7C5CFF] focus:outline-none"
              >
                {CAROUSEL_FONT_OPTIONS.map((font) => (
                  <option key={font} value={font}>
                    {font}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="vtc-font-weight"
                className="block text-xs font-medium text-zinc-400"
              >
                Font Weight
              </label>
              <select
                id="vtc-font-weight"
                value={config.typography.fontWeight}
                onChange={(e) =>
                  onUpdate((prev) => ({
                    ...prev,
                    typography: {
                      ...prev.typography,
                      fontWeight: Number(e.target.value),
                    },
                  }))
                }
                className="mt-1.5 w-full rounded-lg border border-white/12 bg-[#090A0F] px-3 py-2 font-mono text-xs text-white focus:border-[#7C5CFF] focus:outline-none"
              >
                {CAROUSEL_WEIGHT_OPTIONS.map((weight) => (
                  <option key={weight} value={weight}>
                    {weight}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-zinc-400">Font Size</span>
              <span className="font-mono text-zinc-200 tabular-nums">
                {config.typography.fontSize}px
              </span>
            </div>
            <input
              type="range"
              aria-label="Font Size"
              min={24}
              max={120}
              step={2}
              value={config.typography.fontSize}
              onChange={(e) =>
                onUpdate((prev) => ({
                  ...prev,
                  typography: {
                    ...prev.typography,
                    fontSize: Number(e.target.value),
                  },
                }))
              }
              className="mt-2 w-full accent-[#7C5CFF]"
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-zinc-400">
              Text Alignment
            </span>
            <div className="mt-1.5 grid grid-cols-3 gap-2">
              {(
                [
                  { id: "left", label: "Left", icon: AlignLeft },
                  { id: "center", label: "Center", icon: AlignCenter },
                  { id: "right", label: "Right", icon: AlignRight },
                ] as {
                  id: CarouselAlignment;
                  label: string;
                  icon: typeof AlignLeft;
                }[]
              ).map((opt) => {
                const Icon = opt.icon;
                const active = config.typography.alignment === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      onUpdate((prev) => ({
                        ...prev,
                        typography: { ...prev.typography, alignment: opt.id },
                      }))
                    }
                    className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? "border-[#7C5CFF] bg-[#7C5CFF]/20 text-white"
                        : "border-white/10 bg-[#090A0F] text-zinc-400 hover:border-white/20 hover:text-zinc-200"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Presets */}
      <section className="space-y-2.5">
        <h3 className="font-display text-xs font-semibold tracking-wider text-zinc-300 uppercase">
          Preset Style
        </h3>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {VERTICAL_CAROUSEL_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => onApplyPreset(preset)}
              title={preset.description}
              className="rounded-lg border border-white/10 bg-[#090A0F] px-3 py-2 text-left transition-colors hover:border-[#7C5CFF]/50 hover:bg-[#7C5CFF]/12 cursor-pointer"
            >
              <span className="block text-xs font-semibold text-white">
                {preset.name}
              </span>
              <span className="mt-0.5 block truncate text-[10px] text-zinc-500">
                {preset.description}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Colors & Opacity */}
      <section className="space-y-3 border-t border-white/[0.07] pt-4">
        <h3 className="font-display text-xs font-semibold tracking-wider text-zinc-300 uppercase">
          Color Customization
        </h3>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="vtc-active-color"
              className="block text-xs font-medium text-zinc-400"
            >
              Active Text Color
            </label>
            <div className="mt-1.5 flex items-center gap-2">
              <input
                id="vtc-active-color"
                type="color"
                value={config.colors.active}
                onChange={(e) =>
                  onUpdate((prev) => ({
                    ...prev,
                    colors: { ...prev.colors, active: e.target.value },
                  }))
                }
                className="h-8 w-10 cursor-pointer rounded border border-white/12 bg-[#090A0F] p-0.5"
              />
              <span className="font-mono text-xs text-zinc-300 uppercase">
                {config.colors.active}
              </span>
            </div>
          </div>

          <div>
            <label
              htmlFor="vtc-inactive-color"
              className="block text-xs font-medium text-zinc-400"
            >
              Inactive Text Color
            </label>
            <div className="mt-1.5 flex items-center gap-2">
              <input
                id="vtc-inactive-color"
                type="color"
                value={config.colors.inactive}
                onChange={(e) =>
                  onUpdate((prev) => ({
                    ...prev,
                    colors: { ...prev.colors, inactive: e.target.value },
                  }))
                }
                className="h-8 w-10 cursor-pointer rounded border border-white/12 bg-[#090A0F] p-0.5"
              />
              <span className="font-mono text-xs text-zinc-300 uppercase">
                {config.colors.inactive}
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-zinc-400">Active Opacity</span>
              <span className="font-mono text-zinc-200 tabular-nums">
                {config.colors.activeOpacity}%
              </span>
            </div>
            <input
              type="range"
              aria-label="Active Text Opacity"
              min={0}
              max={100}
              value={config.colors.activeOpacity}
              onChange={(e) =>
                onUpdate((prev) => ({
                  ...prev,
                  colors: {
                    ...prev.colors,
                    activeOpacity: Number(e.target.value),
                  },
                }))
              }
              className="mt-2 w-full accent-[#7C5CFF]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-zinc-400">
                Inactive Opacity
              </span>
              <span className="font-mono text-zinc-200 tabular-nums">
                {config.colors.inactiveOpacity}%
              </span>
            </div>
            <input
              type="range"
              aria-label="Inactive Text Opacity"
              min={0}
              max={100}
              value={config.colors.inactiveOpacity}
              onChange={(e) =>
                onUpdate((prev) => ({
                  ...prev,
                  colors: {
                    ...prev.colors,
                    inactiveOpacity: Number(e.target.value),
                  },
                }))
              }
              className="mt-2 w-full accent-[#7C5CFF]"
            />
          </div>
        </div>
      </section>

      {/* Blur & Spacing */}
      <section className="space-y-3 border-t border-white/[0.07] pt-4">
        <h3 className="font-display text-xs font-semibold tracking-wider text-zinc-300 uppercase">
          Blur & Spacing
        </h3>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-zinc-400">Inactive Blur</span>
              <span className="font-mono text-zinc-200 tabular-nums">
                {config.effects.blur}px
              </span>
            </div>
            <input
              type="range"
              aria-label="Inactive Blur"
              min={0}
              max={10}
              step={1}
              value={config.effects.blur}
              onChange={(e) =>
                onUpdate((prev) => ({
                  ...prev,
                  effects: { ...prev.effects, blur: Number(e.target.value) },
                }))
              }
              className="mt-2 w-full accent-[#7C5CFF]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-zinc-400">
                Vertical Spacing
              </span>
              <span className="font-mono text-zinc-200 tabular-nums">
                {config.effects.spacing}px
              </span>
            </div>
            <input
              type="range"
              aria-label="Vertical Spacing"
              min={0}
              max={100}
              step={2}
              value={config.effects.spacing}
              onChange={(e) =>
                onUpdate((prev) => ({
                  ...prev,
                  effects: {
                    ...prev.effects,
                    spacing: Number(e.target.value),
                  },
                }))
              }
              className="mt-2 w-full accent-[#7C5CFF]"
            />
          </div>
        </div>
      </section>

      {/* Glow */}
      <section className="space-y-3 border-t border-white/[0.07] pt-4">
        <label className="flex cursor-pointer items-center justify-between">
          <span className="font-display text-xs font-semibold tracking-wider text-zinc-300 uppercase">
            Enable Glow
          </span>
          <input
            type="checkbox"
            checked={config.effects.glowEnabled}
            onChange={(e) =>
              onUpdate((prev) => ({
                ...prev,
                effects: { ...prev.effects, glowEnabled: e.target.checked },
              }))
            }
            className="h-4 w-4 rounded accent-[#7C5CFF]"
          />
        </label>

        {config.effects.glowEnabled && (
          <div className="grid grid-cols-2 gap-3 rounded-lg border border-white/[0.07] bg-[#090A0F] p-3">
            <div>
              <label
                htmlFor="vtc-glow-color"
                className="block text-xs font-medium text-zinc-400"
              >
                Glow Color
              </label>
              <div className="mt-1.5 flex items-center gap-2">
                <input
                  id="vtc-glow-color"
                  type="color"
                  value={config.effects.glowColor}
                  onChange={(e) =>
                    onUpdate((prev) => ({
                      ...prev,
                      effects: { ...prev.effects, glowColor: e.target.value },
                    }))
                  }
                  className="h-8 w-10 cursor-pointer rounded border border-white/12 bg-[#090A0F] p-0.5"
                />
                <span className="font-mono text-xs text-zinc-300 uppercase">
                  {config.effects.glowColor}
                </span>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-zinc-400">
                  Glow Intensity
                </span>
                <span className="font-mono text-zinc-200 tabular-nums">
                  {config.effects.glowIntensity}
                </span>
              </div>
              <input
                type="range"
                aria-label="Glow Intensity"
                min={0}
                max={100}
                value={config.effects.glowIntensity}
                onChange={(e) =>
                  onUpdate((prev) => ({
                    ...prev,
                    effects: {
                      ...prev.effects,
                      glowIntensity: Number(e.target.value),
                    },
                  }))
                }
                className="mt-2.5 w-full accent-[#7C5CFF]"
              />
            </div>
          </div>
        )}
      </section>

      {/* Background */}
      <section className="space-y-3 border-t border-white/[0.07] pt-4">
        <h3 className="font-display text-xs font-semibold tracking-wider text-zinc-300 uppercase">
          Background
        </h3>

        <div className="grid grid-cols-3 gap-2">
          {(
            [
              { id: "transparent", label: "Transparent" },
              { id: "solid", label: "Solid Color" },
              { id: "gradient", label: "Gradient" },
            ] as { id: CarouselBackgroundType; label: string }[]
          ).map((bgOpt) => {
            const active = config.background.type === bgOpt.id;
            return (
              <button
                key={bgOpt.id}
                type="button"
                onClick={() =>
                  onUpdate((prev) => ({
                    ...prev,
                    background: { ...prev.background, type: bgOpt.id },
                  }))
                }
                className={`rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? "border-[#7C5CFF] bg-[#7C5CFF]/20 text-white"
                    : "border-white/10 bg-[#090A0F] text-zinc-400 hover:border-white/20 hover:text-zinc-200"
                }`}
              >
                {bgOpt.label}
              </button>
            );
          })}
        </div>

        {config.background.type !== "transparent" && (
          <div className="space-y-3 rounded-lg border border-white/[0.07] bg-[#090A0F] p-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="vtc-bg-color1"
                  className="block text-xs font-medium text-zinc-400"
                >
                  {config.background.type === "gradient" ? "Color 1" : "Color"}
                </label>
                <div className="mt-1.5 flex items-center gap-2">
                  <input
                    id="vtc-bg-color1"
                    type="color"
                    value={config.background.color ?? "#090A0F"}
                    onChange={(e) =>
                      onUpdate((prev) => ({
                        ...prev,
                        background: {
                          ...prev.background,
                          color: e.target.value,
                        },
                      }))
                    }
                    className="h-8 w-10 cursor-pointer rounded border border-white/12 bg-[#090A0F] p-0.5"
                  />
                  <span className="font-mono text-xs text-zinc-300 uppercase">
                    {config.background.color ?? "#090A0F"}
                  </span>
                </div>
              </div>

              {config.background.type === "gradient" && (
                <div>
                  <label
                    htmlFor="vtc-bg-color2"
                    className="block text-xs font-medium text-zinc-400"
                  >
                    Color 2
                  </label>
                  <div className="mt-1.5 flex items-center gap-2">
                    <input
                      id="vtc-bg-color2"
                      type="color"
                      value={config.background.color2 ?? "#1B1638"}
                      onChange={(e) =>
                        onUpdate((prev) => ({
                          ...prev,
                          background: {
                            ...prev.background,
                            color2: e.target.value,
                          },
                        }))
                      }
                      className="h-8 w-10 cursor-pointer rounded border border-white/12 bg-[#090A0F] p-0.5"
                    />
                    <span className="font-mono text-xs text-zinc-300 uppercase">
                      {config.background.color2 ?? "#1B1638"}
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-zinc-400">Opacity</span>
                <span className="font-mono text-zinc-200 tabular-nums">
                  {config.background.opacity}%
                </span>
              </div>
              <input
                type="range"
                aria-label="Background Opacity"
                min={0}
                max={100}
                value={config.background.opacity}
                onChange={(e) =>
                  onUpdate((prev) => ({
                    ...prev,
                    background: {
                      ...prev.background,
                      opacity: Number(e.target.value),
                    },
                  }))
                }
                className="mt-2 w-full accent-[#7C5CFF]"
              />
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
