import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import React, { useEffect, useState } from "react";
import { useStreamWorkspace } from "../../context/StreamWorkspaceContext";
import { OverlayTemplate, OverlayType } from "../../types/stream";

const OVERLAY_TYPE_OPTIONS: { value: OverlayType; label: string }[] = [
  { value: "follow", label: "Follow Alert" },
  { value: "comment", label: "Comment Alert" },
  { value: "gift", label: "Gift Alert" },
  { value: "like", label: "Like Alert" },
  { value: "share", label: "Share Alert" },
  { value: "subscriber", label: "Subscriber Alert" },
  { value: "custom", label: "Custom" },
];

const TEMPLATE_OPTIONS: OverlayTemplate[] = [
  "Default",
  "Minimal",
  "Compact",
  "Broadcast",
];

export function CreateOverlayModal() {
  const {
    isCreateModalOpen,
    editingOverlay,
    closeCreateModal,
    closeEditOverlay,
    createOverlay,
    updateOverlay,
  } = useStreamWorkspace();

  const isOpen = isCreateModalOpen || editingOverlay !== null;
  const isEditing = editingOverlay !== null;

  const [name, setName] = useState("");
  const [type, setType] = useState<OverlayType>("follow");
  const [template, setTemplate] = useState<OverlayTemplate>("Default");

  useEffect(() => {
    if (editingOverlay) {
      setName(editingOverlay.name);
      setType(editingOverlay.type);
      setTemplate(editingOverlay.template);
    } else if (isCreateModalOpen) {
      setName("");
      setType("follow");
      setTemplate("Default");
    }
  }, [editingOverlay, isCreateModalOpen]);

  const handleClose = () => {
    if (isEditing) {
      closeEditOverlay();
    } else {
      closeCreateModal();
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isEditing && editingOverlay) {
      updateOverlay(editingOverlay.id, {
        name: name.trim() || editingOverlay.name,
        type,
        template,
      });
    } else {
      createOverlay({
        name: name.trim() || "New Stream Overlay",
        type,
        template,
      });
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="overlay-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 bg-black/75 backdrop-blur-xs"
            onClick={handleClose}
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-md rounded-xl border border-white/[0.1] bg-[#11131B] p-6 shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
          >
            <div className="flex items-center justify-between gap-4 border-b border-white/[0.08] pb-4">
              <div>
                <h2
                  id="overlay-modal-title"
                  className="font-display text-base font-semibold text-white"
                >
                  {isEditing ? "Edit Overlay" : "Create Overlay"}
                </h2>
                <p className="mt-0.5 text-xs text-zinc-400">
                  {isEditing
                    ? "Update overlay metadata and template preset."
                    : "Configure a new broadcast overlay layer."}
                </p>
              </div>
              <button
                type="button"
                onClick={handleClose}
                className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-white cursor-pointer"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="overlay-name-input"
                  className="block text-xs font-medium text-zinc-300"
                >
                  Overlay Name
                </label>
                <input
                  id="overlay-name-input"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Main Follow Alert"
                  required
                  autoFocus
                  className="mt-1.5 w-full rounded-lg border border-white/12 bg-[#090A0F] px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 transition-colors focus:border-[#7C5CFF] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="overlay-type-select"
                  className="block text-xs font-medium text-zinc-300"
                >
                  Overlay Type
                </label>
                <select
                  id="overlay-type-select"
                  value={type}
                  onChange={(e) => setType(e.target.value as OverlayType)}
                  className="mt-1.5 w-full rounded-lg border border-white/12 bg-[#090A0F] px-3.5 py-2.5 text-sm text-white transition-colors focus:border-[#7C5CFF] focus:outline-none"
                >
                  {OVERLAY_TYPE_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="overlay-template-select"
                  className="block text-xs font-medium text-zinc-300"
                >
                  Template
                </label>
                <select
                  id="overlay-template-select"
                  value={template}
                  onChange={(e) =>
                    setTemplate(e.target.value as OverlayTemplate)
                  }
                  className="mt-1.5 w-full rounded-lg border border-white/12 bg-[#090A0F] px-3.5 py-2.5 text-sm text-white transition-colors focus:border-[#7C5CFF] focus:outline-none"
                >
                  {TEMPLATE_OPTIONS.map((tpl) => (
                    <option key={tpl} value={tpl}>
                      {tpl}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-white/[0.08] pt-4">
                <button
                  type="button"
                  onClick={handleClose}
                  className="rounded-lg border border-white/12 bg-white/[0.03] px-4 py-2 text-xs font-medium text-zinc-300 transition-colors hover:bg-white/[0.08] hover:text-white whitespace-nowrap cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#7C5CFF] px-4 py-2 text-xs font-medium text-white shadow-[0_0_20px_rgba(124,92,255,0.28)] transition-colors hover:bg-[#6D4AFF] whitespace-nowrap cursor-pointer"
                >
                  {isEditing ? "Save Changes" : "Create Overlay"}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
