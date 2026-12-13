import { AnimatePresence, motion } from "motion/react";
import {
  ArrowUpDown,
  Bell,
  BookOpen,
  ChevronDown,
  Gift,
  Heart,
  Layers,
  LayoutDashboard,
  Link2,
  MessageSquare,
  MonitorPlay,
  MoveHorizontal,
  Music2,
  Palette,
  Radio,
  Settings,
  Share2,
  Star,
  UserPlus,
  X,
  Zap,
} from "lucide-react";
import { useEffect, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";

type SidebarProps = {
  mobileOpen: boolean;
  onCloseMobile: () => void;
};

const ALERT_EVENT_LINKS = [
  { label: "Follow", path: "/overlays/alerts/follow", icon: UserPlus },
  { label: "Comment", path: "/overlays/alerts/comment", icon: MessageSquare },
  { label: "Gift", path: "/overlays/alerts/gift", icon: Gift },
  { label: "Like", path: "/overlays/alerts/like", icon: Heart },
  { label: "Share", path: "/overlays/alerts/share", icon: Share2 },
  { label: "Subscribe", path: "/overlays/alerts/subscribe", icon: Star },
];

export function Sidebar({ mobileOpen, onCloseMobile }: SidebarProps) {
  const location = useLocation();
  const isOnOverlays = location.pathname.startsWith("/overlays");
  const isOnAlerts = location.pathname.startsWith("/overlays/alerts");

  const [overlaysOpen, setOverlaysOpen] = useState(true);
  const [alertsOpen, setAlertsOpen] = useState(true);

  useEffect(() => {
    if (isOnOverlays) {
      setOverlaysOpen(true);
    }
    if (isOnAlerts) {
      setAlertsOpen(true);
    }
  }, [isOnOverlays, isOnAlerts]);

  const navLinkClass = (isActive: boolean) =>
    `group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-150 whitespace-nowrap ${
      isActive
        ? "border border-[#7C5CFF]/30 bg-[#7C5CFF]/14 text-white shadow-[0_0_20px_rgba(124,92,255,0.12)]"
        : "border border-transparent text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-100"
    }`;

  const sidebarBody = (
    <aside className="flex h-full w-60 flex-col justify-between border-r border-white/[0.08] bg-[#0C0E14] px-3.5 py-5 select-none">
      <div className="min-h-0 flex-1 overflow-y-auto pr-0.5">
        <div className="mb-6 flex items-center justify-between px-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#7C5CFF]/40 bg-[#7C5CFF]/15 text-[#9B82FF] shadow-[0_0_18px_rgba(124,92,255,0.22)]">
              <Radio className="h-4 w-4" aria-hidden="true" />
            </div>
            <span className="font-display text-sm font-bold tracking-wider text-white whitespace-nowrap">
              OH MY STREAM
            </span>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-md p-1.5 text-zinc-400 hover:bg-white/5 hover:text-white lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="space-y-1" aria-label="Primary Sidebar Navigation">
          {/* Dashboard */}
          <NavLink
            to="/"
            end
            onClick={onCloseMobile}
            className={({ isActive }) => navLinkClass(isActive)}
          >
            {({ isActive }) => (
              <>
                <LayoutDashboard
                  className={`h-4 w-4 shrink-0 transition-colors ${
                    isActive
                      ? "text-[#9B82FF]"
                      : "text-zinc-500 group-hover:text-zinc-300"
                  }`}
                  aria-hidden="true"
                />
                <span>Dashboard</span>
              </>
            )}
          </NavLink>

          {/* Overlays Accordion Group */}
          <div className="pt-0.5">
            <button
              type="button"
              onClick={() => setOverlaysOpen((prev) => !prev)}
              aria-expanded={overlaysOpen}
              className={`group flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-all duration-150 whitespace-nowrap cursor-pointer ${
                isOnOverlays
                  ? "border border-[#7C5CFF]/25 bg-[#7C5CFF]/10 text-white"
                  : "border border-transparent text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-100"
              }`}
            >
              <span className="flex items-center gap-3">
                <Layers
                  className={`h-4 w-4 shrink-0 transition-colors ${
                    isOnOverlays
                      ? "text-[#9B82FF]"
                      : "text-zinc-500 group-hover:text-zinc-300"
                  }`}
                  aria-hidden="true"
                />
                <span>Overlays</span>
              </span>
              <ChevronDown
                className={`h-3.5 w-3.5 shrink-0 text-zinc-500 transition-transform duration-150 ${
                  overlaysOpen ? "rotate-0" : "-rotate-90"
                }`}
                aria-hidden="true"
              />
            </button>

            <AnimatePresence initial={false}>
              {overlaysOpen && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  className="overflow-hidden"
                >
                  <div className="mt-1 ml-3 space-y-1 border-l border-white/[0.08] pl-2.5">
                    {/* Alerts Nested Accordion */}
                    <div>
                      <button
                        type="button"
                        onClick={() => setAlertsOpen((prev) => !prev)}
                        aria-expanded={alertsOpen}
                        className={`group flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          isOnAlerts
                            ? "text-white bg-white/[0.04]"
                            : "text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-100"
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <Bell
                            className={`h-3.5 w-3.5 shrink-0 ${
                              isOnAlerts
                                ? "text-[#9B82FF]"
                                : "text-zinc-500 group-hover:text-zinc-300"
                            }`}
                            aria-hidden="true"
                          />
                          <span>Alerts</span>
                        </span>
                        <ChevronDown
                          className={`h-3 w-3 shrink-0 text-zinc-500 transition-transform duration-150 ${
                            alertsOpen ? "rotate-0" : "-rotate-90"
                          }`}
                          aria-hidden="true"
                        />
                      </button>

                      <AnimatePresence initial={false}>
                        {alertsOpen && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{
                              duration: 0.15,
                              ease: [0.16, 1, 0.3, 1],
                            }}
                            className="overflow-hidden"
                          >
                            <div className="mt-1 ml-2.5 space-y-0.5 border-l border-white/[0.07] pl-2">
                              {ALERT_EVENT_LINKS.map((link) => {
                                const Icon = link.icon;
                                return (
                                  <NavLink
                                    key={link.path}
                                    to={link.path}
                                    onClick={onCloseMobile}
                                    className={({ isActive }) =>
                                      `group flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                                        isActive
                                          ? "bg-[#7C5CFF]/18 text-white"
                                          : "text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-100"
                                      }`
                                    }
                                  >
                                    {({ isActive }) => (
                                      <>
                                        <Icon
                                          className={`h-3.5 w-3.5 shrink-0 ${
                                            isActive
                                              ? "text-[#A78BFA]"
                                              : "text-zinc-500 group-hover:text-zinc-300"
                                          }`}
                                          aria-hidden="true"
                                        />
                                        <span>{link.label}</span>
                                      </>
                                    )}
                                  </NavLink>
                                );
                              })}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    {/* Overlay Library Link */}
                    <NavLink
                      to="/overlays/library"
                      onClick={onCloseMobile}
                      className={({ isActive }) =>
                        `group flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                          isActive
                            ? "bg-[#7C5CFF]/18 text-white"
                            : "text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-100"
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <BookOpen
                            className={`h-3.5 w-3.5 shrink-0 ${
                              isActive
                                ? "text-[#A78BFA]"
                                : "text-zinc-500 group-hover:text-zinc-300"
                            }`}
                            aria-hidden="true"
                          />
                          <span>Overlay Library</span>
                        </>
                      )}
                    </NavLink>

                    {/* Overlay Instances Link */}
                    <NavLink
                      to="/overlays/instances"
                      onClick={onCloseMobile}
                      className={({ isActive }) =>
                        `group flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                          isActive
                            ? "bg-[#7C5CFF]/18 text-white"
                            : "text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-100"
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <Link2
                            className={`h-3.5 w-3.5 shrink-0 ${
                              isActive
                                ? "text-[#A78BFA]"
                                : "text-zinc-500 group-hover:text-zinc-300"
                            }`}
                            aria-hidden="true"
                          />
                          <span>Overlay Instances</span>
                        </>
                      )}
                    </NavLink>

                    {/* Vertical Text Carousel Link */}
                    <NavLink
                      to="/overlays/vertical-text-carousel"
                      onClick={onCloseMobile}
                      className={({ isActive }) =>
                        `group flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                          isActive
                            ? "bg-[#7C5CFF]/18 text-white"
                            : "text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-100"
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <ArrowUpDown
                            className={`h-3.5 w-3.5 shrink-0 ${
                              isActive
                                ? "text-[#A78BFA]"
                                : "text-zinc-500 group-hover:text-zinc-300"
                            }`}
                            aria-hidden="true"
                          />
                          <span>Vertical Carousel</span>
                        </>
                      )}
                    </NavLink>

                    {/* Running Text Link */}
                    <NavLink
                      to="/overlays/running-text"
                      onClick={onCloseMobile}
                      className={({ isActive }) =>
                        `group flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                          isActive
                            ? "bg-[#7C5CFF]/18 text-white"
                            : "text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-100"
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <MoveHorizontal
                            className={`h-3.5 w-3.5 shrink-0 ${
                              isActive
                                ? "text-[#A78BFA]"
                                : "text-zinc-500 group-hover:text-zinc-300"
                            }`}
                            aria-hidden="true"
                          />
                          <span>Running Text</span>
                        </>
                      )}
                    </NavLink>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Styles */}
          <NavLink
            to="/styles"
            onClick={onCloseMobile}
            className={({ isActive }) => navLinkClass(isActive)}
          >
            {({ isActive }) => (
              <>
                <Palette
                  className={`h-4 w-4 shrink-0 transition-colors ${
                    isActive
                      ? "text-[#9B82FF]"
                      : "text-zinc-500 group-hover:text-zinc-300"
                  }`}
                  aria-hidden="true"
                />
                <span>Styles</span>
              </>
            )}
          </NavLink>

          {/* Events */}
          <NavLink
            to="/events"
            onClick={onCloseMobile}
            className={({ isActive }) => navLinkClass(isActive)}
          >
            {({ isActive }) => (
              <>
                <Zap
                  className={`h-4 w-4 shrink-0 transition-colors ${
                    isActive
                      ? "text-[#9B82FF]"
                      : "text-zinc-500 group-hover:text-zinc-300"
                  }`}
                  aria-hidden="true"
                />
                <span>Events</span>
              </>
            )}
          </NavLink>

          {/* Song Request */}
          <NavLink
            to="/song-request"
            onClick={onCloseMobile}
            className={({ isActive }) => navLinkClass(isActive)}
          >
            {({ isActive }) => (
              <>
                <Music2
                  className={`h-4 w-4 shrink-0 transition-colors ${
                    isActive
                      ? "text-[#9B82FF]"
                      : "text-zinc-500 group-hover:text-zinc-300"
                  }`}
                  aria-hidden="true"
                />
                <span>Song Request</span>
              </>
            )}
          </NavLink>

          {/* Preview */}
          <NavLink
            to="/preview"
            onClick={onCloseMobile}
            className={({ isActive }) => navLinkClass(isActive)}
          >
            {({ isActive }) => (
              <>
                <MonitorPlay
                  className={`h-4 w-4 shrink-0 transition-colors ${
                    isActive
                      ? "text-[#9B82FF]"
                      : "text-zinc-500 group-hover:text-zinc-300"
                  }`}
                  aria-hidden="true"
                />
                <span>Preview</span>
              </>
            )}
          </NavLink>

          {/* Settings */}
          <NavLink
            to="/settings"
            onClick={onCloseMobile}
            className={({ isActive }) => navLinkClass(isActive)}
          >
            {({ isActive }) => (
              <>
                <Settings
                  className={`h-4 w-4 shrink-0 transition-colors ${
                    isActive
                      ? "text-[#9B82FF]"
                      : "text-zinc-500 group-hover:text-zinc-300"
                  }`}
                  aria-hidden="true"
                />
                <span>Settings</span>
              </>
            )}
          </NavLink>
        </nav>
      </div>

      <div className="mt-4 border-t border-white/[0.07] pt-4 px-2">
        <p className="text-xs font-medium text-zinc-300">Oh My Stream</p>
        <p className="mt-0.5 font-mono text-[11px] text-zinc-500 tabular-nums">
          v0.1.0
        </p>
      </div>
    </aside>
  );

  return (
    <>
      <div className="hidden lg:block lg:shrink-0">{sidebarBody}</div>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{sidebarBody}</div>
        </div>
      )}
    </>
  );
}
