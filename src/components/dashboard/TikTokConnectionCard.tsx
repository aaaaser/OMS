import { Gift, Radio, RefreshCw, Unplug } from "lucide-react";
import { FormEvent, useEffect, useState } from "react";
import { useStreamWorkspace } from "../../context/StreamWorkspaceContext";
import type { TikTokConnectionStatus } from "../../types/tiktok";

const STATUS_BADGE_MAP: Record<
  TikTokConnectionStatus,
  { dotClass: string; badgeClass: string }
> = {
  Disconnected: {
    dotClass: "bg-zinc-500",
    badgeClass: "border-white/10 bg-white/[0.04] text-zinc-400",
  },
  Connecting: {
    dotClass: "bg-amber-400 animate-pulse",
    badgeClass: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  },
  Connected: {
    dotClass: "bg-sky-400",
    badgeClass: "border-sky-500/30 bg-sky-500/10 text-sky-300",
  },
  LIVE: {
    dotClass: "bg-emerald-400 animate-pulse",
    badgeClass: "border-emerald-500/30 bg-emerald-500/12 text-emerald-300",
  },
  Offline: {
    dotClass: "bg-zinc-400",
    badgeClass: "border-zinc-500/30 bg-zinc-500/10 text-zinc-300",
  },
  Error: {
    dotClass: "bg-rose-400",
    badgeClass: "border-rose-500/30 bg-rose-500/10 text-rose-300",
  },
};

function formatTimeLabel(isoOrNull: string | null): string | null {
  if (!isoOrNull) return null;
  if (/^\d{2}:\d{2}:\d{2}$/.test(isoOrNull)) return isoOrNull;
  const parsed = new Date(isoOrNull);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleTimeString("en-GB", {
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export function TikTokConnectionCard() {
  const {
    tikTokState,
    tikTokActionLoading,
    connectTikTok,
    disconnectTikTok,
    triggerTestGift,
  } = useStreamWorkspace();

  const [usernameInput, setUsernameInput] = useState(
    () => tikTokState.username ?? ""
  );
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (tikTokState.username && !usernameInput.trim()) {
      setUsernameInput(tikTokState.username);
    }
  }, [tikTokState.username, usernameInput]);

  const isBusy = tikTokActionLoading;
  const isActiveOrConnecting =
    tikTokState.status === "Connecting" ||
    tikTokState.status === "Connected" ||
    tikTokState.status === "LIVE";

  const statusMeta = STATUS_BADGE_MAP[tikTokState.status];
  const connectedTime = formatTimeLabel(tikTokState.connectedAt);
  const displayedError = localError ?? tikTokState.error;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = usernameInput.trim().replace(/^@+/, "");
    if (!trimmed) {
      setLocalError("Please enter a TikTok username (e.g. @creator).");
      return;
    }
    setLocalError(null);
    await connectTikTok(trimmed);
  };

  const handleDisconnect = async () => {
    setLocalError(null);
    await disconnectTikTok();
  };

  const handleTestGift = async () => {
    setLocalError(null);
    await triggerTestGift();
  };

  return (
    <section
      aria-label="TikTok LIVE Connection"
      className="rounded-xl border border-white/[0.08] bg-[#11131B] p-5 lg:p-6"
    >
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#7C5CFF]/25 bg-[#7C5CFF]/15 text-[#A78BFA]">
            <Radio className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              TikTok LIVE Connection
            </h2>
            <p className="text-xs text-zinc-400">
              Receive realtime TikTok Gift events into the Dashboard event feed
              (no login required).
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 self-start sm:self-center">
          {connectedTime && isActiveOrConnecting && (
            <span className="font-mono text-xs text-zinc-400 tabular-nums">
              Connected: {connectedTime}
            </span>
          )}
          <span
            className={`inline-flex items-center gap-2 rounded-md border px-2.5 py-1 text-xs font-medium ${statusMeta.badgeClass}`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${statusMeta.dotClass}`}
              aria-hidden="true"
            />
            <span>
              {tikTokState.status}
              {tikTokState.username && isActiveOrConnecting
                ? ` · @${tikTokState.username}`
                : ""}
            </span>
          </span>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-center"
      >
        <div className="flex-1">
          <label htmlFor="tiktok-username-input" className="sr-only">
            TikTok Username
          </label>
          <input
            id="tiktok-username-input"
            type="text"
            value={usernameInput}
            onChange={(e) => {
              setUsernameInput(e.target.value);
              if (localError) setLocalError(null);
            }}
            disabled={isBusy || isActiveOrConnecting || !tikTokState.enabled}
            placeholder="@username"
            autoComplete="off"
            spellCheck={false}
            className="w-full rounded-lg border border-white/[0.08] bg-[#0B0D14] px-3.5 py-2 text-sm text-white placeholder-zinc-500 transition-colors focus:border-[#7C5CFF] focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="submit"
            disabled={isBusy || isActiveOrConnecting || !tikTokState.enabled}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#7C5CFF] px-4 py-2 text-xs font-medium text-white shadow-[0_0_20px_rgba(124,92,255,0.22)] transition-colors hover:bg-[#6D4AFF] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap cursor-pointer"
          >
            {tikTokState.status === "Connecting" ? (
              <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Radio className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>
              {tikTokState.status === "Connecting" ? "Connecting..." : "Connect"}
            </span>
          </button>

          <button
            type="button"
            onClick={handleDisconnect}
            disabled={isBusy || !isActiveOrConnecting}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-3.5 py-2 text-xs font-medium text-zinc-200 transition-colors hover:border-white/20 hover:bg-white/[0.07] hover:text-white disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap cursor-pointer"
          >
            <Unplug className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Disconnect</span>
          </button>

          <button
            type="button"
            onClick={handleTestGift}
            disabled={isBusy}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-amber-500/25 bg-amber-500/10 px-3.5 py-2 text-xs font-medium text-amber-200 transition-colors hover:border-amber-500/40 hover:bg-amber-500/15 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap cursor-pointer"
          >
            <Gift className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Test Gift</span>
          </button>
        </div>
      </form>

      {!tikTokState.enabled && (
        <p className="mt-3 text-xs text-zinc-400">
          TikTok Connector is currently disabled via{" "}
          <span className="font-mono text-zinc-300">
            TIKTOK_CONNECTOR_ENABLED=false
          </span>
          . Test Gift remains available.
        </p>
      )}

      {displayedError && (
        <div
          role="alert"
          className="mt-3 rounded-lg border border-rose-500/25 bg-rose-500/10 px-3.5 py-2 text-xs text-rose-200"
        >
          {displayedError}
        </div>
      )}
    </section>
  );
}
