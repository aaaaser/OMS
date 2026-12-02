import { Monitor, Palette, Radio, Server, Sliders } from "lucide-react";
import React, { useState } from "react";
import { useStreamWorkspace } from "../context/StreamWorkspaceContext";

export function SettingsPage() {
  const { settings, updateSettings } = useStreamWorkspace();
  const [appName, setAppName] = useState(settings.appName);
  const [port, setPort] = useState(String(settings.localServerPort));

  const isOnline = settings.localServerStatus === "online";

  const handleSaveGeneral = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedPort = Number(port);
    updateSettings({
      appName: appName.trim() || "Oh My Stream",
      localServerPort:
        Number.isFinite(parsedPort) && parsedPort > 0 && parsedPort <= 65535
          ? parsedPort
          : 8765,
    });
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
                Local Server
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
              </span>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:items-center">
            <div>
              <label
                htmlFor="settings-server-port"
                className="block text-sm font-medium text-zinc-200"
              >
                Port
              </label>
              <p className="mt-0.5 text-xs text-zinc-400">
                Planned browser source endpoint port (UI prototype only).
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

          <div className="mt-5 flex justify-end border-t border-white/[0.07] pt-4">
            <button
              type="submit"
              className="rounded-lg bg-[#7C5CFF] px-4 py-2 text-xs font-medium text-white shadow-[0_0_18px_rgba(124,92,255,0.24)] transition-colors hover:bg-[#6D4AFF] cursor-pointer"
            >
              Save Preferences
            </button>
          </div>
        </section>
      </form>

      {/* Integrations (Coming Soon) */}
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
                <p className="text-sm font-medium text-white">TikTok</p>
                <p className="text-xs text-zinc-500">Live event connector</p>
              </div>
            </div>
            <span className="text-xs font-medium text-amber-300">
              Coming Soon
            </span>
          </div>

          <div className="flex items-center justify-between gap-4 rounded-lg border border-white/[0.07] bg-[#090A0F] p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-[#141722] text-zinc-300">
                <Monitor className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-medium text-white">OBS</p>
                <p className="text-xs text-zinc-500">Scene & source bridge</p>
              </div>
            </div>
            <span className="text-xs font-medium text-amber-300">
              Coming Soon
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}
