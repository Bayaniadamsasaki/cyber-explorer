"use client";

import { UI_TEXT } from "@/engine/i18n";
import type { LocaleMode } from "@/engine/storage";
import type { ScenarioMode, StageViewMode } from "@/types/scenario";

interface StageToolbarProps {
  view: StageViewMode;
  mode: ScenarioMode;
  locale: LocaleMode;
  onSetView: (view: StageViewMode) => void;
  onSetMode: (mode: ScenarioMode) => void;
}

export function StageToolbar({
  view,
  mode,
  locale,
  onSetView,
  onSetMode,
}: StageToolbarProps) {
  const t = UI_TEXT[locale];

  return (
    <div className="flex items-center justify-between gap-1 border-b border-(--line-soft) bg-(--panel-alt) px-2 py-1.5 sm:px-2.5 sm:py-2 md:pointer-events-none md:absolute md:inset-x-3.5 md:top-3.5 md:z-10 md:border-none md:bg-transparent md:p-0">
      <div
        role="tablist"
        aria-label={t.simViewLabel}
        className="surface-3d-floating pointer-events-auto flex items-center gap-0.5 rounded-full p-0.5 sm:p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={view === "network"}
          onClick={() => onSetView("network")}
          className={`min-h-8 rounded-full px-2 py-1 text-[10.5px] font-bold transition-all sm:px-2.5 sm:text-[11px] md:min-h-0 md:px-3 ${
            view === "network"
              ? "btn-3d-accent text-white"
              : "text-(--ink-soft) hover:text-(--ink-strong)"
          }`}
        >
          {t.topologyView}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={view === "sequence"}
          onClick={() => onSetView("sequence")}
          className={`min-h-8 rounded-full px-2 py-1 text-[10.5px] font-bold transition-all sm:px-2.5 sm:text-[11px] md:min-h-0 md:px-3 ${
            view === "sequence"
              ? "btn-3d-accent text-white"
              : "text-(--ink-soft) hover:text-(--ink-strong)"
          }`}
        >
          {t.sequenceView}
        </button>
      </div>

      <div
        role="group"
        aria-label="Mode"
        className="surface-3d-floating pointer-events-auto flex items-center gap-0.5 rounded-full p-0.5 sm:p-1"
      >
        <button
          type="button"
          aria-pressed={mode === "attack"}
          onClick={() => onSetMode("attack")}
          className={`min-h-8 rounded-full px-2 py-1 text-[10.5px] font-bold transition-all sm:px-2.5 sm:text-[11px] md:min-h-0 md:px-3 ${
            mode === "attack"
              ? "btn-3d-red text-white"
              : "text-(--ink-soft) hover:text-(--ink-strong)"
          }`}
        >
          {t.attackMode}
        </button>
        <button
          type="button"
          aria-pressed={mode === "defend"}
          onClick={() => onSetMode("defend")}
          className={`min-h-8 rounded-full px-2 py-1 text-[10.5px] font-bold transition-all sm:px-2.5 sm:text-[11px] md:min-h-0 md:px-3 ${
            mode === "defend"
              ? "btn-3d-green text-white"
              : "text-(--ink-soft) hover:text-(--ink-strong)"
          }`}
        >
          {t.defendMode}
        </button>
      </div>
    </div>
  );
}
