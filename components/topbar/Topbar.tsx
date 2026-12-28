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
    <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-[var(--line-mid)] bg-[var(--bg)] px-4">
      {/* Brand Mark */}
      <div className="flex items-center gap-3">
        <div className="relative grid h-11 w-12 place-items-center text-[var(--ink-strong)]">
          <span className="absolute left-0 top-0 h-2 w-2 border-l-2 border-t-2 border-[var(--line)]" />
          <span className="absolute right-0 top-0 h-2 w-2 border-r-2 border-t-2 border-[var(--line)]" />
          <span className="absolute bottom-0 left-0 h-2 w-2 border-b-2 border-l-2 border-[var(--line)]" />
          <span className="absolute bottom-0 right-0 h-2 w-2 border-b-2 border-r-2 border-[var(--line)]" />
          <svg
            viewBox="0 0 32 32"
            className="h-7 w-7"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M16 3 L27 9.5 L27 22.5 L16 29 L5 22.5 L5 9.5 Z"
              stroke="currentColor"
              strokeWidth="1.8"
              fill="color-mix(in srgb, var(--active) 14%, transparent)"
            />
            <path
              d="M16 8.5 L22 12 L22 20 L16 23.5 L10 20 L10 12 Z"
              stroke="var(--active)"
              strokeWidth="1.6"
            />
            <circle cx="16" cy="16" r="2.2" fill="var(--active)" />
          </svg>
        </div>

        <div className="leading-tight">
          <h1 className="text-base font-extrabold tracking-wider text-[var(--ink-strong)]">
            CYBER <span className="italic text-[var(--active)]">EXPLORER</span>
          </h1>
          <p className="text-[10px] tracking-[0.14em] text-[var(--ink-soft)] uppercase">
            Lab Blueprint Serangan &amp; Pertahanan
          </p>
        </div>
      </div>

      {/* Kill Chain 7-Phase Bar */}
      <div className="hidden lg:flex flex-col gap-1">
        <div className="flex items-center justify-between gap-4 text-[10px] font-bold tracking-[0.1em]">
          <span className="text-[var(--ink-muted)]">FASE SERANGAN</span>
          <span className="text-[var(--ink-strong)] uppercase">
            {activePhaseMeta.name}
          </span>
        </div>
        <div className="flex items-center gap-1" role="group" aria-label="Fase Kill Chain">
          {KILL_CHAIN_PHASES.map((item) => {
            const isActive = item.phase === activePhase;
            return (
              <span
                key={item.phase}
                title={`Fase ${item.phase}: ${item.name}`}
                className={`grid h-6 min-w-8 place-items-center rounded-[2px] border px-1.5 text-[11px] font-bold transition-colors ${
                  isActive
                    ? "border-[var(--active)] bg-[var(--active)] text-white"
                    : "border-[var(--line-mid)] bg-[var(--panel)] text-[var(--ink-muted)]"
                }`}
              >
                {item.phase}
              </span>
            );
          })}
        </div>
      </div>

      {/* Center Search & Progress */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onOpenSearch}
          className="flex h-9 items-center gap-3 rounded-[2px] border border-[var(--line-mid)] bg-[var(--panel)] px-3 text-xs text-[var(--ink-soft)] transition-colors hover:border-[var(--active)] hover:text-[var(--ink-strong)]"
        >
          <span className="opacity-80">⌕ Cari serangan &amp; CWE</span>
          <kbd className="rounded-[2px] border border-[var(--line-mid)] bg-[var(--panel-alt)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--ink-muted)]">
            Ctrl K
          </kbd>
        </button>

        <div
          className="hidden xl:flex items-center gap-2 rounded-[2px] border border-[var(--line-mid)] bg-[var(--panel)] px-2.5 h-9 text-[11px]"
          title="Skenario selesai"
        >
          <span className="font-bold tracking-wider text-[var(--ink-muted)]">
            PROGRES
          </span>
          <span className="font-extrabold text-[var(--ink-strong)]">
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
          className={`grid h-9 w-9 place-items-center rounded-[2px] border text-xs font-bold transition-colors ${
            isListOpen
              ? "border-[var(--active)] bg-[var(--panel-alt)] text-[var(--ink-strong)]"
              : "border-[var(--line-mid)] bg-[var(--panel)] text-[var(--ink-soft)] hover:border-[var(--active)]"
          }`}
        >
          ☰
        </button>
        <button
          type="button"
          onClick={onToggleFocus}
          aria-pressed={isFocusMode}
          title="Mode diagram saja (D)"
          className={`hidden md:grid h-9 w-9 place-items-center rounded-[2px] border text-xs font-bold transition-colors ${
            isFocusMode
              ? "border-[var(--active)] bg-[var(--active)] text-white"
              : "border-[var(--line-mid)] bg-[var(--panel)] text-[var(--ink-soft)] hover:border-[var(--active)]"
          }`}
        >
          ◫
        </button>
        <button
          type="button"
          onClick={onOpenShortcuts}
          title="Pintasan keyboard (?)"
          className="grid h-9 w-9 place-items-center rounded-[2px] border border-[var(--line-mid)] bg-[var(--panel)] text-xs font-bold text-[var(--ink-soft)] transition-colors hover:border-[var(--active)] hover:text-[var(--ink-strong)]"
        >
          ?
        </button>

        <div
          role="group"
          aria-label="Tema"
          className="ml-1 flex h-9 overflow-hidden rounded-[2px] border border-[var(--line-mid)] bg-[var(--panel)]"
        >
          <button
            type="button"
            onClick={() => onSetTheme("light")}
            aria-pressed={theme === "light"}
            title="Tema blueprint terang (T)"
            className={`px-2.5 text-xs font-bold transition-colors ${
              theme === "light"
                ? "bg-[var(--active)] text-white"
                : "text-[var(--ink-soft)] hover:bg-[var(--panel-alt)]"
            }`}
          >
            ☀
          </button>
          <button
            type="button"
            onClick={() => onSetTheme("dark")}
            aria-pressed={theme === "dark"}
            title="Tema blueprint gelap (T)"
            className={`px-2.5 text-xs font-bold transition-colors ${
              theme === "dark"
                ? "bg-[var(--active)] text-white"
                : "text-[var(--ink-soft)] hover:bg-[var(--panel-alt)]"
            }`}
          >
            ☾
          </button>
        </div>
      </div>
    </header>
  );
}
