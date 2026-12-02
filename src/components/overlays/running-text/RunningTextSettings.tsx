import { useState } from "react";
import {
  CAROUSEL_FONT_OPTIONS,
  CAROUSEL_WEIGHT_OPTIONS,
  CarouselBackgroundType,
  RUNNING_TEXT_PRESETS,
  RunningTextConfig,
  RunningTextDirection,
  RunningTextPosition,
  RunningTextPreset,
} from "../../../types/overlay";

export type RunningTextSettingsTab = "motion" | "style";

type RunningTextSettingsProps = {
  config: RunningTextConfig;
  section: RunningTextSettingsTab;
  onUpdate: (
    updater: (prev: RunningTextConfig) => RunningTextConfig
  ) => void;
  onApplyPreset: (preset: RunningTextPreset) => void;
};

const WIDTH_PRESETS = [25, 50, 75, 100];

export function RunningTextSettings({
  config,
  section,
  onUpdate,
  onApplyPreset,
}: RunningTextSettingsProps) {
  const [customWidthMode, setCustomWidthMode] = useState(
    !WIDTH_PRESETS.includes(config.layout.width)
  );

  if (section === "motion") {
    return (
      <div className="space-y-5">
        {/* Speed & Direction */}
        <section className="space-y-4">
          <h3 className="font-display text-xs font-semibold tracking-wider text-zinc-300 uppercase">
            Running Speed & Direction
          </h3>

          <div>
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-zinc-300">
                Speed: {config.animation.speed} px/s
              </span>
              <span className="font-mono text-[11px] text-zinc-500 tabular-nums">
                10 – 100 px/s
              </span>
            </div>
            <input
              type="range"
              aria-label="Running Text Speed"
              min={10}
              max={100}
              step={5}
              value={config.animation.speed}
              onChange={(e) =>
                onUpdate((prev) => ({
                  ...prev,
                  animation: {
                    ...prev.animation,
                    speed: Number(e.target.value),
                  },
                }))
              }
              className="mt-2 w-full accent-[#7C5CFF]"
            />
            <div className="mt-1 flex justify-between text-[10px] text-zinc-500">
              <span>Slow (10px/s)</span>
              <span>Fast (100px/s)</span>
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-zinc-400">
              Direction
            </span>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              {(
                [
                  { id: "left", label: "Right → Left" },
                  { id: "right", label: "Left → Right" },
                ] as { id: RunningTextDirection; label: string }[]
              ).map((dir) => {
                const active = config.animation.direction === dir.id;
                return (
                  <button
                    key={dir.id}
                    type="button"
                    onClick={() =>
                      onUpdate((prev) => ({
                        ...prev,
                        animation: { ...prev.animation, direction: dir.id },
                      }))
                    }
                    className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? "border-[#7C5CFF] bg-[#7C5CFF]/20 text-white"
                        : "border-white/10 bg-[#090A0F] text-zinc-400 hover:border-white/20 hover:text-zinc-200"
                    }`}
                  >
                    {dir.label}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="flex cursor-pointer items-center justify-between rounded-lg border border-white/[0.08] bg-[#090A0F] px-3.5 py-2.5">
            <div>
              <span className="block text-xs font-medium text-zinc-200">
                Infinite Loop
              </span>
              <span className="text-[11px] text-zinc-500">
                Seamless continuous broadcast ticker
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
        </section>

        {/* Typography */}
        <section className="space-y-3 border-t border-white/[0.07] pt-4">
          <h3 className="font-display text-xs font-semibold tracking-wider text-zinc-300 uppercase">
            Typography
          </h3>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="rt-font-family"
                className="block text-xs font-medium text-zinc-400"
              >
                Font Family
              </label>
              <select
                id="rt-font-family"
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
                htmlFor="rt-font-weight"
                className="block text-xs font-medium text-zinc-400"
              >
                Font Weight
              </label>
              <select
                id="rt-font-weight"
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
              min={16}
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
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-zinc-400">Letter Spacing</span>
              <span className="font-mono text-zinc-200 tabular-nums">
                {config.typography.letterSpacing}px
              </span>
            </div>
            <input
              type="range"
              aria-label="Letter Spacing"
              min={-2}
              max={10}
              step={0.5}
              value={config.typography.letterSpacing}
              onChange={(e) =>
                onUpdate((prev) => ({
                  ...prev,
                  typography: {
                    ...prev.typography,
                    letterSpacing: Number(e.target.value),
                  },
                }))
              }
              className="mt-2 w-full accent-[#7C5CFF]"
            />
          </div>
        </section>

        {/* Text Color & Opacity */}
        <section className="space-y-3 border-t border-white/[0.07] pt-4">
          <h3 className="font-display text-xs font-semibold tracking-wider text-zinc-300 uppercase">
            Text Color
          </h3>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="rt-text-color"
                className="block text-xs font-medium text-zinc-400"
              >
                Color
              </label>
              <div className="mt-1.5 flex items-center gap-2">
                <input
                  id="rt-text-color"
                  type="color"
                  value={config.typography.color}
                  onChange={(e) =>
                    onUpdate((prev) => ({
                      ...prev,
                      typography: {
                        ...prev.typography,
                        color: e.target.value,
                      },
                    }))
                  }
                  className="h-8 w-10 cursor-pointer rounded border border-white/12 bg-[#090A0F] p-0.5"
                />
                <span className="font-mono text-xs text-zinc-300 uppercase">
                  {config.typography.color}
                </span>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-zinc-400">Text Opacity</span>
                <span className="font-mono text-zinc-200 tabular-nums">
                  {config.typography.opacity}%
                </span>
              </div>
              <input
                type="range"
                aria-label="Text Opacity"
                min={0}
                max={100}
                value={config.typography.opacity}
                onChange={(e) =>
                  onUpdate((prev) => ({
                    ...prev,
                    typography: {
                      ...prev.typography,
                      opacity: Number(e.target.value),
                    },
                  }))
                }
                className="mt-2.5 w-full accent-[#7C5CFF]"
              />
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
          {RUNNING_TEXT_PRESETS.map((preset) => (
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

      {/* Text Shadow & Glow */}
      <section className="space-y-3 border-t border-white/[0.07] pt-4">
        <label className="flex cursor-pointer items-center justify-between">
          <span className="font-display text-xs font-semibold tracking-wider text-zinc-300 uppercase">
            Enable Text Shadow
          </span>
          <input
            type="checkbox"
            checked={config.effects.shadowEnabled}
            onChange={(e) =>
              onUpdate((prev) => ({
                ...prev,
                effects: { ...prev.effects, shadowEnabled: e.target.checked },
              }))
            }
            className="h-4 w-4 rounded accent-[#7C5CFF]"
          />
        </label>

        {config.effects.shadowEnabled && (
          <div className="space-y-3 rounded-lg border border-white/[0.07] bg-[#090A0F] p-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="rt-shadow-color"
                  className="block text-xs font-medium text-zinc-400"
                >
                  Shadow Color
                </label>
                <div className="mt-1.5 flex items-center gap-2">
                  <input
                    id="rt-shadow-color"
                    type="color"
                    value={config.effects.shadowColor}
                    onChange={(e) =>
                      onUpdate((prev) => ({
                        ...prev,
                        effects: {
                          ...prev.effects,
                          shadowColor: e.target.value,
                        },
                      }))
                    }
                    className="h-8 w-10 cursor-pointer rounded border border-white/12 bg-[#090A0F] p-0.5"
                  />
                  <span className="font-mono text-xs text-zinc-300 uppercase">
                    {config.effects.shadowColor}
                  </span>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-zinc-400">Shadow Blur</span>
                  <span className="font-mono text-zinc-200 tabular-nums">
                    {config.effects.shadowBlur}px
                  </span>
                </div>
                <input
                  type="range"
                  aria-label="Shadow Blur"
                  min={0}
                  max={20}
                  value={config.effects.shadowBlur}
                  onChange={(e) =>
                    onUpdate((prev) => ({
                      ...prev,
                      effects: {
                        ...prev.effects,
                        shadowBlur: Number(e.target.value),
                      },
                    }))
                  }
                  className="mt-2.5 w-full accent-[#7C5CFF]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="rt-shadow-x"
                  className="block text-xs font-medium text-zinc-400"
                >
                  Offset X (px)
                </label>
                <input
                  id="rt-shadow-x"
                  type="number"
                  min={-20}
                  max={20}
                  value={config.effects.shadowOffsetX}
                  onChange={(e) =>
                    onUpdate((prev) => ({
                      ...prev,
                      effects: {
                        ...prev.effects,
                        shadowOffsetX: Number(e.target.value) || 0,
                      },
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-white/12 bg-[#11131B] px-2.5 py-1.5 font-mono text-xs text-white tabular-nums focus:border-[#7C5CFF] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="rt-shadow-y"
                  className="block text-xs font-medium text-zinc-400"
                >
                  Offset Y (px)
                </label>
                <input
                  id="rt-shadow-y"
                  type="number"
                  min={-20}
                  max={20}
                  value={config.effects.shadowOffsetY}
                  onChange={(e) =>
                    onUpdate((prev) => ({
                      ...prev,
                      effects: {
                        ...prev.effects,
                        shadowOffsetY: Number(e.target.value) || 0,
                      },
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-white/12 bg-[#11131B] px-2.5 py-1.5 font-mono text-xs text-white tabular-nums focus:border-[#7C5CFF] focus:outline-none"
                />
              </div>
            </div>
          </div>
        )}

        <label className="flex cursor-pointer items-center justify-between pt-1">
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
                htmlFor="rt-glow-color"
                className="block text-xs font-medium text-zinc-400"
              >
                Glow Color
              </label>
              <div className="mt-1.5 flex items-center gap-2">
                <input
                  id="rt-glow-color"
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

      {/* Background & Padding */}
      <section className="space-y-3 border-t border-white/[0.07] pt-4">
        <h3 className="font-display text-xs font-semibold tracking-wider text-zinc-300 uppercase">
          Background
        </h3>

        <div className="grid grid-cols-3 gap-2">
          {(
            [
              { id: "transparent", label: "Transparent" },
              { id: "solid", label: "Solid" },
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
                  htmlFor="rt-bg-color1"
                  className="block text-xs font-medium text-zinc-400"
                >
                  {config.background.type === "gradient"
                    ? "Color 1"
                    : "Background Color"}
                </label>
                <div className="mt-1.5 flex items-center gap-2">
                  <input
                    id="rt-bg-color1"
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
                    htmlFor="rt-bg-color2"
                    className="block text-xs font-medium text-zinc-400"
                  >
                    Color 2
                  </label>
                  <div className="mt-1.5 flex items-center gap-2">
                    <input
                      id="rt-bg-color2"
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
                <span className="font-medium text-zinc-400">
                  Background Opacity
                </span>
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

        <div className="grid grid-cols-2 gap-3 pt-1">
          <div>
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-zinc-400">
                Vertical Padding
              </span>
              <span className="font-mono text-zinc-200 tabular-nums">
                {config.layout.verticalPadding}px
              </span>
            </div>
            <input
              type="range"
              aria-label="Vertical Padding"
              min={0}
              max={50}
              step={2}
              value={config.layout.verticalPadding}
              onChange={(e) =>
                onUpdate((prev) => ({
                  ...prev,
                  layout: {
                    ...prev.layout,
                    verticalPadding: Number(e.target.value),
                  },
                }))
              }
              className="mt-2 w-full accent-[#7C5CFF]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-zinc-400">
                Horizontal Padding
              </span>
              <span className="font-mono text-zinc-200 tabular-nums">
                {config.layout.horizontalPadding}px
              </span>
            </div>
            <input
              type="range"
              aria-label="Horizontal Padding"
              min={0}
              max={100}
              step={4}
              value={config.layout.horizontalPadding}
              onChange={(e) =>
                onUpdate((prev) => ({
                  ...prev,
                  layout: {
                    ...prev.layout,
                    horizontalPadding: Number(e.target.value),
                  },
                }))
              }
              className="mt-2 w-full accent-[#7C5CFF]"
            />
          </div>
        </div>
      </section>

      {/* Layout & Position */}
      <section className="space-y-3 border-t border-white/[0.07] pt-4">
        <h3 className="font-display text-xs font-semibold tracking-wider text-zinc-300 uppercase">
          Layout & Position
        </h3>

        <div>
          <span className="block text-xs font-medium text-zinc-400">
            Vertical Position
          </span>
          <div className="mt-1.5 grid grid-cols-4 gap-1.5">
            {(["top", "center", "bottom", "custom"] as RunningTextPosition[]).map(
              (pos) => {
                const active = config.layout.position === pos;
                return (
                  <button
                    key={pos}
                    type="button"
                    onClick={() =>
                      onUpdate((prev) => ({
                        ...prev,
                        layout: { ...prev.layout, position: pos },
                      }))
                    }
                    className={`rounded-lg border px-2 py-1.5 text-xs font-medium capitalize transition-colors cursor-pointer ${
                      active
                        ? "border-[#7C5CFF] bg-[#7C5CFF]/20 text-white"
                        : "border-white/10 bg-[#090A0F] text-zinc-400 hover:border-white/20 hover:text-zinc-200"
                    }`}
                  >
                    {pos}
                  </button>
                );
              }
            )}
          </div>
        </div>

        {config.layout.position === "custom" && (
          <div>
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-zinc-400">Y Position</span>
              <span className="font-mono text-zinc-200 tabular-nums">
                {config.layout.customY ?? 80}%
              </span>
            </div>
            <input
              type="range"
              aria-label="Custom Y Position"
              min={0}
              max={100}
              value={config.layout.customY ?? 80}
              onChange={(e) =>
                onUpdate((prev) => ({
                  ...prev,
                  layout: { ...prev.layout, customY: Number(e.target.value) },
                }))
              }
              className="mt-2 w-full accent-[#7C5CFF]"
            />
          </div>
        )}

        <div>
          <span className="block text-xs font-medium text-zinc-400">
            Width
          </span>
          <div className="mt-1.5 grid grid-cols-5 gap-1.5">
            {WIDTH_PRESETS.map((w) => {
              const active = !customWidthMode && config.layout.width === w;
              return (
                <button
                  key={w}
                  type="button"
                  onClick={() => {
                    setCustomWidthMode(false);
                    onUpdate((prev) => ({
                      ...prev,
                      layout: { ...prev.layout, width: w },
                    }));
                  }}
                  className={`rounded-lg border px-2 py-1.5 font-mono text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? "border-[#7C5CFF] bg-[#7C5CFF]/20 text-white"
                      : "border-white/10 bg-[#090A0F] text-zinc-400 hover:border-white/20 hover:text-zinc-200"
                  }`}
                >
                  {w}%
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setCustomWidthMode(true)}
              className={`rounded-lg border px-2 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                customWidthMode
                  ? "border-[#7C5CFF] bg-[#7C5CFF]/20 text-white"
                  : "border-white/10 bg-[#090A0F] text-zinc-400 hover:border-white/20 hover:text-zinc-200"
              }`}
            >
              Custom
            </button>
          </div>

          {customWidthMode && (
            <div className="mt-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-zinc-400">Custom Width</span>
                <span className="font-mono text-zinc-200 tabular-nums">
                  {config.layout.width}%
                </span>
              </div>
              <input
                type="range"
                aria-label="Custom Width"
                min={10}
                max={100}
                value={config.layout.width}
                onChange={(e) =>
                  onUpdate((prev) => ({
                    ...prev,
                    layout: { ...prev.layout, width: Number(e.target.value) },
                  }))
                }
                className="mt-1.5 w-full accent-[#7C5CFF]"
              />
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
