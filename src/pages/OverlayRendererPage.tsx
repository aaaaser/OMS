import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { resolveOverlayRenderer } from "../components/overlays/renderer/resolveOverlayRenderer";
import { DEFAULT_OVERLAY_CONFIGS } from "../data/overlayMockData";
import { subscribeOverlay } from "../services/overlayRealtime";
import { overlayStorage } from "../services/overlayStorage";
import {
  DEFAULT_RUNNING_TEXT_CONFIG,
  DEFAULT_VERTICAL_CAROUSEL_CONFIG,
  OverlayInstance,
  OverlayInstanceType,
} from "../types/overlay";
import type { OverlayConfig, OverlayEventType } from "../types/stream";
import type { OMSCommentEvent, OMSEvent } from "../types/tiktok";

type OverlayRendererPageProps = {
  type: OverlayInstanceType;
};

type ActiveAlertState = {
  visible: boolean;
  event: OMSEvent | null;
};

const MAX_SEEN_IDS = 500;
const EXIT_GAP_MS = 260;

function isAlertOverlayType(type: OverlayInstanceType): type is OverlayEventType {
  return (
    type === "follow" ||
    type === "comment" ||
    type === "gift" ||
    type === "like" ||
    type === "share" ||
    type === "subscribe"
  );
}

