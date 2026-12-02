import { motion } from "motion/react";
import React from "react";
import { DEFAULT_OVERLAY_CONFIGS, OVERLAY_EVENT_META } from "../../../data/overlayMockData";
import { getOverlayStyleById, OVERLAY_STYLES_BY_EVENT } from "../../../data/overlayStyles";
import {
  DEFAULT_RUNNING_TEXT_CONFIG,
  DEFAULT_VERTICAL_CAROUSEL_CONFIG,
  OverlayInstance,
  OverlayInstanceType,
  RunningTextConfig,
  VerticalTextCarouselConfig,
} from "../../../types/overlay";
import {
  OverlayConfig,
  OverlayEventType,
  OverlayPosition,
} from "../../../types/stream";
import { OverlayAlertRenderer } from "../OverlayAlertRenderer";
import { RunningTextRenderer } from "../running-text/RunningText";
import { VerticalTextCarouselRenderer } from "../vertical-text-carousel/VerticalTextCarousel";

export type OverlayRendererComponentProps = {
  instance: OverlayInstance;
  compact?: boolean;
};

const POSITION_CLASSES: Record<OverlayPosition, string> = {
  "Top Left": "items-start justify-start",
  "Top Center": "items-start justify-center",
  "Top Right": "items-start justify-end",
  "Center Left": "items-center justify-start",
  Center: "items-center justify-center",
  "Center Right": "items-center justify-end",
  "Bottom Left": "items-end justify-start",
  "Bottom Center": "items-end justify-center",
  "Bottom Right": "items-end justify-end",
};

