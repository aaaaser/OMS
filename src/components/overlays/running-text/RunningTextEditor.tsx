import { RotateCcw, Save } from "lucide-react";
import { useEffect, useState } from "react";
import {
  WORKSPACE_HYDRATED_EVENT,
  workspacePersistence,
} from "../../../services/workspacePersistence";
import { RunningTextConfig, RunningTextPreset } from "../../../types/overlay";
import { RunningTextItemEditor } from "./RunningTextItemEditor";
import { RunningTextSeparatorEditor } from "./RunningTextSeparatorEditor";
import {
  RunningTextSettings,
  RunningTextSettingsTab,
} from "./RunningTextSettings";

type EditorTab = "items" | "separator" | RunningTextSettingsTab;
const EDITOR_KEY = "running-text";
const VALID_TABS: EditorTab[] = ["items", "separator", "motion", "style"];

type RunningTextEditorProps = {
  config: RunningTextConfig;
  onUpdate: (
    updater: (prev: RunningTextConfig) => RunningTextConfig
  ) => void;
  onApplyPreset: (preset: RunningTextPreset) => void;
  onSave: () => void;
  onResetDefaults: () => void;
};

export function RunningTextEditor({
  config,
  onUpdate,
  onApplyPreset,
  onSave,
  onResetDefaults,
}: RunningTextEditorProps) {
  const [activeTab, setActiveTabState] = useState<EditorTab>(() => {
    const saved = workspacePersistence.getEditorState(EDITOR_KEY)?.activeTab;
    return VALID_TABS.includes(saved as EditorTab)
      ? (saved as EditorTab)
      : "items";
  });

  useEffect(() => {
    const handleHydrated = () => {
      const saved = workspacePersistence.getEditorState(EDITOR_KEY)?.activeTab;
      if (saved && VALID_TABS.includes(saved as EditorTab)) {
        setActiveTabState(saved as EditorTab);
      }
    };
    window.addEventListener(WORKSPACE_HYDRATED_EVENT, handleHydrated);
    return () =>
      window.removeEventListener(WORKSPACE_HYDRATED_EVENT, handleHydrated);
  }, []);

  const setActiveTab = (tab: EditorTab) => {
    setActiveTabState(tab);
    workspacePersistence.saveEditorState(EDITOR_KEY, { activeTab: tab });
  };

  return (
    <aside className="flex flex-col justify-between rounded-xl border border-white/[0.08] bg-[#11131B]">
      {/* Header & Tabs */}
      <div className="border-b border-white/[0.08] p-4 pb-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-base font-semibold text-white">
            Customization
          </h2>
          <span className="font-mono text-[11px] text-zinc-500">
            Running Text
          </span>
        </div>

        <div
          role="tablist"
          aria-label="Running Text Settings Tabs"
          className="mt-3 grid grid-cols-4 gap-1 rounded-lg border border-white/[0.08] bg-[#090A0F] p-1"
        >
          {(
            [
              { id: "items", label: "Items" },
              { id: "separator", label: "Separator" },
              { id: "motion", label: "Motion" },
              { id: "style", label: "Style" },
            ] as { id: EditorTab; label: string }[]
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-md px-2 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? "bg-[#7C5CFF] text-white shadow-sm"
                    : "text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-100"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Body */}
      <div className="max-h-[540px] flex-1 overflow-y-auto p-5">
        {activeTab === "items" && (
          <RunningTextItemEditor
            items={config.items}
            textItems={config.textItems}
            onChangeItems={(nextItems) =>
              onUpdate((prev) => ({ ...prev, items: nextItems }))
            }
            onChangeTextItems={(nextItems, nextTextItems) =>
              onUpdate((prev) => ({
                ...prev,
                items: nextItems,
                textItems: nextTextItems,
              }))
            }
          />
        )}

        {activeTab === "separator" && (
          <RunningTextSeparatorEditor
            separator={config.separator}
            onChange={(nextSep) =>
              onUpdate((prev) => ({ ...prev, separator: nextSep }))
            }
          />
        )}

        {(activeTab === "motion" || activeTab === "style") && (
          <RunningTextSettings
            config={config}
            section={activeTab}
            onUpdate={onUpdate}
            onApplyPreset={onApplyPreset}
          />
        )}
      </div>

      {/* Footer Actions */}
      <div className="flex items-center justify-between gap-3 rounded-b-xl border-t border-white/[0.08] bg-[#0C0E14] px-5 py-3.5">
        <button
          type="button"
          onClick={onResetDefaults}
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.03] px-3 py-2 text-xs font-medium text-zinc-300 transition-colors hover:bg-white/[0.08] hover:text-white cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Reset Default</span>
        </button>

        <button
          type="button"
          onClick={onSave}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#7C5CFF] px-4 py-2 text-xs font-medium text-white shadow-[0_0_18px_rgba(124,92,255,0.28)] transition-colors hover:bg-[#6D4AFF] cursor-pointer"
        >
          <Save className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Save</span>
        </button>
      </div>
    </aside>
  );
}
