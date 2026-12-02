import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Gift,
  Heart,
  MessageSquare,
  Share2,
  Sparkles,
  Star,
  UserPlus,
} from "lucide-react";
import { EventStatus, OverlayType, StreamEvent } from "../../types/stream";

type EventTableProps = {
  events: StreamEvent[];
  onResetFilters: () => void;
};

const TYPE_META: Record<
  OverlayType,
  { label: string; icon: typeof UserPlus; textColor: string }
> = {
  follow: { label: "Follow", icon: UserPlus, textColor: "text-[#A78BFA]" },
  gift: { label: "Gift", icon: Gift, textColor: "text-amber-300" },
  comment: { label: "Comment", icon: MessageSquare, textColor: "text-sky-300" },
  like: { label: "Like", icon: Heart, textColor: "text-rose-300" },
  share: { label: "Share", icon: Share2, textColor: "text-emerald-300" },
  subscriber: { label: "Subscriber", icon: Star, textColor: "text-violet-300" },
  custom: { label: "Custom", icon: Sparkles, textColor: "text-zinc-300" },
};

const STATUS_META: Record<
  EventStatus,
  { label: string; icon: typeof CheckCircle2; colorClass: string }
> = {
  processed: {
    label: "Processed",
    icon: CheckCircle2,
    colorClass: "text-emerald-400",
  },
  pending: {
    label: "Pending",
    icon: Clock,
    colorClass: "text-amber-400",
  },
  failed: {
    label: "Failed",
    icon: AlertCircle,
    colorClass: "text-red-400",
  },
};

export function EventTable({ events, onResetFilters }: EventTableProps) {
  if (events.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-white/[0.08] bg-[#11131B] px-6 py-14 text-center">
        <p className="font-display text-base font-medium text-white">
          No matching stream events
        </p>
        <p className="mt-1.5 max-w-sm text-xs text-zinc-400">
          No mock events match your selected filter or search query.
        </p>
        <button
          type="button"
          onClick={onResetFilters}
          className="mt-4 rounded-lg border border-white/12 bg-white/[0.04] px-4 py-2 text-xs font-medium text-zinc-200 transition-colors hover:bg-white/[0.08] hover:text-white cursor-pointer"
        >
          Reset Filters
        </button>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#11131B]">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-white/[0.08] bg-white/[0.02] text-xs font-medium text-zinc-400">
              <th className="px-5 py-3.5">Time</th>
              <th className="px-5 py-3.5">Type</th>
              <th className="px-5 py-3.5">Username</th>
              <th className="px-5 py-3.5">Message</th>
              <th className="px-5 py-3.5 text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06] text-sm">
            {events.map((event) => {
              const typeInfo = TYPE_META[event.type];
              const TypeIcon = typeInfo.icon;
              const statusInfo = STATUS_META[event.status];
              const StatusIcon = statusInfo.icon;

              return (
                <tr
                  key={event.id}
                  className="transition-colors hover:bg-white/[0.03]"
                >
                  <td className="px-5 py-3.5 font-mono text-xs text-zinc-400 tabular-nums whitespace-nowrap">
                    {event.timestamp}
                  </td>
                  <td className="px-5 py-3.5 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-2 text-xs font-medium ${typeInfo.textColor}`}
                    >
                      <TypeIcon className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{typeInfo.label}</span>
                    </span>
                  </td>
                  <td className="px-5 py-3.5 font-mono text-xs font-medium text-zinc-100 whitespace-nowrap">
                    {event.username}
                  </td>
                  <td className="px-5 py-3.5 text-xs text-zinc-300">
                    {event.message ?? "—"}
                  </td>
                  <td className="px-5 py-3.5 text-right whitespace-nowrap">
                    <span
                      className={`inline-flex items-center justify-end gap-1.5 text-xs font-medium ${statusInfo.colorClass}`}
                    >
                      <StatusIcon className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{statusInfo.label}</span>
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
