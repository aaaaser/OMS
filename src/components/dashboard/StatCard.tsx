import { LucideIcon } from "lucide-react";

type StatCardProps = {
  label: string;
  value: string | number;
  icon: LucideIcon;
  tone?: "default" | "accent" | "success" | "muted";
};

export function StatCard({
  label,
  value,
  icon: Icon,
  tone = "default",
}: StatCardProps) {
  const toneClasses: Record<NonNullable<StatCardProps["tone"]>, string> = {
    default: "text-zinc-300 bg-white/[0.04] border-white/[0.08]",
    accent: "text-[#A78BFA] bg-[#7C5CFF]/12 border-[#7C5CFF]/25",
    success: "text-emerald-400 bg-emerald-500/10 border-emerald-500/25",
    muted: "text-zinc-400 bg-white/[0.03] border-white/[0.08]",
  };

  return (
    <div className="group rounded-xl border border-white/[0.08] bg-[#11131B] p-5 transition-all duration-150 hover:-translate-y-0.5 hover:border-[#7C5CFF]/35 hover:bg-[#141722] hover:shadow-[0_10px_28px_rgba(124,92,255,0.08)]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-zinc-400">{label}</p>
          <p className="mt-2.5 font-display text-2xl font-semibold tracking-tight text-white tabular-nums">
            {value}
          </p>
        </div>
        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors ${toneClasses[tone]}`}
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}
