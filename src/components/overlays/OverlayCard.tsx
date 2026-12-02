import {
  Clock,
  Copy,
  Gift,
  Heart,
  Layers,
  MessageSquare,
  MonitorPlay,
  Pencil,
  Share2,
  Star,
  UserPlus,
} from "lucide-react";
import { Overlay, OverlayType } from "../../types/stream";

type OverlayCardProps = {
  overlay: Overlay;
  onEdit: (overlay: Overlay) => void;
  onPreview: (overlay: Overlay) => void;
  onDuplicate: (overlay: Overlay) => void;
  onToggleActive: (id: string) => void;
};

const TYPE_LABELS: Record<OverlayType, string> = {
  follow: "Follow Alert",
  comment: "Comment Alert",
  gift: "Gift Alert",
  like: "Like Alert",
  share: "Share Alert",
  subscriber: "Subscriber Alert",
  custom: "Custom Scene",
};

function OverlayMiniPreview({ overlay }: { overlay: Overlay }) {
  const lower = overlay.name.toLowerCase();

  if (lower.includes("starting")) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-[radial-gradient(circle_at_50%_40%,rgba(124,92,255,0.22),transparent_70%)] px-4 text-center">
        <span className="font-mono text-[10px] tracking-[0.24em] text-[#A78BFA]">
          STANDBY
        </span>
        <p className="mt-1 font-display text-sm font-semibold text-white">
          Starting Soon
        </p>
        <p className="mt-1 font-mono text-xs text-zinc-400 tabular-nums">
          04:59
        </p>
      </div>
    );
  }

  if (lower.includes("brb")) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-[radial-gradient(circle_at_50%_50%,rgba(148,163,184,0.12),transparent_70%)] px-4 text-center">
        <Clock className="h-4 w-4 text-zinc-400" aria-hidden="true" />
        <p className="mt-1.5 font-display text-sm font-semibold text-zinc-100">
          Be Right Back
        </p>
        <p className="mt-0.5 text-[11px] text-zinc-500">Short Intermission</p>
      </div>
    );
  }

  const iconMap: Record<OverlayType, typeof UserPlus> = {
    follow: UserPlus,
    gift: Gift,
    comment: MessageSquare,
    like: Heart,
    share: Share2,
    subscriber: Star,
    custom: Layers,
  };
  const Icon = iconMap[overlay.type];

  const sampleText: Record<OverlayType, { title: string; sub: string }> = {
    follow: { title: "New Follower", sub: "@khwari" },
    gift: { title: "Gift Received", sub: "@streamer123 · Rose × 5" },
    comment: { title: "Live Comment", sub: "@viewer01: Mantap!" },
    like: { title: "Stream Likes", sub: "@viewer02 · +25 likes" },
    share: { title: "Stream Shared", sub: "@rizky_live" },
    subscriber: { title: "New Subscriber", sub: "@nadiaplay · Tier 1" },
    custom: { title: "Main Broadcast HUD", sub: "1920×1080 Scene" },
  };

  const sample = sampleText[overlay.type];

  return (
    <div className="relative flex h-full w-full items-center justify-center bg-[radial-gradient(circle_at_25%_25%,rgba(124,92,255,0.16),transparent_55%),linear-gradient(160deg,#0A0C12,#121521)] p-3">
      <div className="flex items-center gap-2.5 rounded-lg border border-[#7C5CFF]/35 bg-[#11131B]/95 px-3 py-2 shadow-lg">
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#7C5CFF]/20 text-[#A78BFA]">
          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
        </div>
        <div className="min-w-0 leading-tight">
          <p className="truncate text-[11px] font-semibold text-white">
            {sample.title}
          </p>
          <p className="truncate font-mono text-[10px] text-zinc-400">
            {sample.sub}
          </p>
        </div>
      </div>
    </div>
  );
}

export function OverlayCard({
  overlay,
  onEdit,
  onPreview,
  onDuplicate,
  onToggleActive,
}: OverlayCardProps) {
  return (
    <article className="group flex flex-col justify-between overflow-hidden rounded-xl border border-white/[0.08] bg-[#11131B] transition-all duration-150 hover:border-[#7C5CFF]/35 hover:bg-[#141722]">
      {/* 16:9 Visual Preview */}
      <div className="aspect-video w-full overflow-hidden border-b border-white/[0.07] bg-[#090A0F]">
        <OverlayMiniPreview overlay={overlay} />
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="truncate font-display text-sm font-semibold text-white">
                {overlay.name}
              </h3>
              <p className="mt-0.5 text-xs text-zinc-400">
                {TYPE_LABELS[overlay.type]} · {overlay.template}
              </p>
            </div>

            <button
              type="button"
              onClick={() => onToggleActive(overlay.id)}
              title="Toggle active status"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium transition-colors hover:bg-white/[0.06] cursor-pointer"
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  overlay.active ? "bg-emerald-400" : "bg-zinc-500"
                }`}
                aria-hidden="true"
              />
              <span
                className={
                  overlay.active ? "text-emerald-400" : "text-zinc-400"
                }
              >
                {overlay.active ? "Active" : "Inactive"}
              </span>
            </button>
          </div>

          <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-zinc-400">
            {overlay.description}
          </p>
        </div>

        <div className="mt-4 flex items-center gap-2 border-t border-white/[0.07] pt-3.5">
          <button
            type="button"
            onClick={() => onEdit(overlay)}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-white/20 hover:bg-white/[0.07] hover:text-white whitespace-nowrap cursor-pointer"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Edit</span>
          </button>
          <button
            type="button"
            onClick={() => onPreview(overlay)}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#7C5CFF]/35 bg-[#7C5CFF]/15 px-2.5 py-1.5 text-xs font-medium text-[#C4B5FD] transition-colors hover:bg-[#7C5CFF]/25 hover:text-white whitespace-nowrap cursor-pointer"
          >
            <MonitorPlay className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Preview</span>
          </button>
          <button
            type="button"
            onClick={() => onDuplicate(overlay)}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:border-white/20 hover:bg-white/[0.07] hover:text-white whitespace-nowrap cursor-pointer"
            title="Duplicate overlay"
            aria-label={`Duplicate ${overlay.name}`}
          >
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Duplicate</span>
          </button>
        </div>
      </div>
    </article>
  );
}