function buildFallbackInstance(
  id: string,
  type: OverlayInstanceType
): OverlayInstance {
  const now = new Date().toISOString();
  let config: Record<string, unknown>;
  if (type === "running-text") {
    config = structuredClone(DEFAULT_RUNNING_TEXT_CONFIG) as unknown as Record<
      string,
      unknown
    >;
  } else if (type === "vertical-text-carousel") {
    config = structuredClone(
      DEFAULT_VERTICAL_CAROUSEL_CONFIG
    ) as unknown as Record<string, unknown>;
  } else {
    config = structuredClone(DEFAULT_OVERLAY_CONFIGS[type]) as unknown as Record<
      string,
      unknown
    >;
  }

  return {
    id,
    type,
    name: type,
    config,
    enabled: true,
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Standalone Browser Source Renderer.
 * Renders ONLY the configured overlay on a transparent canvas without
 * Dashboard, Sidebar, Header, Editor, Status, or Debug elements.
 * Starts idle/transparent with zero dummy data until real or test events arrive.
 */
export function OverlayRendererPage({ type }: OverlayRendererPageProps) {
  const { id } = useParams<{ id: string }>();
  const [instance, setInstance] = useState<OverlayInstance | null>(() =>
    id ? overlayStorage.getOverlayInstance(id) : null
  );

  // Event-driven live states (always start empty/idle)
  const [activeAlert, setActiveAlert] = useState<ActiveAlertState>({
    visible: false,
    event: null,
  });
  const [recentComments, setRecentComments] = useState<OMSCommentEvent[]>([]);

  const seenIdsRef = useRef<Set<string>>(new Set());
  const seenQueueRef = useRef<string[]>([]);
  const alertQueueRef = useRef<OMSEvent[]>([]);
  const isShowingRef = useRef(false);
  const hideTimerRef = useRef<number | null>(null);
  const nextTimerRef = useRef<number | null>(null);
  const durationMsRef = useRef(5000);

  const effectiveInstance = useMemo(() => {
    if (!id) return null;
    if (instance) return instance;
    return buildFallbackInstance(id, type);
  }, [id, instance, type]);

  const maxComments = useMemo<5 | 10>(() => {
    if (type !== "comment" || !effectiveInstance) return 5;
    const raw = effectiveInstance.config as Partial<OverlayConfig>;
    return raw.maxComments === 10 ? 10 : 5;
  }, [effectiveInstance, type]);

  useEffect(() => {
    if (!isAlertOverlayType(type) || !effectiveInstance) return;
    const raw = effectiveInstance.config as Partial<OverlayConfig>;
    const sec = raw.animation?.duration ?? DEFAULT_OVERLAY_CONFIGS[type].animation.duration;
    durationMsRef.current = Math.max(1500, Math.min(15000, sec * 1000));
  }, [effectiveInstance, type]);

  const clearTimers = useCallback(() => {
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
    if (nextTimerRef.current !== null) {
      window.clearTimeout(nextTimerRef.current);
      nextTimerRef.current = null;
    }
  }, []);

  const showNextAlert = useCallback(() => {
    if (isShowingRef.current) return;
    const nextEvent = alertQueueRef.current.shift();
    if (!nextEvent) {
      setActiveAlert({ visible: false, event: null });
      return;
    }

    isShowingRef.current = true;
    setActiveAlert({ visible: true, event: nextEvent });

    const displayDuration = durationMsRef.current;
    hideTimerRef.current = window.setTimeout(() => {
      hideTimerRef.current = null;
      setActiveAlert({ visible: false, event: null });

      nextTimerRef.current = window.setTimeout(() => {
        nextTimerRef.current = null;
        isShowingRef.current = false;
        showNextAlert();
      }, EXIT_GAP_MS);
    }, displayDuration);
  }, []);

  const recordSeenId = useCallback((eventId: string): boolean => {
    if (seenIdsRef.current.has(eventId)) {
      return false;
    }
    seenIdsRef.current.add(eventId);
    seenQueueRef.current.push(eventId);
    if (seenQueueRef.current.length > MAX_SEEN_IDS) {
      const oldest = seenQueueRef.current.shift();
      if (oldest) seenIdsRef.current.delete(oldest);
    }
    return true;
  }, []);

  // Ensure document root & body are transparent for OBS / TikTok LIVE Studio Browser Source
  useEffect(() => {
    const htmlEl = document.documentElement;
    const bodyEl = document.body;
    const prevHtmlBg = htmlEl.style.backgroundColor;
    const prevBodyBg = bodyEl.style.backgroundColor;

    htmlEl.style.backgroundColor = "transparent";
    bodyEl.style.backgroundColor = "transparent";

    return () => {
      htmlEl.style.backgroundColor = prevHtmlBg;
      bodyEl.style.backgroundColor = prevBodyBg;
    };
  }, []);

  // Load initial configuration from server workspace & storage + listen for WS realtime updates + live alert events
  useEffect(() => {
    clearTimers();
    alertQueueRef.current = [];
    isShowingRef.current = false;
    setActiveAlert({ visible: false, event: null });
    setRecentComments([]);

    if (!id) {
      setInstance(null);
      return;
    }

    let cancelled = false;
    let receivedRealtimeConfig = false;

    setInstance(overlayStorage.getOverlayInstance(id));

    void fetch(`/api/workspace/overlay/${encodeURIComponent(id)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { instance?: OverlayInstance | null } | null) => {
        if (!cancelled && !receivedRealtimeConfig && data?.instance) {
          setInstance(data.instance);
        }
      })
      .catch(() => {
        // Ignore offline/network errors gracefully
      });

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === "oh-my-stream-overlay-instances") {
        setInstance(overlayStorage.getOverlayInstance(id));
      }
    };

    window.addEventListener("storage", handleStorageChange);

    const unsubscribeRealtime = subscribeOverlay(
      id,
      (msg) => {
        receivedRealtimeConfig = true;
        setInstance((prev) => {
          const now = msg.updatedAt ?? new Date().toISOString();
          if (prev && prev.id === msg.overlayId) {
            return {
              ...prev,
              config: msg.config,
              enabled: msg.enabled !== undefined ? msg.enabled : prev.enabled,
              updatedAt: now,
            };
          }
          // Hydrate cleanly if opened in an isolated Browser Source (e.g. OBS / TikTok LIVE Studio)
          return {
            id: msg.overlayId,
            type,
            name: type,
            config: msg.config,
            enabled: msg.enabled !== undefined ? msg.enabled : true,
            createdAt: now,
            updatedAt: now,
          };
        });
      },
      {
        overlayType: type,
        onAlertEvent: (event) => {
          if (event.type !== type) return;
          if (!recordSeenId(event.id)) return;

          console.log(
            `[OVERLAY] Received ${event.type} (${event.id}, source=${event.source}) on ${id}`
          );

          if (event.type === "comment") {
            setRecentComments((prev) =>
              [event, ...prev.filter((c) => c.id !== event.id)].slice(0, 10)
            );
            return;
          }

          alertQueueRef.current.push(event);
          showNextAlert();
        },
      }
    );

    return () => {
      cancelled = true;
      clearTimers();
      window.removeEventListener("storage", handleStorageChange);
      unsubscribeRealtime();
    };
  }, [clearTimers, id, recordSeenId, showNextAlert, type]);

  // Safe empty transparent output if instance doesn't exist, type mismatches, or disabled
  if (
    !effectiveInstance ||
    effectiveInstance.type !== type ||
    !effectiveInstance.enabled
  ) {
    return <div className="h-screen w-screen overflow-hidden bg-transparent" />;
  }

  const Renderer = resolveOverlayRenderer(type);
  const slicedComments =
    type === "comment" ? recentComments.slice(0, maxComments) : [];

  return (
    <div className="h-screen w-screen overflow-hidden bg-transparent">
      <Renderer
        instance={effectiveInstance}
        liveMode={true}
        activeAlertEvent={activeAlert.visible ? activeAlert.event : null}
        recentComments={slicedComments}
      />
    </div>
  );
}
