import { Check, Copy, ExternalLink, Link2, Plus, Radio } from "lucide-react";
import { useState } from "react";
import { useStreamWorkspace } from "../../context/StreamWorkspaceContext";
import { sendOverlayConfigUpdate } from "../../services/overlayRealtime";
import { OverlayInstance } from "../../types/overlay";
import { generateOverlayUrl } from "../../utils/overlayUrl";

type OverlayUrlCardProps = {
  instance: OverlayInstance;
  allInstancesOfType?: OverlayInstance[];
  onSelectInstance?: (id: string) => void;
  onCreateNewInstance?: () => void;
  onTestRealtime?: () => void;
};

export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand("copy");
    document.body.removeChild(textarea);
    return true;
  } catch {
    return false;
  }
}

export function OverlayUrlCard({
  instance,
  allInstancesOfType,
  onSelectInstance,
  onCreateNewInstance,
  onTestRealtime,
}: OverlayUrlCardProps) {
  const { showToast } = useStreamWorkspace();
  const [copied, setCopied] = useState(false);

  const url = generateOverlayUrl(instance.type, instance.id);

  const handleCopy = async () => {
    sendOverlayConfigUpdate(
      instance.id,
      instance.config,
      instance.enabled,
      instance.updatedAt,
      { immediate: true }
    );
    await copyTextToClipboard(url);
    setCopied(true);
    showToast("Overlay URL copied!");
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleOpenClick = () => {
    sendOverlayConfigUpdate(
      instance.id,
      instance.config,
      instance.enabled,
      instance.updatedAt,
      { immediate: true }
    );
  };

  return (
    <section className="rounded-xl border border-white/[0.08] bg-[#11131B] p-5 lg:p-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#7C5CFF]/35 bg-[#7C5CFF]/15 text-[#A78BFA]">
            <Link2 className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h3 className="font-display text-sm font-semibold tracking-wide text-white uppercase">
              Overlay URL
            </h3>
            <p className="text-xs text-zinc-400">
              Instance:{" "}
              <span className="font-medium text-zinc-200">{instance.name}</span>{" "}
              <span className="font-mono text-zinc-500">({instance.id})</span>
            </p>
          </div>
        </div>

        {(allInstancesOfType && allInstancesOfType.length > 0) ||
        onCreateNewInstance ? (
          <div className="flex flex-wrap items-center gap-2">
            {allInstancesOfType &&
              allInstancesOfType.length > 1 &&
              onSelectInstance && (
                <select
                  aria-label="Select overlay instance"
                  value={instance.id}
                  onChange={(e) => onSelectInstance(e.target.value)}
                  className="rounded-lg border border-white/12 bg-[#090A0F] px-3 py-1.5 text-xs font-medium text-white focus:border-[#7C5CFF] focus:outline-none"
                >
                  {allInstancesOfType.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              )}

            {onCreateNewInstance && (
              <button
                type="button"
                onClick={onCreateNewInstance}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-[#7C5CFF]/40 hover:bg-[#7C5CFF]/12 hover:text-white whitespace-nowrap cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>New Instance</span>
              </button>
            )}
          </div>
        ) : null}
      </div>

      <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1 rounded-lg border border-white/[0.08] bg-[#090A0F] px-3.5 py-2.5 font-mono text-xs text-zinc-200 select-all truncate">
          {url}
        </div>

        <div className="flex flex-wrap shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#7C5CFF] px-4 py-2.5 text-xs font-medium text-white shadow-[0_0_16px_rgba(124,92,255,0.25)] transition-colors hover:bg-[#6D4AFF] whitespace-nowrap cursor-pointer"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{copied ? "Copied" : "Copy URL"}</span>
          </button>

          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={handleOpenClick}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.04] px-3.5 py-2.5 text-xs font-medium text-zinc-200 transition-colors hover:border-white/25 hover:bg-white/[0.08] hover:text-white whitespace-nowrap"
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Open Overlay</span>
          </a>

          {onTestRealtime && (
            <button
              type="button"
              onClick={onTestRealtime}
              title="Send temporary 72px font test via WebSocket without saving permanent test data"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.03] px-3.5 py-2.5 text-xs font-medium text-zinc-200 transition-colors hover:border-emerald-500/40 hover:bg-emerald-500/12 hover:text-emerald-200 whitespace-nowrap cursor-pointer"
            >
              <Radio className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
              <span>Test Realtime</span>
            </button>
          )}
        </div>
      </div>

      <p className="mt-2.5 text-xs text-zinc-400">
        Gunakan URL ini sebagai Browser Source atau Link Source di aplikasi
        streaming Anda.
      </p>
    </section>
  );
}
