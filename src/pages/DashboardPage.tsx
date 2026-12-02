import { Activity, Layers, Plus, Server, Zap } from "lucide-react";
import { ActiveOverlayCard } from "../components/dashboard/ActiveOverlayCard";
import { QuickActions } from "../components/dashboard/QuickActions";
import { RecentEvents } from "../components/dashboard/RecentEvents";
import { StatCard } from "../components/dashboard/StatCard";
import { TikTokConnectionCard } from "../components/dashboard/TikTokConnectionCard";
import { useStreamWorkspace } from "../context/StreamWorkspaceContext";

export function DashboardPage() {
  const {
    activeOverlayCount,
    totalEventsCount,
    eventsTodayCount,
    settings,
    openCreateModal,
  } = useStreamWorkspace();

  const isServerOnline = settings.localServerStatus === "online";

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <section className="flex flex-col justify-between gap-4 rounded-xl border border-white/[0.08] bg-[#11131B] px-6 py-5 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-medium text-[#A78BFA]">Good evening 👋</p>
          <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight text-white">
            Welcome to Oh My Stream
          </h2>
          <p className="mt-1 text-sm text-zinc-400">
            Manage your overlays, events and streaming tools from one place.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 self-start rounded-lg bg-[#7C5CFF] px-4 py-2.5 text-xs font-medium text-white shadow-[0_0_24px_rgba(124,92,255,0.28)] transition-all hover:bg-[#6D4AFF] sm:self-center whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Create Overlay</span>
        </button>
      </section>

      {/* 4 Statistics Cards */}
      <section
        aria-label="Workspace Statistics"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <StatCard
          label="Active Overlays"
          value={activeOverlayCount}
          icon={Layers}
          tone="accent"
        />
        <StatCard
          label="Total Events"
          value={totalEventsCount}
          icon={Activity}
          tone="default"
        />
        <StatCard
          label="Events Today"
          value={eventsTodayCount}
          icon={Zap}
          tone="accent"
        />
        <StatCard
          label="Server Status"
          value={isServerOnline ? "Online" : "Offline"}
          icon={Server}
          tone={isServerOnline ? "success" : "muted"}
        />
      </section>

      {/* TikTok LIVE Connection */}
      <TikTokConnectionCard />

      {/* Active Overlay + Recent Events */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <ActiveOverlayCard />
        </div>
        <div className="xl:col-span-5">
          <RecentEvents />
        </div>
      </div>

      {/* Quick Actions */}
      <QuickActions />
    </div>
  );
}
