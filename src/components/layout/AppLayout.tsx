import { CheckCircle2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Outlet } from "react-router-dom";
import { useStreamWorkspace } from "../../context/StreamWorkspaceContext";
import { subscribeDashboardFeed } from "../../services/overlayRealtime";
import type { OMSGiftEvent, TikTokConnectionState } from "../../types/tiktok";
import { CreateOverlayModal } from "../overlays/CreateOverlayModal";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";

export function AppLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const {
    toast,
    dismissToast,
    syncTikTokInitial,
    setTikTokState,
    receiveTikTokGiftEvent,
  } = useStreamWorkspace();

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
            <Outlet />
          </div>
        </main>
      </div>

      <CreateOverlayModal />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-lg border border-[#7C5CFF]/35 bg-[#141722] px-4 py-2.5 text-sm text-zinc-100 shadow-[0_12px_32px_rgba(0,0,0,0.55)]"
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