function AlertInstanceRenderer({
  instance,
  eventType,
  compact = false,
}: {
  instance: OverlayInstance;
  eventType: OverlayEventType;
  compact?: boolean;
}) {
  if (!instance.enabled) {
    return <div className="h-full w-full bg-transparent" />;
  }

  const rawCfg = instance.config as Partial<OverlayConfig>;
  const fallbackCfg = DEFAULT_OVERLAY_CONFIGS[eventType];
  const mergedConfig: OverlayConfig = {
    ...fallbackCfg,
    ...rawCfg,
    eventType,
    text: { ...fallbackCfg.text, ...(rawCfg.text ?? {}) },
    typography: { ...fallbackCfg.typography, ...(rawCfg.typography ?? {}) },
    background: { ...fallbackCfg.background, ...(rawCfg.background ?? {}) },
    animation: { ...fallbackCfg.animation, ...(rawCfg.animation ?? {}) },
    sound: { ...fallbackCfg.sound, ...(rawCfg.sound ?? {}) },
  };

  if (!mergedConfig.enabled) {
    return <div className="h-full w-full bg-transparent" />;
  }

  const style =
    getOverlayStyleById(mergedConfig.styleId) ??
    OVERLAY_STYLES_BY_EVENT[eventType][0];
  const samplePayload = OVERLAY_EVENT_META[eventType].defaultSamplePayload;

  return (
    <div
      className={`flex h-full w-full bg-transparent ${
        compact ? "p-3" : "p-6 sm:p-10"
      } ${POSITION_CLASSES[mergedConfig.position] ?? POSITION_CLASSES["Bottom Center"]}`}
    >
      <motion.div
        key={`${instance.id}-${mergedConfig.styleId}-${instance.updatedAt}`}
        initial={{ opacity: 0, y: 18, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      >
        <OverlayAlertRenderer
          style={style}
          config={mergedConfig}
          payload={samplePayload}
          compact={compact}
        />
      </motion.div>
    </div>
  );
}

export function FollowOverlayRenderer(props: OverlayRendererComponentProps) {
  return <AlertInstanceRenderer {...props} eventType="follow" />;
}

export function CommentOverlayRenderer(props: OverlayRendererComponentProps) {
  return <AlertInstanceRenderer {...props} eventType="comment" />;
}

export function GiftOverlayRenderer(props: OverlayRendererComponentProps) {
  return <AlertInstanceRenderer {...props} eventType="gift" />;
}

export function LikeOverlayRenderer(props: OverlayRendererComponentProps) {
  return <AlertInstanceRenderer {...props} eventType="like" />;
}

export function ShareOverlayRenderer(props: OverlayRendererComponentProps) {
  return <AlertInstanceRenderer {...props} eventType="share" />;
}

export function SubscribeOverlayRenderer(props: OverlayRendererComponentProps) {
  return <AlertInstanceRenderer {...props} eventType="subscribe" />;
}

export function RunningTextOverlayRenderer({
  instance,
  compact = false,
}: OverlayRendererComponentProps) {
  if (!instance.enabled) {
    return <div className="h-full w-full bg-transparent" />;
  }

  const rawCfg = instance.config as Partial<RunningTextConfig>;
  const config: RunningTextConfig = {
    ...DEFAULT_RUNNING_TEXT_CONFIG,
    ...rawCfg,
    items:
      Array.isArray(rawCfg.items) && rawCfg.items.length >= 3
        ? rawCfg.items
        : DEFAULT_RUNNING_TEXT_CONFIG.items,
    separator: {
      ...DEFAULT_RUNNING_TEXT_CONFIG.separator,
      ...(rawCfg.separator ?? {}),
    },
    animation: {
      ...DEFAULT_RUNNING_TEXT_CONFIG.animation,
      ...(rawCfg.animation ?? {}),
    },
    typography: {
      ...DEFAULT_RUNNING_TEXT_CONFIG.typography,
      ...(rawCfg.typography ?? {}),
    },
    effects: {
      ...DEFAULT_RUNNING_TEXT_CONFIG.effects,
      ...(rawCfg.effects ?? {}),
    },
    background: {
      ...DEFAULT_RUNNING_TEXT_CONFIG.background,
      ...(rawCfg.background ?? {}),
    },
    layout: {
      ...DEFAULT_RUNNING_TEXT_CONFIG.layout,
      ...(rawCfg.layout ?? {}),
    },
  };

  return (
    <RunningTextRenderer config={config} isPlaying={true} compact={compact} />
  );
}

export function VerticalTextCarouselOverlayRenderer({
  instance,
  compact = false,
}: OverlayRendererComponentProps) {
  if (!instance.enabled) {
    return <div className="h-full w-full bg-transparent" />;
  }

  const rawCfg = instance.config as Partial<VerticalTextCarouselConfig>;
  const config: VerticalTextCarouselConfig = {
    ...DEFAULT_VERTICAL_CAROUSEL_CONFIG,
    ...rawCfg,
    items:
      Array.isArray(rawCfg.items) && rawCfg.items.length >= 3
        ? rawCfg.items
        : DEFAULT_VERTICAL_CAROUSEL_CONFIG.items,
    animation: {
      ...DEFAULT_VERTICAL_CAROUSEL_CONFIG.animation,
      ...(rawCfg.animation ?? {}),
    },
    typography: {
      ...DEFAULT_VERTICAL_CAROUSEL_CONFIG.typography,
      ...(rawCfg.typography ?? {}),
    },
    colors: {
      ...DEFAULT_VERTICAL_CAROUSEL_CONFIG.colors,
      ...(rawCfg.colors ?? {}),
    },
    effects: {
      ...DEFAULT_VERTICAL_CAROUSEL_CONFIG.effects,
      ...(rawCfg.effects ?? {}),
    },
    background: {
      ...DEFAULT_VERTICAL_CAROUSEL_CONFIG.background,
      ...(rawCfg.background ?? {}),
    },
  };

  return (
    <VerticalTextCarouselRenderer
      config={config}
      isPlaying={true}
      compact={compact}
    />
  );
}

const RENDERER_REGISTRY: Record<
  OverlayInstanceType,
  React.ComponentType<OverlayRendererComponentProps>
> = {
  follow: FollowOverlayRenderer,
  comment: CommentOverlayRenderer,
  gift: GiftOverlayRenderer,
  like: LikeOverlayRenderer,
  share: ShareOverlayRenderer,
  subscribe: SubscribeOverlayRenderer,
  "running-text": RunningTextOverlayRenderer,
  "vertical-text-carousel": VerticalTextCarouselOverlayRenderer,
};

export function resolveOverlayRenderer(
  type: OverlayInstanceType
): React.ComponentType<OverlayRendererComponentProps> {
  return RENDERER_REGISTRY[type] ?? FollowOverlayRenderer;
}
