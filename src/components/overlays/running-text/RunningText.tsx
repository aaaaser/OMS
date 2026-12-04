import { useEffect, useMemo, useRef, useState } from "react";
import { RunningTextConfig } from "../../../types/overlay";

export type RunningTextProps = {
  config: RunningTextConfig;
  isPlaying?: boolean;
  resetSignal?: number;
  itemsOverride?: string[];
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

export function RunningTextRenderer({
  config,
  isPlaying = true,
  resetSignal = 0,
  itemsOverride,
  compact = false,
  className = "",
}: RunningTextProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const sequenceRef = useRef<HTMLDivElement | null>(null);

  const offsetRef = useRef<number>(0);
  const [stageWidth, setStageWidth] = useState<number>(compact ? 320 : 960);
  const [viewportWidth, setViewportWidth] = useState<number>(
    compact ? 320 : 960
  );
  const [sequenceWidth, setSequenceWidth] = useState<number>(400);

  const items = useMemo(() => {
    const source = itemsOverride ?? config.items;
    return source.length >= 1 ? source : ["OH MY STREAM"];
  }, [itemsOverride, config.items]);

  const itemMetaList = useMemo(() => {
    if (itemsOverride) return [];
    return config.textItems ?? [];
  }, [itemsOverride, config.textItems]);

  // Measure stage, ticker viewport, and single sequence width
  useEffect(() => {
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      if (stageRef.current && stageRef.current.clientWidth > 0) {
        setStageWidth(stageRef.current.clientWidth);
      }
      if (viewportRef.current && viewportRef.current.clientWidth > 0) {
        setViewportWidth(viewportRef.current.clientWidth);
      }
      if (sequenceRef.current && sequenceRef.current.offsetWidth > 0) {
        setSequenceWidth(sequenceRef.current.offsetWidth);
      }
    });

    if (stageRef.current) observer.observe(stageRef.current);
    if (viewportRef.current) observer.observe(viewportRef.current);
    if (sequenceRef.current) observer.observe(sequenceRef.current);

    return () => observer.disconnect();
  }, [
    items,
    config.separator.value,
    config.separator.size,
    config.separator.spacing,
    config.typography.fontFamily,
    config.typography.fontSize,
    config.typography.fontWeight,
    config.typography.letterSpacing,
    config.layout.width,
    compact,
  ]);

  const scale = compact
    ? Math.max(0.32, Math.min(0.48, stageWidth / 760))
    : Math.max(0.45, Math.min(1, stageWidth / 920));

  // Reset scroll offset on explicit reset trigger
  useEffect(() => {
    offsetRef.current = 0;
    if (trackRef.current) {
      const startX =
        config.animation.direction === "right" &&
        config.animation.infiniteLoop
          ? -sequenceWidth
          : 0;
      trackRef.current.style.transform = `translate3d(${startX}px, 0, 0)`;
    }
  }, [resetSignal, config.animation.direction, config.animation.infiniteLoop, sequenceWidth]);

  // Continuous seamless animation loop via requestAnimationFrame
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const applyTransform = () => {
      if (!trackRef.current || sequenceWidth <= 0) return;

      if (config.animation.infiniteLoop) {
        const modOffset =
          ((offsetRef.current % sequenceWidth) + sequenceWidth) % sequenceWidth;
        const x =
          config.animation.direction === "left"
            ? -modOffset
            : -sequenceWidth + modOffset;
        trackRef.current.style.transform = `translate3d(${x}px, 0, 0)`;
      } else {
        const totalTravel = viewportWidth + sequenceWidth;
        const clamped = Math.min(offsetRef.current, totalTravel);
        const x =
          config.animation.direction === "left"
            ? viewportWidth - clamped
            : -sequenceWidth + clamped;
        trackRef.current.style.transform = `translate3d(${x}px, 0, 0)`;
      }
    };

    applyTransform();

    if (!isPlaying) {
      return;
    }

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;

      const pxPerSec = config.animation.speed * scale;
      offsetRef.current += pxPerSec * dt;

      if (config.animation.infiniteLoop && sequenceWidth > 0) {
        offsetRef.current = offsetRef.current % sequenceWidth;
      }

      applyTransform();
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [
    isPlaying,
    config.animation.speed,
    config.animation.direction,
    config.animation.infiniteLoop,
    sequenceWidth,
    viewportWidth,
    scale,
  ]);

  const repeatCount = useMemo(() => {
    if (!config.animation.infiniteLoop) return 1;
    if (sequenceWidth <= 0) return 3;
    return Math.max(2, Math.ceil(viewportWidth / sequenceWidth) + 2);
  }, [config.animation.infiniteLoop, viewportWidth, sequenceWidth]);

  const effectiveFontSize = Math.round(config.typography.fontSize * scale);
  const effectiveLetterSpacing = config.typography.letterSpacing * scale;
  const effectiveSepSize = Math.round(config.separator.size * scale);
  const effectiveSepSpacing = Math.round(config.separator.spacing * scale);
  const effectivePadY = Math.round(config.layout.verticalPadding * scale);
  const effectivePadX = Math.round(config.layout.horizontalPadding * scale);

  const textShadowCss = useMemo(() => {
    const parts: string[] = [];
    if (config.effects.shadowEnabled) {
      parts.push(
        `${config.effects.shadowOffsetX}px ${config.effects.shadowOffsetY}px ${config.effects.shadowBlur}px ${config.effects.shadowColor}`
      );
    }
    if (config.effects.glowEnabled) {
      const g1 = Math.max(3, Math.round(config.effects.glowIntensity * 0.25));
      const g2 = Math.max(6, Math.round(config.effects.glowIntensity * 0.6));
      parts.push(`0 0 ${g1}px ${config.effects.glowColor}`);
      parts.push(`0 0 ${g2}px ${config.effects.glowColor}88`);
    }
    return parts.length > 0 ? parts.join(", ") : "none";
  }, [config.effects]);

  const separatorGlowCss = useMemo(() => {
    if (config.separator.animation !== "glow") return "none";
    return `0 0 10px ${config.separator.color}, 0 0 22px ${config.separator.color}99`;
  }, [config.separator.animation, config.separator.color]);

  const backgroundStyle = useMemo(() => {
    const bg = config.background;
    if (bg.type === "solid") {
      return {
        backgroundColor: hexToRgba(bg.color ?? "#090A0F", bg.opacity),
      };
    }
    if (bg.type === "gradient") {
      return {
        backgroundImage: `linear-gradient(90deg, ${hexToRgba(
          bg.color ?? "#090A0F",
          bg.opacity
        )}, ${hexToRgba(bg.color2 ?? "#1B1638", bg.opacity)})`,
      };
    }
    return { backgroundColor: "transparent" };
  }, [config.background]);

  const positionStyle = useMemo(() => {
    if (compact) {
      return {
        top: "50%",
        transform: "translateY(-50%)",
      };
    }
    switch (config.layout.position) {
      case "top":
        return { top: "0%" };
      case "center":
        return { top: "50%", transform: "translateY(-50%)" };
      case "custom":
        return {
          top: `${config.layout.customY ?? 80}%`,
          transform: "translateY(-50%)",
        };
      case "bottom":
      default:
        return { bottom: "0%" };
    }
  }, [config.layout.position, config.layout.customY, compact]);

  const fontFamilyCss = resolveFontFamily(config.typography.fontFamily);
  const sepValue = config.separator.value || "★";

  const renderSequence = (copyIndex: number) => (
    <div
      key={copyIndex}
      ref={copyIndex === 0 ? sequenceRef : undefined}
      aria-hidden={copyIndex > 0 ? true : undefined}
      className="inline-flex shrink-0 items-center whitespace-nowrap"
    >
      {items.map((text, idx) => {
        const meta = itemMetaList[idx];
        const itemFont = meta?.fontFamily
          ? resolveFontFamily(meta.fontFamily)
          : fontFamilyCss;
        const itemFontSize = meta?.fontSize
          ? Math.round(meta.fontSize * scale)
          : effectiveFontSize;
        const itemWeight = meta?.fontWeight ?? config.typography.fontWeight;
        const itemColor = meta?.color ?? config.typography.color;
        const itemOpacity =
          meta?.opacity !== undefined
            ? meta.opacity / 100
            : config.typography.opacity / 100;
        const ox = Math.round((meta?.positionX ?? 0) * scale);
        const oy = Math.round((meta?.positionY ?? 0) * scale);

        return (
          <span
            key={meta?.id ? `${copyIndex}-${meta.id}` : `${copyIndex}-${idx}`}
            className="inline-flex items-center"
          >
            <span
              style={{
                fontFamily: itemFont,
                fontSize: `${itemFontSize}px`,
                fontWeight: itemWeight,
                letterSpacing: `${effectiveLetterSpacing}px`,
                color: itemColor,
                opacity: itemOpacity,
                textShadow: textShadowCss,
                display: ox || oy ? "inline-block" : undefined,
                transform: ox || oy ? `translate(${ox}px, ${oy}px)` : undefined,
              }}
              className="leading-none"
            >
              {text}
            </span>
          <span
            style={{
              color: config.separator.color,
              fontSize: `${effectiveSepSize}px`,
              marginLeft: `${effectiveSepSpacing}px`,
              marginRight: `${effectiveSepSpacing}px`,
              textShadow: separatorGlowCss,
            }}
            className={`inline-block leading-none select-none ${
              config.separator.animation === "pulse"
                ? "animate-separator-pulse"
                : ""
            }`}
          >
            {sepValue}
          </span>
        </span>
        );
      })}
    </div>
  );

  return (
    <div
      ref={stageRef}
      className={`relative h-full w-full overflow-hidden ${className}`}
    >
      <div
        style={{
          ...positionStyle,
          width: compact ? "100%" : `${config.layout.width}%`,
        }}
        className="absolute inset-x-0 mx-auto"
      >
        <div
          ref={viewportRef}
          style={{
            ...backgroundStyle,
            paddingTop: `${effectivePadY}px`,
            paddingBottom: `${effectivePadY}px`,
            paddingLeft: `${effectivePadX}px`,
            paddingRight: `${effectivePadX}px`,
          }}
          className="w-full overflow-hidden"
        >
          <div
            ref={trackRef}
            className="flex w-max will-change-transform select-none"
          >
            {Array.from({ length: repeatCount }).map((_, copyIdx) =>
              renderSequence(copyIdx)
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export const RunningText = RunningTextRenderer;
