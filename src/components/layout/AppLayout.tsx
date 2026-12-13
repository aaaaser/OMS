import { CheckCircle2, RotateCcw, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { MusicPlayerProvider } from "../../context/MusicPlayerContext";
import { useStreamWorkspace } from "../../context/StreamWorkspaceContext";
import { subscribeDashboardFeed } from "../../services/overlayRealtime";
import {
  useWorkspaceMeta,
  workspacePersistence,
} from "../../services/workspacePersistence";
import type { OMSGiftEvent, TikTokConnectionState } from "../../types/tiktok";
import type { WorkspaceDraftEntry } from "../../types/workspace";
import { CreateOverlayModal } from "../overlays/CreateOverlayModal";
import { GlobalMiniPlayer } from "./GlobalMiniPlayer";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";

function resolveEditorRoute(editorKey: string): string {
  if (editorKey === "running-text") return "/overlays/running-text";
  if (editorKey === "vertical-text-carousel") {
    return "/overlays/vertical-text-carousel";
  }
  if (editorKey.startsWith("alert:")) {
    const eventType = editorKey.slice("alert:".length);
    return `/overlays/alerts/${eventType}`;
  }
  return "/";
}

function formatEditorLabel(editorKey: string): string {
  if (editorKey === "running-text") return "Running Text";
  if (editorKey === "vertical-text-carousel") return "Vertical Text Carousel";
  if (editorKey.startsWith("alert:")) {
    const ev = editorKey.slice("alert:".length);
    return `${ev.charAt(0).toUpperCase()}${ev.slice(1)} Alert`;
  }
  return editorKey;
}

function AppLayoutShell() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const workspaceMeta = useWorkspaceMeta();
  const {
    toast,
    dismissToast,
    syncTikTokInitial,
    setTikTokState,
    receiveTikTokGiftEvent,
  } = useStreamWorkspace();

  useEffect(() => {
    if (!workspaceMeta.hydrated) return;
    const route = `${location.pathname}${location.search}`;
    if (workspaceMeta.appSettings?.lastVisitedRoute !== route) {
      workspacePersistence.saveAppSettingsPatch({ lastVisitedRoute: route });
    }
  }, [
    location.pathname,
    location.search,
    workspaceMeta.appSettings?.lastVisitedRoute,
    workspaceMeta.hydrated,
  ]);

  useEffect(() => {
    let active = true;

    fetch("/api/tiktok/status")
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            state?: TikTokConnectionState;
            recentEvents?: OMSGiftEvent[];
          } | null
        ) => {
          if (!active || !data?.state) return;
          syncTikTokInitial(data.state, data.recentEvents ?? []);
        }
      )
      .catch(() => {
        // Ignore if running in static preview without backend API
      });

    const unsubscribe = subscribeDashboardFeed({
      onGiftEvent: receiveTikTokGiftEvent,
      onTikTokStatus: setTikTokState,
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [receiveTikTokGiftEvent, setTikTokState, syncTikTokInitial]);

  const handleRecoverDraft = (draft: WorkspaceDraftEntry) => {
    const targetRoute = resolveEditorRoute(draft.editorKey);
    const needsNav = location.pathname !== targetRoute;
    if (needsNav) {
      navigate(targetRoute);
    }
    window.setTimeout(() => {
      window.dispatchEvent(
        new CustomEvent("oms-restore-draft", { detail: draft })
      );
      void workspacePersistence.discardDraft(draft.editorKey);
    }, needsNav ? 120 : 0);
  };

  const activeDraft = workspaceMeta.recoverableDrafts[0] ?? null;

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#090A0F] text-[#F3F4F6]">
      <Sidebar
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <Topbar onOpenMobileMenu={() => setMobileMenuOpen(true)} />

        <main className="flex-1 overflow-y-auto px-5 py-6 lg:px-8 lg:py-7">
          <div className="mx-auto w-full max-w-[1280px]">
            {activeDraft && (
              <div className="mb-5 flex flex-col justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-100 sm:flex-row sm:items-center">
                <div className="flex items-center gap-2.5">
                  <RotateCcw
                    className="h-4 w-4 shrink-0 text-amber-300"
                    aria-hidden="true"
                  />
                  <span>
                    Unsaved draft found for{" "}
                    <strong className="font-semibold text-white">
                      {formatEditorLabel(activeDraft.editorKey)}
                    </strong>{" "}
                    ({new Date(activeDraft.savedAt).toLocaleString()}).
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleRecoverDraft(activeDraft)}
                    className="rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-semibold text-zinc-950 transition-colors hover:bg-amber-300 cursor-pointer"
                  >
                    Recover Draft
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void workspacePersistence.discardDraft(
                        activeDraft.editorKey
                      )
                    }
                    className="rounded-lg border border-white/15 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:bg-white/[0.08] cursor-pointer"
                  >
                    Discard
                  </button>
                </div>
              </div>
            )}

            <Outlet />
          </div>
        </main>

        <GlobalMiniPlayer />
      </div>

      <CreateOverlayModal />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 right-5 z-50 flex items-center gap-2.5 rounded-lg border border-[#7C5CFF]/35 bg-[#141722] px-4 py-2.5 text-sm text-zinc-100 shadow-[0_12px_32px_rgba(0,0,0,0.55)]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          <span>{toast.text}</span>
          <button
            type="button"
            onClick={dismissToast}
            className="ml-1 rounded p-0.5 text-zinc-400 hover:text-white"
            aria-label="Dismiss notification"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}

export function AppLayout() {
  return (
    <MusicPlayerProvider>
      <AppLayoutShell />
    </MusicPlayerProvider>
  );
}
