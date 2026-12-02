import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { resolveOverlayRenderer } from "../components/overlays/renderer/resolveOverlayRenderer";
import { subscribeOverlay } from "../services/overlayRealtime";
import { overlayStorage } from "../services/overlayStorage";
import { OverlayInstance, OverlayInstanceType } from "../types/overlay";

type OverlayRendererPageProps = {
  type: OverlayInstanceType;
};

/**
 * Standalone Browser Source Renderer.
 * Renders ONLY the configured overlay on a transparent canvas without
 * Dashboard, Sidebar, Header, Editor, Status, or Debug elements.
 */
export function OverlayRendererPage({ type }: OverlayRendererPageProps) {
  const { id } = useParams<{ id: string }>();
  const [instance, setInstance] = useState<OverlayInstance | null>(() =>
    id ? overlayStorage.getOverlayInstance(id) : null
  );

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

  // Load initial configuration from storage + listen for same-browser storage & realtime WebSocket updates
  useEffect(() => {
    if (!id) {
      setInstance(null);
      return;
    }

    setInstance(overlayStorage.getOverlayInstance(id));

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === "oh-my-stream-overlay-instances") {
        setInstance(overlayStorage.getOverlayInstance(id));
      }
    };

    window.addEventListener("storage", handleStorageChange);

    const unsubscribeRealtime = subscribeOverlay(id, (msg) => {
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
    });

    return () => {
      window.removeEventListener("storage", handleStorageChange);
      unsubscribeRealtime();
    };
  }, [id, type]);

  // Safe empty transparent output if instance doesn't exist, type mismatches, or disabled
  if (!instance || instance.type !== type || !instance.enabled) {
    return <div className="h-screen w-screen overflow-hidden bg-transparent" />;
  }

  const Renderer = resolveOverlayRenderer(type);

  return (
    <div className="h-screen w-screen overflow-hidden bg-transparent">
      <Renderer instance={instance} />
    </div>
  );
}
