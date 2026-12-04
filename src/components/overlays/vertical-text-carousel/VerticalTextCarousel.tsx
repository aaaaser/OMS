import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  CarouselAlignment,
  VerticalTextCarouselConfig,
} from "../../../types/overlay";

export type VerticalTextCarouselProps = {
  config: VerticalTextCarouselConfig;
  isPlaying?: boolean;
  virtualStep?: number;
  onStepChange?: (nextVirtualStep: number) => void;
  compact?: boolean;
  className?: string;
};

function hexToRgba(hex: string, opacityPercent: number): string {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) {
    return `rgba(9, 10, 15, ${opacityPercent / 100})`;
  }
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const alpha = Math.max(0, Math.min(1, opacityPercent / 100));
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function resolveFontFamily(family: string): string {
  switch (family) {
    case "Inter":
      return '"Inter", sans-serif';
    case "Poppins":
      return '"Poppins", sans-serif';
    case "Montserrat":
      return '"Montserrat", sans-serif';
    case "Roboto":
      return '"Roboto", sans-serif';
    case "Arial":
      return "Arial, Helvetica, sans-serif";
    case "System":
    default:
      return "system-ui, -apple-system, BlinkMacSystemFont, sans-serif";
  }
}

const ALIGNMENT_CLASSES: Record<CarouselAlignment, string> = {
  left: "items-start text-left",
  center: "items-center text-center",
  right: "items-end text-right",
};

const VISIBLE_OFFSETS = [-3, -2, -1, 0, 1, 2, 3];

