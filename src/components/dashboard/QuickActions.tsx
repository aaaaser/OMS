import { Palette, Play, Plus, Settings } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useStreamWorkspace } from "../../context/StreamWorkspaceContext";

export function QuickActions() {
  const navigate = useNavigate();
  const { openCreateModal } = useStreamWorkspace();

  const actions = [
    {
      label: "Create Overlay",
      description: "Add a new alert or broadcast layer",
      icon: Plus,
      primary: true,
      onClick: openCreateModal,
    },
    {
      label: "Customize Overlay",
      description: "Browse and adjust scene templates",
      icon: Palette,
      primary: false,
      onClick: () => navigate("/overlays"),
    },
    {
      label: "Open Preview",
      description: "Test live notifications on stage",
      icon: Play,
      primary: false,
      onClick: () => navigate("/preview"),
    },
    {
      label: "Settings",
      description: "Local server port and integrations",
      icon: Settings,
      primary: false,
      onClick: () => navigate("/settings"),
    },
  ];

  return (
    <section className="rounded-xl border border-white/[0.08] bg-[#11131B] p-5 lg:p-6">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="font-display text-base font-semibold text-white">
          Quick Actions
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {actions.map((action) => {
          const Icon = action.icon;
          return (
            <button
              key={action.label}
              type="button"
              onClick={action.onClick}
              className={`group flex items-center gap-3.5 rounded-lg border p-3.5 text-left transition-all duration-150 hover:-translate-y-0.5 cursor-pointer ${
                action.primary
                  ? "border-[#7C5CFF]/40 bg-[#7C5CFF]/14 text-white hover:border-[#7C5CFF]/65 hover:bg-[#7C5CFF]/22"
                  : "border-white/[0.08] bg-white/[0.02] text-zinc-100 hover:border-white/20 hover:bg-white/[0.06]"
              }`}
            >
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-transform duration-150 group-hover:scale-105 ${
                  action.primary
                    ? "border-[#7C5CFF]/40 bg-[#7C5CFF] text-white"
                    : "border-white/10 bg-[#171A26] text-zinc-300 group-hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-white">
                  {action.label}
                </p>
                <p className="truncate text-xs text-zinc-400">
                  {action.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
