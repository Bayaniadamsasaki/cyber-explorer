"use client";

import { KILL_CHAIN_PHASES } from "@/data/topology/nodes";
import type { ThemeMode } from "@/engine/storage";
import type { KillChainPhase, ScenarioProgress } from "@/types/scenario";

interface TopbarProps {
  activePhase: KillChainPhase;
  scenarioCount: number;
  progressMap: Record<string, ScenarioProgress>;
  isListOpen: boolean;
  isFocusMode: boolean;
  theme: ThemeMode;
  onOpenSearch: () => void;
  onToggleList: () => void;
  onToggleFocus: () => void;
  onOpenShortcuts: () => void;
  onSetTheme: (theme: ThemeMode) => void;
}

export function Topbar({
  activePhase,
  scenarioCount,
  progressMap,
  isListOpen,
  isFocusMode,
  theme,
  onOpenSearch,
  onToggleList,
  onToggleFocus,
  onOpenShortcuts,
  onSetTheme,
}: TopbarProps) {
  const activePhaseMeta =
    KILL_CHAIN_PHASES.find((p) => p.phase === activePhase) ?? KILL_CHAIN_PHASES[0];

  const completedCount = Object.values(progressMap).filter(
    (p) => p.completedAttack || p.completedDefend
  ).length;

  return (
    <header className="mx-2 mt-2 flex h-13 shrink-0 items-center justify-between gap-2 rounded-xl border border-(--line-mid) bg-(--panel) px-2.5 shadow-(--shadow-card) sm:mx-3 sm:mt-3 sm:h-14 sm:gap-3 sm:px-4">
      {/* Brand Mark */}
      <div className="flex min-w-0 items-center gap-2 sm:gap-3">
        <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[color-mix(in_srgb,var(--active)_14%,transparent)] text-(--active) sm:h-9 sm:w-9">
          <svg viewBox="0 0 28 28" className="h-4.5 w-4.5 sm:h-5 sm:w-5" fill="none" aria-hidden="true">
            <path
              d="M14 2.5L24 7v7.2c0 6-4.3 10.7-10 12.3C8.3 24.9 4 20.2 4 14.2V7l10-4.5Z"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <circle cx="14" cy="13.5" r="3" fill="currentColor" />
          </svg>
        </div>

        <div className="min-w-0 leading-tight">
          <h1 className="truncate text-sm font-bold tracking-tight text-(--ink-strong)">
            Cyber<span className="text-(--active)">Explorer</span>
          </h1>
          <p className="hidden text-[10px] font-medium text-(--ink-muted) sm:block">
            Studio Simulasi Serangan &amp; Pertahanan
          </p>
        </div>
      </div>

      {/* Kill Chain Stepper Pill */}
      <div className="hidden lg:flex items-center gap-2 rounded-full border border-(--line-soft) bg-(--panel-alt) px-3 py-1">
        <span className="text-[10px] font-bold tracking-wider text-(--ink-muted) uppercase">
          Fase
        </span>
        <div className="flex items-center gap-1" role="group" aria-label="Fase Kill Chain">
          {KILL_CHAIN_PHASES.map((item) => {
            const isActive = item.phase === activePhase;
            return (
              <span
                key={item.phase}
                title={`Fase ${item.phase}: ${item.name}`}
                className={`grid h-5 min-w-6 place-items-center rounded-full px-1.5 text-[10px] font-bold transition-all ${
                  isActive
                    ? "bg-(--active) text-white shadow-sm"
                    : "text-(--ink-muted)"
                }`}
              >
                {item.phase}
              </span>
            );
          })}
        </div>
        <span className="border-l border-(--line-mid) pl-2 text-[11px] font-semibold text-(--ink-strong)">
          {activePhaseMeta.name}
        </span>
      </div>

      {/* Search & Progress */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={onOpenSearch}
          aria-label="Cari skenario dan CWE"
          className="grid h-9 w-9 place-items-center rounded-lg border border-(--line-mid) bg-(--panel-alt) text-sm text-(--ink-soft) transition-colors hover:border-(--active) hover:text-(--ink-strong) sm:flex sm:h-8 sm:w-auto sm:items-center sm:gap-3 sm:px-3 sm:text-xs"
        >
          <span>⌕</span>
          <span className="hidden sm:inline">Cari skenario &amp; CWE...</span>
          <kbd className="font-mono-tech hidden rounded border border-(--line-mid) bg-(--panel) px-1.5 py-0.2 text-[10px] font-bold text-(--ink-muted) md:inline">
            Ctrl K
          </kbd>
        </button>

        <div
          className="hidden xl:flex h-8 items-center gap-1.5 rounded-lg border border-(--line-soft) bg-(--panel-alt) px-2.5 text-[11px]"
          title="Skenario selesai"
        >
          <span className="font-medium text-(--ink-muted)">Selesai</span>
          <span className="font-mono-tech font-bold text-(--active)">
            {completedCount}/{scenarioCount}
          </span>
        </div>
      </div>

      {/* View Tools & Theme */}
      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={onToggleList}
          aria-pressed={isListOpen}
          title="Tampilkan/Sembunyikan daftar skenario (L)"
          className={`flex h-9 items-center justify-center gap-1.5 rounded-lg border px-2.5 text-xs font-bold transition-colors xl:h-8 xl:w-8 xl:px-0 ${
            isListOpen
              ? "border-(--active) bg-[color-mix(in_srgb,var(--active)_12%,transparent)] text-(--active)"
              : "border-(--line-mid) bg-(--panel-alt) text-(--ink-soft) hover:text-(--ink-strong)"
          }`}
        >
          <span>☰</span>
          <span className="text-[11px] xl:hidden">Skenario</span>
        </button>
        <button
          type="button"
          onClick={onToggleFocus}
          aria-pressed={isFocusMode}
          title="Mode fokus kanvas (D)"
          className={`hidden xl:grid h-8 w-8 place-items-center rounded-lg border text-xs font-bold transition-colors ${
            isFocusMode
              ? "border-(--active) bg-(--active) text-white"
              : "border-(--line-mid) bg-(--panel-alt) text-(--ink-soft) hover:text-(--ink-strong)"
          }`}
        >
          ◫
        </button>
        <button
          type="button"
          onClick={onOpenShortcuts}
          title="Pintasan keyboard (?)"
          className="hidden lg:grid h-8 w-8 place-items-center rounded-lg border border-(--line-mid) bg-(--panel-alt) text-xs font-bold text-(--ink-soft) transition-colors hover:border-(--active) hover:text-(--ink-strong)"
        >
          ?
        </button>

        <div
          role="group"
          aria-label="Tema"
          className="flex h-9 overflow-hidden rounded-lg border border-(--line-mid) bg-(--panel-alt) p-0.5 sm:ml-1 sm:h-8"
        >
          <button
            type="button"
            onClick={() => onSetTheme("light")}
            aria-pressed={theme === "light"}
            title="Tema terang (T)"
            className={`min-w-8 rounded-md px-2 text-xs font-bold transition-colors sm:min-w-0 ${
              theme === "light"
                ? "bg-(--panel) text-(--ink-strong) shadow-sm"
                : "text-(--ink-muted) hover:text-(--ink-strong)"
            }`}
          >
            ☀
          </button>
          <button
            type="button"
            onClick={() => onSetTheme("dark")}
            aria-pressed={theme === "dark"}
            title="Tema gelap (T)"
            className={`min-w-8 rounded-md px-2 text-xs font-bold transition-colors sm:min-w-0 ${
              theme === "dark"
                ? "bg-(--panel) text-(--ink-strong) shadow-sm"
                : "text-(--ink-muted) hover:text-(--ink-strong)"
            }`}
          >
            ☾
          </button>
        </div>
      </div>
    </header>
  );
}
