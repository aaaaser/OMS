import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { resolveOverlayRenderer } from "../components/overlays/renderer/resolveOverlayRenderer";
import { DEFAULT_OVERLAY_CONFIGS } from "../data/overlayMockData";
import { overlayConfigService } from "../services/overlayConfigService";
import { subscribeOverlay } from "../services/overlayRealtime";
import { overlayStorage } from "../services/overlayStorage";
import type { OverlayInstance } from "../types/overlay";
import type { OverlayConfig, OverlayEventType } from "../types/stream";
import type { OMSCommentEvent, OMSEvent } from "../types/tiktok";
import type { WorkspaceHydrationResponse } from "../types/workspace";

export type UnifiedOverlayMode = "all" | "alert" | "chat";

type UnifiedOverlayPageProps = {
  mode: UnifiedOverlayMode;
};

type ActiveAlertState = {
  visible: boolean;
  event: OMSEvent | null;
};

const ALERT_EVENT_TYPES: OverlayEventType[] = [
  "gift",
  "follow",
  "like",
  "share",
  "subscribe",
];

const MAX_SEEN_IDS = 500;
const EXIT_GAP_MS = 260;

function resolveActiveInstancesByType(): Record<
  OverlayEventType,
  OverlayInstance
> {
  const savedConfigs = overlayConfigService.loadAllConfigs();
  const map = {} as Record<OverlayEventType, OverlayInstance>;

  const allTypes: OverlayEventType[] = [...ALERT_EVENT_TYPES, "comment"];
  const stored = overlayStorage.getAllOverlayInstances();

  for (const eventType of allTypes) {
    const existing = stored.find((inst) => inst.type === eventType);
    if (existing) {
      map[eventType] = existing;
    } else {
      const now = new Date().toISOString();
      map[eventType] = {
        id: `oms-live-${eventType}`,
        type: eventType,
        name: `${eventType} Overlay`,
        config: (savedConfigs[eventType] ??
          DEFAULT_OVERLAY_CONFIGS[eventType]) as unknown as Record<
          string,
          unknown
        >,
        enabled: true,
        createdAt: now,
        updatedAt: now,
      };
    }
  }

  return map;
}

/**
 * Standalone Transparent Unified Overlay (/overlay, /overlay/alert, /overlay/chat).
 * No dashboard chrome, no dummy data on startup, pure real-time WebSocket rendering.
 */
export function UnifiedOverlayPage({ mode }: UnifiedOverlayPageProps) {
  const [instancesByType, setInstancesByType] = useState<
    Record<OverlayEventType, OverlayInstance>
  >(() => resolveActiveInstancesByType());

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
  const instancesRef = useRef(instancesByType);
  instancesRef.current = instancesByType;

  const activeTypes = useMemo<OverlayEventType[]>(() => {
    if (mode === "chat") return ["comment"];
    if (mode === "alert") return ALERT_EVENT_TYPES;
    return [...ALERT_EVENT_TYPES, "comment"];
  }, [mode]);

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

    const inst = instancesRef.current[nextEvent.type];
    const cfg = (inst?.config ?? {}) as Partial<OverlayConfig>;
    const sec =
      cfg.animation?.duration ??
      DEFAULT_OVERLAY_CONFIGS[nextEvent.type].animation.duration;
    const displayDuration = Math.max(1500, Math.min(15000, sec * 1000));

    isShowingRef.current = true;
    setActiveAlert({ visible: true, event: nextEvent });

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
    if (seenIdsRef.current.has(eventId)) return false;
    seenIdsRef.current.add(eventId);
    seenQueueRef.current.push(eventId);
    if (seenQueueRef.current.length > MAX_SEEN_IDS) {
      const oldest = seenQueueRef.current.shift();
      if (oldest) seenIdsRef.current.delete(oldest);
    }
    return true;
  }, []);

  // Ensure completely transparent OBS / Browser Source canvas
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

  useEffect(() => {
    clearTimers();
    alertQueueRef.current = [];
    isShowingRef.current = false;
    setActiveAlert({ visible: false, event: null });
    setRecentComments([]);

    const initialMap = resolveActiveInstancesByType();
    setInstancesByType(initialMap);

    let cancelled = false;
    void fetch("/api/workspace")
      .then((res) => (res.ok ? res.json() : null))
      .then((payload: WorkspaceHydrationResponse | null) => {
        if (cancelled || !payload?.workspace) return;
        const ws = payload.workspace;
        const allTypes: OverlayEventType[] = [...ALERT_EVENT_TYPES, "comment"];
        setInstancesByType((prev) => {
          const next = { ...prev };
          for (const evType of allTypes) {
            const inst = ws.overlaySettings.instances.find(
              (item) => item.type === evType
            );
            if (inst) {
              next[evType] = inst;
            } else if (ws.alertSettings[evType]) {
              next[evType] = {
                ...prev[evType],
                config: ws.alertSettings[evType] as unknown as Record<
                  string,
                  unknown
                >,
                enabled: ws.alertSettings[evType].enabled,
              };
            }
          }
          return next;
        });
      })
      .catch(() => {
        // Ignore network errors cleanly
      });

    const handleStorageChange = () => {
      setInstancesByType(resolveActiveInstancesByType());
    };
    window.addEventListener("storage", handleStorageChange);

    const unsubscribers: Array<() => void> = [];

    for (const eventType of activeTypes) {
      const channelId = initialMap[eventType].id;
      const unsub = subscribeOverlay(
        channelId,
        (msg) => {
          setInstancesByType((prev) => {
            const existing = prev[eventType];
            const now = msg.updatedAt ?? new Date().toISOString();
            return {
              ...prev,
              [eventType]: {
                ...existing,
                config: msg.config,
                enabled:
                  msg.enabled !== undefined ? msg.enabled : existing.enabled,
                updatedAt: now,
              },
            };
          });
        },
        {
          overlayType: eventType,
          onAlertEvent: (event) => {
            if (event.type !== eventType) return;
            if (!recordSeenId(event.id)) return;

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
      unsubscribers.push(unsub);
    }

    return () => {
      cancelled = true;
      clearTimers();
      window.removeEventListener("storage", handleStorageChange);
      for (const unsub of unsubscribers) {
        unsub();
      }
    };
  }, [activeTypes, clearTimers, recordSeenId, showNextAlert]);

  const activeAlertType = activeAlert.visible ? activeAlert.event?.type : null;
  const activeAlertInstance = activeAlertType
    ? instancesByType[activeAlertType]
    : null;
  const AlertRenderer = activeAlertType
    ? resolveOverlayRenderer(activeAlertType)
    : null;

  const commentInstance = instancesByType.comment;
  const commentCfg = commentInstance.config as Partial<OverlayConfig>;
  const maxComments = commentCfg.maxComments === 10 ? 10 : 5;
  const CommentRenderer = resolveOverlayRenderer("comment");

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-transparent">
      {mode !== "chat" && activeAlertInstance && AlertRenderer && (
        <div className="pointer-events-none absolute inset-0 bg-transparent">
          <AlertRenderer
            instance={activeAlertInstance}
            liveMode={true}
            activeAlertEvent={activeAlert.event}
          />
        </div>
      )}

      {mode !== "alert" && recentComments.length > 0 && (
        <div className="pointer-events-none absolute inset-0 bg-transparent">
          <CommentRenderer
            instance={commentInstance}
            liveMode={true}
            recentComments={recentComments.slice(0, maxComments)}
          />
        </div>
      )}
    </div>
  );
}