export function VerticalTextCarouselRenderer({
  config,
  isPlaying = true,
  virtualStep: controlledStep,
  onStepChange,
  compact = false,
  className = "",
}: VerticalTextCarouselProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [containerWidth, setContainerWidth] = useState<number>(
    compact ? 320 : 960
  );
  const [internalStep, setInternalStep] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const alternateDirRef = useRef<1 | -1>(1);

  const isControlled = controlledStep !== undefined;
  const activeVirtualStep = isControlled ? controlledStep : internalStep;

  const items = useMemo(
    () => (config.items.length >= 3 ? config.items : ["ITEM 1", "ITEM 2", "ITEM 3"]),
    [config.items]
  );

  // Responsive scale factor so overlay adapts gracefully across 1920x1080, 1280x720, 1080x1920, 720x1280 & cards
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.contentRect.width > 0) {
          setContainerWidth(entry.contentRect.width);
        }
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Auto-advance timer
  useEffect(() => {
    const pausedByHover = config.animation.pauseOnHover && isHovered;
    if (!isPlaying || pausedByHover) return;

    const intervalMs = Math.max(400, config.animation.interval * 1000);
    const timer = window.setInterval(() => {
      const stepDelta = (() => {
        if (config.animation.direction === "up") return 1;
        if (config.animation.direction === "down") return -1;
        return alternateDirRef.current;
      })();

      const computeNext = (curr: number): number => {
        if (!config.animation.infiniteLoop) {
          if (config.animation.direction === "up") {
            return curr >= items.length - 1 ? curr : curr + 1;
          }
          if (config.animation.direction === "down") {
            return curr <= -(items.length - 1) ? curr : curr - 1;
          }
        }

        if (config.animation.direction === "alternate") {
          const nextVal = curr + alternateDirRef.current;
          if (nextVal >= items.length - 1) {
            alternateDirRef.current = -1;
          } else if (nextVal <= 0) {
            alternateDirRef.current = 1;
          }
          return nextVal;
        }

        return curr + stepDelta;
      };

      if (isControlled && onStepChange) {
        onStepChange(computeNext(activeVirtualStep));
      } else {
        setInternalStep((prev) => computeNext(prev));
      }
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [
    isPlaying,
    isHovered,
    config.animation.pauseOnHover,
    config.animation.interval,
    config.animation.direction,
    config.animation.infiniteLoop,
    items.length,
    isControlled,
    onStepChange,
    activeVirtualStep,
  ]);

  // Scale relative to 960px desktop preview baseline
  const scale = compact
    ? Math.max(0.28, Math.min(0.45, containerWidth / 760))
    : Math.max(0.42, Math.min(1, containerWidth / 920));

  const effectiveFontSize = Math.round(config.typography.fontSize * scale);
  const effectiveSpacing = Math.round(config.effects.spacing * scale);
  const rowStepPx = Math.round(effectiveFontSize * 1.15 + effectiveSpacing);

  const backgroundStyle = useMemo(() => {
    const bg = config.background;
    if (bg.type === "solid") {
      return {
        backgroundColor: hexToRgba(bg.color ?? "#090A0F", bg.opacity),
      };
    }
    if (bg.type === "gradient") {
      return {
        backgroundImage: `linear-gradient(180deg, ${hexToRgba(
          bg.color ?? "#090A0F",
          bg.opacity
        )}, ${hexToRgba(bg.color2 ?? "#1B1638", bg.opacity)})`,
      };
    }
    return { backgroundColor: "transparent" };
  }, [config.background]);

  const fontFamilyCss = resolveFontFamily(config.typography.fontFamily);
  const transitionDur = Math.max(0.15, config.animation.transitionDuration);

  return (
    <div
      ref={containerRef}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={backgroundStyle}
      className={`relative flex h-full w-full flex-col justify-center overflow-hidden px-6 sm:px-10 ${
        ALIGNMENT_CLASSES[config.typography.alignment]
      } ${className}`}
    >
      <div
        className={`relative flex w-full flex-col justify-center ${
          ALIGNMENT_CLASSES[config.typography.alignment]
        }`}
        style={{ height: `${rowStepPx * 5}px` }}
      >
        <AnimatePresence initial={false}>
          {VISIBLE_OFFSETS.map((offset) => {
            const virtualIdx = activeVirtualStep + offset;
            const itemIndex =
              ((virtualIdx % items.length) + items.length) % items.length;
            const label = items[itemIndex] || "";
            const itemMeta = config.textItems?.[itemIndex];
            const absOffset = Math.abs(offset);
            const isActive = offset === 0;

            const scaleRatio =
              absOffset === 0
                ? 1
                : absOffset === 1
                  ? 0.74
                  : absOffset === 2
                    ? 0.56
                    : 0.44;

            const inactiveBase = config.colors.inactiveOpacity / 100;
            const opacityValue =
              absOffset === 0
                ? config.colors.activeOpacity / 100
                : absOffset === 1
                  ? inactiveBase
                  : absOffset === 2
                    ? inactiveBase * 0.56
                    : 0;

            const blurPx =
              absOffset === 0
                ? 0
                : absOffset === 1
                  ? Math.round(config.effects.blur * 0.5 * 10) / 10
                  : absOffset === 2
                    ? Math.round(config.effects.blur * 1.5 * 10) / 10
                    : Math.round(config.effects.blur * 2.5 * 10) / 10;

            const yPx = offset * rowStepPx;

            const activeShadow = config.effects.glowEnabled
              ? `0 0 ${Math.max(
                  4,
                  Math.round(config.effects.glowIntensity * 0.35 * scale)
                )}px ${config.effects.glowColor}, 0 0 ${Math.max(
                  8,
                  Math.round(config.effects.glowIntensity * 0.75 * scale)
                )}px ${config.effects.glowColor}88, 0 4px 16px rgba(0,0,0,0.45)`
              : "0 4px 16px rgba(0,0,0,0.35)";

            const activeWeight = Math.min(
              900,
              Math.max(config.typography.fontWeight, 500)
            );
            const inactiveWeight = Math.max(
              400,
              config.typography.fontWeight - 100
            );

            const itemOpacityMult =
              itemMeta?.opacity !== undefined ? itemMeta.opacity / 100 : 1;
            const itemFontSize = itemMeta?.fontSize
              ? Math.round(itemMeta.fontSize * scale)
              : effectiveFontSize;
            const itemFontFamily = itemMeta?.fontFamily
              ? resolveFontFamily(itemMeta.fontFamily)
              : fontFamilyCss;
            const itemOffsetX = Math.round((itemMeta?.positionX ?? 0) * scale);
            const itemOffsetY = Math.round((itemMeta?.positionY ?? 0) * scale);

            return (
              <motion.div
                key={virtualIdx}
                initial={{
                  x: itemOffsetX,
                  y:
                    yPx +
                    itemOffsetY +
                    (offset >= 0 ? rowStepPx * 0.6 : -rowStepPx * 0.6),
                  opacity: 0,
                  scale: scaleRatio * 0.9,
                  filter: `blur(${blurPx + 2}px)`,
                }}
                animate={{
                  x: itemOffsetX,
                  y: yPx + itemOffsetY,
                  opacity: opacityValue * itemOpacityMult,
                  scale: scaleRatio,
                  filter: `blur(${blurPx}px)`,
                }}
                exit={{
                  x: itemOffsetX,
                  y:
                    yPx +
                    itemOffsetY +
                    (offset >= 0 ? rowStepPx * 0.6 : -rowStepPx * 0.6),
                  opacity: 0,
                  scale: scaleRatio * 0.85,
                  filter: `blur(${blurPx + 2}px)`,
                }}
                transition={{
                  duration: transitionDur,
                  ease: [0.16, 1, 0.3, 1],
                }}
                style={{
                  fontFamily: itemFontFamily,
                  fontSize: `${itemFontSize}px`,
                  fontWeight: isActive
                    ? itemMeta?.fontWeight ?? activeWeight
                    : inactiveWeight,
                  color:
                    itemMeta?.color && isActive
                      ? itemMeta.color
                      : isActive
                        ? config.colors.active
                        : config.colors.inactive,
                  textShadow: isActive ? activeShadow : "none",
                  transformOrigin:
                    config.typography.alignment === "left"
                      ? "left center"
                      : config.typography.alignment === "right"
                        ? "right center"
                        : "center center",
                }}
                className="pointer-events-none absolute max-w-full truncate leading-none tracking-tight select-none"
              >
                {label}
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}

export const VerticalTextCarousel = VerticalTextCarouselRenderer;
