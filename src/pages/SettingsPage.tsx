import {
  AlertCircle,
  CheckCircle2,
  Globe,
  Monitor,
  Palette,
  Radio,
  RefreshCw,
  Server,
  Sliders,
} from "lucide-react";
import React, { useEffect, useState } from "react";
import { useStreamWorkspace } from "../context/StreamWorkspaceContext";
import {
  checkLocalHostnameAccess,
  DEFAULT_LOCAL_OVERLAY_URL,
  getOverlayBaseUrl,
  LOCAL_OVERLAY_HOSTNAME,
  LOCAL_OVERLAY_HOST_IP,
} from "../utils/overlayUrl";

type ServerConfigResponse = {
  config: {
    host: string;
    port: number;
    autoOpenBrowser: boolean;
    allowLan: boolean;
    virtualHost?: {
      enabled: boolean;
      hostname: string;
      port: number;
    };
  };
  activePort: number;
  virtualHostUrl?: string | null;
  mode: "development" | "production";
  logPath: string;
};

export function SettingsPage() {
  const { settings, updateSettings, showToast } = useStreamWorkspace();
  const [appName, setAppName] = useState(settings.appName);
  const [port, setPort] = useState(String(settings.localServerPort));
  const [autoOpenBrowser, setAutoOpenBrowser] = useState(true);
  const [activePort, setActivePort] = useState<number | null>(null);
  const [virtualHostUrl, setVirtualHostUrl] = useState<string | null>(null);
  const [serverMode, setServerMode] = useState<string>("local");
  const [restartNotice, setRestartNotice] = useState<string | null>(null);
  const [savingServerConfig, setSavingServerConfig] = useState(false);
  const [hostCheckStatus, setHostCheckStatus] = useState<
    "idle" | "checking" | "ready" | "error"
  >("idle");

  const isOnline = settings.localServerStatus === "online";
  const localOverlayUrl =
    virtualHostUrl?.replace(/\/+$/, "") ||
    getOverlayBaseUrl() ||
    DEFAULT_LOCAL_OVERLAY_URL;

  useEffect(() => {
    let active = true;
    fetch("/api/config")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: ServerConfigResponse | null) => {
        if (!active || !data) return;
        setPort(String(data.config.port));
        setAutoOpenBrowser(data.config.autoOpenBrowser);
        setActivePort(data.activePort);
        setVirtualHostUrl(data.virtualHostUrl ?? null);
        setServerMode(data.mode);
        updateSettings({
          localServerPort: data.activePort,
          localServerStatus: "online",
        });
      })
      .catch(() => {
        // Ignore if API unreachable
      });

    return () => {
      active = false;
    };
  }, []);

  const handleCheckLocalHost = async () => {
    setHostCheckStatus("checking");
    const reachable = await checkLocalHostnameAccess(localOverlayUrl);
    setHostCheckStatus(reachable ? "ready" : "error");
  };

  const handleSaveGeneral = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedPort = Number(port);
    const validPort =
      Number.isInteger(parsedPort) && parsedPort >= 1024 && parsedPort <= 65535
        ? parsedPort
        : 3000;

    setSavingServerConfig(true);
    setRestartNotice(null);

    try {
      const res = await fetch("/api/config", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          port: validPort,
          autoOpenBrowser,
        }),
      });
      const data = (await res.json()) as {
        config?: ServerConfigResponse["config"];
        activePort?: number;
        restartRequired?: boolean;
        error?: string;
      };
      if (res.ok && data.config) {
        updateSettings({
          appName: appName.trim() || "Oh My Stream",
          localServerPort: data.config.port,
        });
        if (data.restartRequired) {
          setRestartNotice(
            `Saved port ${data.config.port}. Restart Start OMS.bat to bind http://oms.local:${data.config.port}/ (currently active on port ${data.activePort}).`
          );
        } else {
          showToast("Saved local server configuration to config/oms.config.json");
        }
      } else {
        showToast(data.error ?? "Unable to save server configuration.");
      }
    } catch {
      updateSettings({
        appName: appName.trim() || "Oh My Stream",
        localServerPort: validPort,
      });
    } finally {
      setSavingServerConfig(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <form onSubmit={handleSaveGeneral} className="space-y-6">
        {/* General */}
        <section className="rounded-xl border border-white/[0.08] bg-[#11131B] p-6">
          <div className="flex items-center gap-2.5 border-b border-white/[0.07] pb-4">
            <Sliders className="h-4 w-4 text-[#A78BFA]" aria-hidden="true" />
            <h2 className="font-display text-base font-semibold text-white">
              General
            </h2>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:items-center">
            <div>
              <label
                htmlFor="settings-app-name"
                className="block text-sm font-medium text-zinc-200"
              >
                Application Name
              </label>
              <p className="mt-0.5 text-xs text-zinc-400">
                Displayed in workspace headers and window titles.
              </p>
            </div>
            <input
              id="settings-app-name"
              type="text"
              value={appName}
              onChange={(e) => setAppName(e.target.value)}
              className="w-full rounded-lg border border-white/12 bg-[#090A0F] px-3.5 py-2 text-sm text-white focus:border-[#7C5CFF] focus:outline-none"
            />
          </div>
        </section>

        {/* Appearance */}
        <section className="rounded-xl border border-white/[0.08] bg-[#11131B] p-6">
          <div className="flex items-center gap-2.5 border-b border-white/[0.07] pb-4">
            <Palette className="h-4 w-4 text-[#A78BFA]" aria-hidden="true" />
            <h2 className="font-display text-base font-semibold text-white">
              Appearance
            </h2>
          </div>

          <div className="mt-5 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-zinc-200">Theme</p>
              <p className="mt-0.5 text-xs text-zinc-400">
                Low-glare studio interface calibrated for broadcast rooms.
              </p>
            </div>
            <div className="rounded-lg border border-white/12 bg-[#090A0F] px-3.5 py-2 text-xs font-medium text-zinc-200">
              {settings.theme}
            </div>
          </div>
        </section>

        {/* Server */}
        <section className="rounded-xl border border-white/[0.08] bg-[#11131B] p-6">
          <div className="flex items-center justify-between gap-4 border-b border-white/[0.07] pb-4">
            <div className="flex items-center gap-2.5">
              <Server className="h-4 w-4 text-[#A78BFA]" aria-hidden="true" />
              <h2 className="font-display text-base font-semibold text-white">
                Local Web App Server
              </h2>
            </div>

            <div className="flex items-center gap-2 text-xs font-medium">
              <span
                className={`h-2 w-2 rounded-full ${
                  isOnline ? "bg-emerald-400" : "bg-red-400/80"
                }`}
                aria-hidden="true"
              />
              <span className={isOnline ? "text-emerald-400" : "text-zinc-400"}>
                Status: {isOnline ? "Online" : "Offline"}
                {activePort ? ` (:${activePort} · ${serverMode})` : ""}
              </span>
            </div>
          </div>

          <div className="mt-5 space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:items-center">
              <div>
                <label
                  htmlFor="settings-server-port"
                  className="block text-sm font-medium text-zinc-200"
                >
                  Server Port
                </label>
                <p className="mt-0.5 text-xs text-zinc-400">
                  Default <span className="font-mono text-zinc-300">3000</span> for{" "}
                  <span className="font-mono text-zinc-300">http://oms.local:3000</span> in TikTok LIVE Studio.
                </p>
              </div>
              <input
                id="settings-server-port"
                type="number"
                min={1024}
                max={65535}
                value={port}
                onChange={(e) => setPort(e.target.value)}
                className="w-full rounded-lg border border-white/12 bg-[#090A0F] px-3.5 py-2 font-mono text-sm text-white tabular-nums focus:border-[#7C5CFF] focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-zinc-200">
                  Auto-Open Browser on Launch
                </p>
                <p className="mt-0.5 text-xs text-zinc-400">
                  Automatically open{" "}
                  <span className="font-mono text-zinc-300">http://oms.local:3000/</span>{" "}
                  when starting Start OMS.bat.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={autoOpenBrowser}
                onClick={() => setAutoOpenBrowser((prev) => !prev)}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
                  autoOpenBrowser
                    ? "border-[#7C5CFF] bg-[#7C5CFF]"
                    : "border-white/15 bg-[#090A0F]"
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    autoOpenBrowser ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </button>
            </div>
          </div>

          {restartNotice && (
            <div className="mt-4 rounded-lg border border-amber-500/25 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
              {restartNotice}
            </div>
          )}

          <div className="mt-5 flex justify-end border-t border-white/[0.07] pt-4">
            <button
              type="submit"
              disabled={savingServerConfig}
              className="rounded-lg bg-[#7C5CFF] px-4 py-2 text-xs font-medium text-white shadow-[0_0_18px_rgba(124,92,255,0.24)] transition-colors hover:bg-[#6D4AFF] disabled:opacity-50 cursor-pointer"
            >
              {savingServerConfig ? "Saving..." : "Save Configuration"}
            </button>
          </div>
        </section>
      </form>

      {/* Local Overlay Server (oms.local:3000) */}
      <section className="rounded-xl border border-white/[0.08] bg-[#11131B] p-6">
        <div className="flex flex-col justify-between gap-3 border-b border-white/[0.07] pb-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5">
            <Globe className="h-4 w-4 text-[#A78BFA]" aria-hidden="true" />
            <h2 className="font-display text-base font-semibold text-white">
              Local Overlay Server
            </h2>
          </div>

          <div className="flex items-center gap-2 text-xs font-medium">
            <span
              className="h-2 w-2 rounded-full bg-emerald-400"
              aria-hidden="true"
            />
            <span className="text-emerald-400">Running</span>
          </div>
        </div>

        <dl className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-lg border border-white/[0.07] bg-[#090A0F] px-3.5 py-3">
            <dt className="text-[11px] font-medium text-zinc-500 uppercase">
              Primary URL
            </dt>
            <dd className="mt-1 truncate font-mono text-xs text-zinc-200 select-all">
              {localOverlayUrl}
            </dd>
          </div>

          <div className="rounded-lg border border-white/[0.07] bg-[#090A0F] px-3.5 py-3">
            <dt className="text-[11px] font-medium text-zinc-500 uppercase">
              Hostname
            </dt>
            <dd className="mt-1 font-mono text-xs text-zinc-200">
              {LOCAL_OVERLAY_HOSTNAME}
            </dd>
          </div>

          <div className="rounded-lg border border-white/[0.07] bg-[#090A0F] px-3.5 py-3">
            <dt className="text-[11px] font-medium text-zinc-500 uppercase">
              Loopback Bind
            </dt>
            <dd className="mt-1 font-mono text-xs text-zinc-200 tabular-nums">
              {LOCAL_OVERLAY_HOST_IP}
            </dd>
          </div>
        </dl>

        {hostCheckStatus === "ready" && (
          <div className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>OMS local overlay URL ({localOverlayUrl}) is ready.</span>
          </div>
        )}

        {hostCheckStatus === "error" && (
          <div className="mt-4 flex items-start gap-2 rounded-lg border border-amber-500/25 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-300"
              aria-hidden="true"
            />
            <div>
              <p className="font-medium">
                oms.local is not reachable yet. Please run the local hostname
                setup once as Administrator:
              </p>
              <p className="mt-1 font-mono text-[11px] text-amber-300/90">
                npm run setup:host
              </p>
            </div>
          </div>
        )}

        <div className="mt-5 flex flex-col justify-between gap-3 border-t border-white/[0.07] pt-4 sm:flex-row sm:items-center">
          <p className="text-xs text-zinc-400">
            Setup Windows hosts:{" "}
            <span className="font-mono text-zinc-300">npm run setup:host</span>
          </p>

          <button
            type="button"
            onClick={handleCheckLocalHost}
            disabled={hostCheckStatus === "checking"}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.04] px-4 py-2 text-xs font-medium text-zinc-100 transition-colors hover:border-[#7C5CFF]/45 hover:bg-[#7C5CFF]/15 hover:text-white disabled:opacity-60 whitespace-nowrap cursor-pointer"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${
                hostCheckStatus === "checking" ? "animate-spin" : ""
              }`}
              aria-hidden="true"
            />
            <span>
              {hostCheckStatus === "checking"
                ? "Checking..."
                : "Check Local Host"}
            </span>
          </button>
        </div>
      </section>

      {/* Integrations */}
      <section className="rounded-xl border border-white/[0.08] bg-[#11131B] p-6">
        <div className="flex items-center gap-2.5 border-b border-white/[0.07] pb-4">
          <Radio className="h-4 w-4 text-[#A78BFA]" aria-hidden="true" />
          <h2 className="font-display text-base font-semibold text-white">
            Connectors & Integrations
          </h2>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex items-center justify-between gap-4 rounded-lg border border-white/[0.07] bg-[#090A0F] p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-[#141722] text-zinc-300">
                <Radio className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-medium text-white">TikTok LIVE</p>
                <p className="text-xs text-zinc-500">Live event connector</p>
              </div>
            </div>
            <span className="text-xs font-medium text-emerald-400">Active</span>
          </div>

          <div className="flex items-center justify-between gap-4 rounded-lg border border-white/[0.07] bg-[#090A0F] p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-[#141722] text-zinc-300">
                <Monitor className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-medium text-white">
                  OBS / TikTok LIVE Studio
                </p>
                <p className="text-xs text-zinc-500">
                  Browser Source URLs on oms.local:3000
                </p>
              </div>
            </div>
            <span className="text-xs font-medium text-emerald-400">Ready</span>
          </div>
        </div>
      </section>
    </div>
  );
}
