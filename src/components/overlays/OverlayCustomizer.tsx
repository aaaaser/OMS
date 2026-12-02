import { AnimatePresence, motion } from "motion/react";
import { RotateCcw, Save, Volume2, X } from "lucide-react";
import {
  ANIMATION_OPTIONS,
  FONT_FAMILY_OPTIONS,
  FONT_WEIGHT_OPTIONS,
  POSITION_OPTIONS,
  SOUND_FILE_OPTIONS,
} from "../../data/overlayMockData";
import {
  OverlayAnimationType,
  OverlayConfig,
  OverlayPosition,
} from "../../types/stream";

type OverlayCustomizerProps = {
  isOpen: boolean;
  config: OverlayConfig;
  styleName: string;
  onClose: () => void;
  onChange: (updater: (prev: OverlayConfig) => OverlayConfig) => void;
  onSave: () => void;
  onReset: () => void;
};

export function OverlayCustomizer({
  isOpen,
  config,
  styleName,
  onClose,
  onChange,
  onSave,
  onReset,
}: OverlayCustomizerProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Customize Overlay"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-0 bg-black/65 backdrop-blur-xs"
            onClick={onClose}
          />

          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-white/[0.1] bg-[#0E1017] shadow-[0_0_50px_rgba(0,0,0,0.7)]"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] px-6 py-4">
              <div>
                <h2 className="font-display text-base font-semibold text-white">
                  Customize Overlay
                </h2>
                <p className="mt-0.5 text-xs text-zinc-400">
                  Editing style:{" "}
                  <span className="text-[#A78BFA]">{styleName}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-white cursor-pointer"
                aria-label="Close customizer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scrollable Form Sections */}
            <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
              {/* 1. Text */}
              <section className="space-y-3">
                <h3 className="font-display text-xs font-semibold tracking-wider text-zinc-300 uppercase">
                  Text
                </h3>
                <div className="space-y-3">
                  <div>
                    <label
                      htmlFor="cust-title"
                      className="block text-xs font-medium text-zinc-400"
                    >
                      Title
                    </label>
                    <input
                      id="cust-title"
                      type="text"
                      value={config.text.title}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          text: { ...prev.text, title: e.target.value },
                        }))
                      }
                      className="mt-1.5 w-full rounded-lg border border-white/12 bg-[#090A0F] px-3 py-2 text-sm text-white focus:border-[#7C5CFF] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="cust-username"
                      className="block text-xs font-medium text-zinc-400"
                    >
                      Username
                    </label>
                    <input
                      id="cust-username"
                      type="text"
                      value={config.text.username}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          text: { ...prev.text, username: e.target.value },
                        }))
                      }
                      className="mt-1.5 w-full rounded-lg border border-white/12 bg-[#090A0F] px-3 py-2 font-mono text-sm text-white focus:border-[#7C5CFF] focus:outline-none"
                    />
                  </div>
                </div>
              </section>

              {/* 2. Typography */}
              <section className="space-y-3 border-t border-white/[0.07] pt-5">
                <h3 className="font-display text-xs font-semibold tracking-wider text-zinc-300 uppercase">
                  Typography
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <div className="col-span-2">
                    <label
                      htmlFor="cust-font"
                      className="block text-xs font-medium text-zinc-400"
                    >
                      Font
                    </label>
                    <select
                      id="cust-font"
                      value={config.typography.fontFamily}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          typography: {
                            ...prev.typography,
                            fontFamily: e.target.value,
                          },
                        }))
                      }
                      className="mt-1.5 w-full rounded-lg border border-white/12 bg-[#090A0F] px-3 py-2 text-sm text-white focus:border-[#7C5CFF] focus:outline-none"
                    >
                      {FONT_FAMILY_OPTIONS.map((font) => (
                        <option key={font} value={font}>
                          {font}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="cust-font-size"
                      className="block text-xs font-medium text-zinc-400"
                    >
                      Font Size (px)
                    </label>
                    <input
                      id="cust-font-size"
                      type="number"
                      min={12}
                      max={120}
                      value={config.typography.fontSize}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          typography: {
                            ...prev.typography,
                            fontSize: Number(e.target.value) || 24,
                          },
                        }))
                      }
                      className="mt-1.5 w-full rounded-lg border border-white/12 bg-[#090A0F] px-3 py-2 font-mono text-sm text-white tabular-nums focus:border-[#7C5CFF] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="cust-font-weight"
                      className="block text-xs font-medium text-zinc-400"
                    >
                      Font Weight
                    </label>
                    <select
                      id="cust-font-weight"
                      value={config.typography.fontWeight}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          typography: {
                            ...prev.typography,
                            fontWeight: e.target.value,
                          },
                        }))
                      }
                      className="mt-1.5 w-full rounded-lg border border-white/12 bg-[#090A0F] px-3 py-2 text-sm text-white focus:border-[#7C5CFF] focus:outline-none"
                    >
                      {FONT_WEIGHT_OPTIONS.map((weight) => (
                        <option key={weight} value={weight}>
                          {weight}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="col-span-2">
                    <label
                      htmlFor="cust-text-color"
                      className="block text-xs font-medium text-zinc-400"
                    >
                      Text Color
                    </label>
                    <div className="mt-1.5 flex items-center gap-2.5">
                      <input
                        id="cust-text-color"
                        type="color"
                        value={config.typography.color}
                        onChange={(e) =>
                          onChange((prev) => ({
                            ...prev,
                            typography: {
                              ...prev.typography,
                              color: e.target.value,
                            },
                          }))
                        }
                        className="h-9 w-11 cursor-pointer rounded-md border border-white/12 bg-[#090A0F] p-0.5"
                      />
                      <span className="font-mono text-xs text-zinc-300 uppercase">
                        {config.typography.color}
                      </span>
                    </div>
                  </div>
                </div>
              </section>

              {/* 3. Background */}
              <section className="space-y-3 border-t border-white/[0.07] pt-5">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-xs font-semibold tracking-wider text-zinc-300 uppercase">
                    Background
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      onChange((prev) => ({
                        ...prev,
                        background: {
                          ...prev.background,
                          enabled: !prev.background.enabled,
                        },
                      }))
                    }
                    className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                      config.background.enabled
                        ? "border-emerald-500/35 bg-emerald-500/15 text-emerald-300"
                        : "border-white/12 bg-white/[0.04] text-zinc-400"
                    }`}
                  >
                    {config.background.enabled ? "Enabled" : "Disabled"}
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="cust-bg-color"
                      className="block text-xs font-medium text-zinc-400"
                    >
                      Background Color
                    </label>
                    <div className="mt-1.5 flex items-center gap-2">
                      <input
                        id="cust-bg-color"
                        type="color"
                        disabled={!config.background.enabled}
                        value={config.background.color}
                        onChange={(e) =>
                          onChange((prev) => ({
                            ...prev,
                            background: {
                              ...prev.background,
                              color: e.target.value,
                            },
                          }))
                        }
                        className="h-9 w-11 cursor-pointer rounded-md border border-white/12 bg-[#090A0F] p-0.5 disabled:opacity-40"
                      />
                      <span className="font-mono text-xs text-zinc-300 uppercase">
                        {config.background.color}
                      </span>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="cust-bg-opacity"
                      className="flex items-center justify-between text-xs font-medium text-zinc-400"
                    >
                      <span>Opacity</span>
                      <span className="font-mono text-zinc-200 tabular-nums">
                        {config.background.opacity}%
                      </span>
                    </label>
                    <input
                      id="cust-bg-opacity"
                      type="range"
                      min={0}
                      max={100}
                      disabled={!config.background.enabled}
                      value={config.background.opacity}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          background: {
                            ...prev.background,
                            opacity: Number(e.target.value),
                          },
                        }))
                      }
                      className="mt-3 w-full accent-[#7C5CFF] disabled:opacity-40"
                    />
                  </div>
                </div>
              </section>

              {/* 4. Position */}
              <section className="space-y-3 border-t border-white/[0.07] pt-5">
                <h3 className="font-display text-xs font-semibold tracking-wider text-zinc-300 uppercase">
                  Position
                </h3>
                <select
                  aria-label="Overlay Position"
                  value={config.position}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      position: e.target.value as OverlayPosition,
                    }))
                  }
                  className="w-full rounded-lg border border-white/12 bg-[#090A0F] px-3 py-2 text-sm text-white focus:border-[#7C5CFF] focus:outline-none"
                >
                  {POSITION_OPTIONS.map((pos) => (
                    <option key={pos} value={pos}>
                      {pos}
                    </option>
                  ))}
                </select>
              </section>

              {/* 5. Animation */}
              <section className="space-y-3 border-t border-white/[0.07] pt-5">
                <h3 className="font-display text-xs font-semibold tracking-wider text-zinc-300 uppercase">
                  Animation
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="cust-anim-in"
                      className="block text-xs font-medium text-zinc-400"
                    >
                      Entrance
                    </label>
                    <select
                      id="cust-anim-in"
                      value={config.animation.entrance}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          animation: {
                            ...prev.animation,
                            entrance: e.target.value as OverlayAnimationType,
                          },
                        }))
                      }
                      className="mt-1.5 w-full rounded-lg border border-white/12 bg-[#090A0F] px-3 py-2 text-sm text-white focus:border-[#7C5CFF] focus:outline-none"
                    >
                      {ANIMATION_OPTIONS.map((anim) => (
                        <option key={anim} value={anim}>
                          {anim}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="cust-anim-out"
                      className="block text-xs font-medium text-zinc-400"
                    >
                      Exit
                    </label>
                    <select
                      id="cust-anim-out"
                      value={config.animation.exit}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          animation: {
                            ...prev.animation,
                            exit: e.target.value as OverlayAnimationType,
                          },
                        }))
                      }
                      className="mt-1.5 w-full rounded-lg border border-white/12 bg-[#090A0F] px-3 py-2 text-sm text-white focus:border-[#7C5CFF] focus:outline-none"
                    >
                      {ANIMATION_OPTIONS.map((anim) => (
                        <option key={anim} value={anim}>
                          {anim}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="col-span-2">
                    <label
                      htmlFor="cust-anim-dur"
                      className="flex items-center justify-between text-xs font-medium text-zinc-400"
                    >
                      <span>Duration</span>
                      <span className="font-mono text-zinc-200 tabular-nums">
                        {config.animation.duration} seconds
                      </span>
                    </label>
                    <input
                      id="cust-anim-dur"
                      type="range"
                      min={1}
                      max={15}
                      value={config.animation.duration}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          animation: {
                            ...prev.animation,
                            duration: Number(e.target.value),
                          },
                        }))
                      }
                      className="mt-2 w-full accent-[#7C5CFF]"
                    />
                  </div>
                </div>
              </section>

              {/* 6. Sound */}
              <section className="space-y-3 border-t border-white/[0.07] pt-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Volume2
                      className="h-3.5 w-3.5 text-[#A78BFA]"
                      aria-hidden="true"
                    />
                    <h3 className="font-display text-xs font-semibold tracking-wider text-zinc-300 uppercase">
                      Sound
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onChange((prev) => ({
                        ...prev,
                        sound: { ...prev.sound, enabled: !prev.sound.enabled },
                      }))
                    }
                    className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                      config.sound.enabled
                        ? "border-emerald-500/35 bg-emerald-500/15 text-emerald-300"
                        : "border-white/12 bg-white/[0.04] text-zinc-400"
                    }`}
                  >
                    {config.sound.enabled ? "Enabled" : "Muted"}
                  </button>
                </div>

                <div>
                  <label
                    htmlFor="cust-sound-vol"
                    className="flex items-center justify-between text-xs font-medium text-zinc-400"
                  >
                    <span>Volume</span>
                    <span className="font-mono text-zinc-200 tabular-nums">
                      {config.sound.volume}%
                    </span>
                  </label>
                  <input
                    id="cust-sound-vol"
                    type="range"
                    min={0}
                    max={100}
                    disabled={!config.sound.enabled}
                    value={config.sound.volume}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        sound: {
                          ...prev.sound,
                          volume: Number(e.target.value),
                        },
                      }))
                    }
                    className="mt-2 w-full accent-[#7C5CFF] disabled:opacity-40"
                  />
                </div>

                <div>
                  <label
                    htmlFor="cust-sound-file"
                    className="block text-xs font-medium text-zinc-400"
                  >
                    Sound File (Placeholder)
                  </label>
                  <select
                    id="cust-sound-file"
                    disabled={!config.sound.enabled}
                    value={config.sound.file ?? SOUND_FILE_OPTIONS[0]}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        sound: { ...prev.sound, file: e.target.value },
                      }))
                    }
                    className="mt-1.5 w-full rounded-lg border border-white/12 bg-[#090A0F] px-3 py-2 text-sm text-white focus:border-[#7C5CFF] focus:outline-none disabled:opacity-40"
                  >
                    {SOUND_FILE_OPTIONS.map((file) => (
                      <option key={file} value={file}>
                        {file}
                      </option>
                    ))}
                  </select>
                </div>
              </section>

              {/* 7. Comment Feed Limit (only for Comment overlay) */}
              {config.eventType === "comment" && (
                <section className="space-y-3 border-t border-white/[0.07] pt-5">
                  <h3 className="font-display text-xs font-semibold tracking-wider text-zinc-300 uppercase">
                    Recent Comments
                  </h3>

                  <div>
                    <span className="block text-xs font-medium text-zinc-400">
                      Max Visible Comments
                    </span>
                    <div className="mt-1.5 grid grid-cols-2 gap-2">
                      {([5, 10] as const).map((limit) => {
                        const selected = (config.maxComments ?? 5) === limit;
                        return (
                          <button
                            key={limit}
                            type="button"
                            onClick={() =>
                              onChange((prev) => ({
                                ...prev,
                                maxComments: limit,
                              }))
                            }
                            className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                              selected
                                ? "border-[#7C5CFF] bg-[#7C5CFF]/20 text-white"
                                : "border-white/12 bg-[#090A0F] text-zinc-400 hover:border-white/25 hover:text-zinc-200"
                            }`}
                          >
                            {limit} Comments
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs font-medium text-zinc-400">
                      Show Timestamp
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onChange((prev) => ({
                          ...prev,
                          showTimestamp: !(prev.showTimestamp ?? true),
                        }))
                      }
                      className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                        config.showTimestamp ?? true
                          ? "border-emerald-500/35 bg-emerald-500/15 text-emerald-300"
                          : "border-white/12 bg-white/[0.04] text-zinc-400"
                      }`}
                    >
                      {(config.showTimestamp ?? true) ? "Visible" : "Hidden"}
                    </button>
                  </div>
                </section>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between gap-3 border-t border-white/[0.08] bg-[#0C0E14] px-6 py-4">
              <button
                type="button"
                onClick={onReset}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.03] px-3 py-2 text-xs font-medium text-zinc-300 transition-colors hover:bg-white/[0.08] hover:text-white cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg border border-white/12 bg-white/[0.03] px-3.5 py-2 text-xs font-medium text-zinc-300 transition-colors hover:bg-white/[0.08] hover:text-white cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSave();
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#7C5CFF] px-4 py-2 text-xs font-medium text-white shadow-[0_0_18px_rgba(124,92,255,0.28)] transition-colors hover:bg-[#6D4AFF] cursor-pointer"
                >
                  <Save className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Save</span>
                </button>
              </div>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
