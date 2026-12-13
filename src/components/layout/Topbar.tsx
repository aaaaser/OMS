import { AlertTriangle, CheckCircle2, Loader2, Menu, User } from "lucide-react";
import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useStreamWorkspace } from "../../context/StreamWorkspaceContext";
import { STREAM_ASSETS } from "../../data/mockData";
import { useRealtimeStatus } from "../../services/overlayRealtime";
import {
  useWorkspaceSaveStatus,
  workspacePersistence,
} from "../../services/workspacePersistence";

type TopbarProps = {
  onOpenMobileMenu: () => void;
};

const ROUTE_META: Record<string, { title: string; subtitle: string }> = {
  "/": {
    title: "Dashboard",
    subtitle: "Overview of your streaming workspace",
  },
  "/overlays/alerts/follow": {
    title: "Follow Overlay",
    subtitle: "Create and customize your follower alert",
  },
  "/overlays/alerts/comment": {
    title: "Comment Overlay",
    subtitle: "Design how featured viewer comments appear on stream",
  },
  "/overlays/alerts/gift": {
    title: "Gift Overlay",
    subtitle: "Configure celebratory alerts for gifts and combos",
  },
  "/overlays/alerts/like": {
    title: "Like Overlay",
    subtitle: "Display milestone like bursts and tap streaks",
  },
  "/overlays/alerts/share": {
    title: "Share Overlay",
    subtitle: "Highlight viewers who share your live broadcast",
  },
  "/overlays/alerts/subscribe": {
    title: "Subscribe Overlay",
    subtitle: "Celebrate new channel subscribers and renewals",
  },
  "/overlays/library": {
    title: "Overlay Library",
    subtitle: "Explore and select styles across every alert event",
  },
  "/overlays/instances": {
    title: "Overlay Instances",
    subtitle: "Manage individual overlay URLs for OBS and TikTok LIVE Studio",
  },
  "/overlays/vertical-text-carousel": {
    title: "Vertical Text Carousel",
    subtitle: "Customize animated vertical text rotation and depth effects",
  },
  "/overlays/running-text": {
    title: "Running Text",
    subtitle: "Configure seamless horizontal scrolling ticker overlays",
  },
  "/overlays": {
    title: "Overlays",
    subtitle: "Manage broadcast scenes and alert layers",
  },
  "/overlay": {
    title: "Individual Overlays",
    subtitle: "Browser Source URLs and live overlay instances",
  },
  "/styles": {
    title: "Overlay Styles",
    subtitle: "Browse built-in presets or import and export .omsstyle packages",
  },
  "/events": {
    title: "Events",
    subtitle: "Monitor and filter incoming stream interactions",
  },
  "/song-request": {
    title: "Song Request",
    subtitle: "Manage YouTube playlist, TikTok LIVE requests, and playback",
  },
  "/preview": {
    title: "Preview",
    subtitle: "Test overlay layouts and trigger sample alerts",
  },
  "/settings": {
    title: "Settings",
    subtitle: "Configure workspace preferences and local server",
  },
};

function formatSavedTime(iso: string | null): string {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  } catch {
    return "";
  }
}

export function Topbar({ onOpenMobileMenu }: TopbarProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { settings } = useStreamWorkspace();
  const [avatarError, setAvatarError] = useState(false);
  const realtimeStatus = useRealtimeStatus();
  const saveState = useWorkspaceSaveStatus();

  const meta = ROUTE_META[location.pathname] ?? ROUTE_META["/"];
  const isOnline = settings.localServerStatus === "online";
  const isRealtimeConnected = realtimeStatus === "connected";
  const savedTimeLabel = formatSavedTime(saveState.lastSavedAt);

  return (
    <header className="flex h-16 shrink-0 items-center justify-between gap-4 border-b border-white/[0.08] bg-[#0C0E14]/90 px-5 backdrop-blur-sm lg:px-7">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-zinc-300 transition-colors hover:bg-white/[0.08] hover:text-white lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-4 w-4" />
        </button>
        <div className="min-w-0">
          <h1 className="truncate font-display text-base font-semibold text-white">
            {meta.title}
          </h1>
          <p className="hidden truncate text-xs text-zinc-400 sm:block">
            {meta.subtitle}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-3">
        {saveState.status === "error" ? (
          <button
            type="button"
            onClick={() => void workspacePersistence.retryFailedSaves()}
            title={saveState.error || "Save failed — click to retry"}
            className="hidden md:inline-flex items-center gap-1.5 rounded-lg border border-red-500/35 bg-red-500/10 px-2.5 py-1.5 text-xs font-medium text-red-300 transition-colors hover:bg-red-500/20 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Save failed · Retry</span>
          </button>
        ) : saveState.status === "saving" ? (
          <div
            title="Saving workspace changes automatically"
            className="hidden md:inline-flex items-center gap-1.5 rounded-lg border border-[#7C5CFF]/30 bg-[#7C5CFF]/10 px-2.5 py-1.5 text-xs font-medium text-[#C4B5FD] whitespace-nowrap shrink-0"
          >
            <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" aria-hidden="true" />
            <span>Saving...</span>
          </div>
        ) : saveState.status === "saved" ? (
          <div
            title={
              savedTimeLabel
                ? `All changes saved externally at ${savedTimeLabel}`
                : "All changes saved"
            }
            className="hidden md:inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-1.5 text-xs font-medium text-zinc-300 whitespace-nowrap shrink-0"
          >
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
            <span>All changes saved</span>
          </div>
        ) : null}

        <div
          title="Realtime WebSocket configuration sync status"
          className="hidden sm:inline-flex items-center gap-2 rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-zinc-300 whitespace-nowrap shrink-0"
        >
          <span
            className={`h-2 w-2 rounded-full ${
              isRealtimeConnected
                ? "bg-emerald-400"
                : realtimeStatus === "connecting"
                  ? "bg-amber-400"
                  : "bg-zinc-500"
            }`}
            aria-hidden="true"
          />
          <span>
            Realtime:{" "}
            <span
              className={
                isRealtimeConnected
                  ? "text-emerald-300"
                  : realtimeStatus === "connecting"
                    ? "text-amber-300"
                    : "text-zinc-400"
              }
            >
              {isRealtimeConnected
                ? "Connected"
                : realtimeStatus === "connecting"
                  ? "Connecting"
                  : "Disconnected"}
            </span>
          </span>
        </div>

        <button
          type="button"
          onClick={() => navigate("/settings")}
          title="Configure Local Server in Settings"
          className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            isOnline
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/15"
              : "border-white/10 bg-white/[0.03] text-zinc-300 hover:border-white/20 hover:bg-white/[0.06]"
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${
              isOnline ? "bg-emerald-400" : "bg-red-400/80"
            }`}
            aria-hidden="true"
          />
          <span>
            {isOnline ? "Local Server Online" : "Local Server Offline"}
          </span>
        </button>

        <button
          type="button"
          onClick={() => navigate("/settings")}
          className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-white/10 bg-[#141722] text-zinc-300 transition-colors hover:border-[#7C5CFF]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7C5CFF]"
          aria-label="Streamer profile settings"
          title="Workspace profile"
        >
          {!avatarError ? (
            <img
              src={STREAM_ASSETS.avatarUrl}
              alt="Streamer profile"
              referrerPolicy="no-referrer"
              onError={() => setAvatarError(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <User className="h-4 w-4 text-zinc-400" aria-hidden="true" />
          )}
        </button>
      </div>
    </header>
  );
}
