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
    <header className="mx-3 mt-3 flex h-14 shrink-0 items-center justify-between gap-3 rounded-xl border border-[var(--line-mid)] bg-[var(--panel)] px-4 shadow-[var(--shadow-card)]">
      {/* Brand Mark */}
      <div className="flex items-center gap-3">
        <div className="grid h-9 w-9 place-items-center rounded-lg bg-[color-mix(in_srgb,var(--active)_14%,transparent)] text-[var(--active)]">
          <svg viewBox="0 0 28 28" className="h-5 w-5" fill="none" aria-hidden="true">
            <path
              d="M14 2.5L24 7v7.2c0 6-4.3 10.7-10 12.3C8.3 24.9 4 20.2 4 14.2V7l10-4.5Z"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <circle cx="14" cy="13.5" r="3" fill="currentColor" />
          </svg>
        </div>

        <div className="leading-tight">
          <h1 className="text-sm font-bold tracking-tight text-[var(--ink-strong)]">
            Cyber<span className="text-[var(--active)]">Explorer</span>
          </h1>
          <p className="text-[10px] font-medium text-[var(--ink-muted)]">
            Studio Simulasi Serangan &amp; Pertahanan
          </p>
        </div>
      </div>

      {/* Kill Chain Stepper Pill */}
      <div className="hidden lg:flex items-center gap-2 rounded-full border border-[var(--line-soft)] bg-[var(--panel-alt)] px-3 py-1">
        <span className="text-[10px] font-bold tracking-wider text-[var(--ink-muted)] uppercase">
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
                    ? "bg-[var(--active)] text-white shadow-sm"
                    : "text-[var(--ink-muted)]"
                }`}
              >
                {item.phase}
              </span>
            );
          })}
        </div>
        <span className="border-l border-[var(--line-mid)] pl-2 text-[11px] font-semibold text-[var(--ink-strong)]">
          {activePhaseMeta.name}
        </span>
      </div>

      {/* Search & Progress */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onOpenSearch}
          className="flex h-8 items-center gap-3 rounded-lg border border-[var(--line-mid)] bg-[var(--panel-alt)] px-3 text-xs text-[var(--ink-soft)] transition-colors hover:border-[var(--active)] hover:text-[var(--ink-strong)]"
        >
          <span>⌕ Cari skenario &amp; CWE...</span>
          <kbd className="font-mono-tech rounded border border-[var(--line-mid)] bg-[var(--panel)] px-1.5 py-0.2 text-[10px] font-bold text-[var(--ink-muted)]">
            Ctrl K
          </kbd>
        </button>

        <div
          className="hidden xl:flex h-8 items-center gap-1.5 rounded-lg border border-[var(--line-soft)] bg-[var(--panel-alt)] px-2.5 text-[11px]"
          title="Skenario selesai"
        >
          <span className="font-medium text-[var(--ink-muted)]">Selesai</span>
          <span className="font-mono-tech font-bold text-[var(--active)]">
            {completedCount}/{scenarioCount}
          </span>
        </div>
      </div>

      {/* View Tools & Theme */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onToggleList}
          aria-pressed={isListOpen}
          title="Tampilkan/Sembunyikan daftar skenario (L)"
          className={`grid h-8 w-8 place-items-center rounded-lg border text-xs font-bold transition-colors ${
            isListOpen
              ? "border-[var(--active)] bg-[color-mix(in_srgb,var(--active)_12%,transparent)] text-[var(--active)]"
              : "border-[var(--line-mid)] bg-[var(--panel-alt)] text-[var(--ink-soft)] hover:text-[var(--ink-strong)]"
          }`}
        >
          ☰
        </button>
        <button
          type="button"
          onClick={onToggleFocus}
          aria-pressed={isFocusMode}
          title="Mode fokus kanvas (D)"
          className={`hidden md:grid h-8 w-8 place-items-center rounded-lg border text-xs font-bold transition-colors ${
            isFocusMode
              ? "border-[var(--active)] bg-[var(--active)] text-white"
              : "border-[var(--line-mid)] bg-[var(--panel-alt)] text-[var(--ink-soft)] hover:text-[var(--ink-strong)]"
          }`}
        >
          ◫
        </button>
        <button
          type="button"
          onClick={onOpenShortcuts}
          title="Pintasan keyboard (?)"
          className="grid h-8 w-8 place-items-center rounded-lg border border-[var(--line-mid)] bg-[var(--panel-alt)] text-xs font-bold text-[var(--ink-soft)] transition-colors hover:border-[var(--active)] hover:text-[var(--ink-strong)]"
        >
          ?
        </button>

        <div
          role="group"
          aria-label="Tema"
          className="ml-1 flex h-8 overflow-hidden rounded-lg border border-[var(--line-mid)] bg-[var(--panel-alt)] p-0.5"
        >
          <button
            type="button"
            onClick={() => onSetTheme("light")}
            aria-pressed={theme === "light"}
            title="Tema terang (T)"
            className={`rounded-md px-2 text-xs font-bold transition-colors ${
              theme === "light"
                ? "bg-[var(--panel)] text-[var(--ink-strong)] shadow-sm"
                : "text-[var(--ink-muted)] hover:text-[var(--ink-strong)]"
            }`}
          >
            ☀
          </button>
          <button
            type="button"
            onClick={() => onSetTheme("dark")}
            aria-pressed={theme === "dark"}
            title="Tema gelap (T)"
            className={`rounded-md px-2 text-xs font-bold transition-colors ${
              theme === "dark"
                ? "bg-[var(--panel)] text-[var(--ink-strong)] shadow-sm"
                : "text-[var(--ink-muted)] hover:text-[var(--ink-strong)]"
            }`}
          >
            ☾
          </button>
        </div>
      </div>
    </header>
  );
}
