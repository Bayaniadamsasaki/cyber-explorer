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
    <header className="surface-3d mx-2 mt-2 flex h-13 shrink-0 items-center justify-between gap-1.5 rounded-2xl px-2 sm:mx-3 sm:mt-3 sm:h-14 sm:gap-3 sm:px-4">
      {/* Brand Mark */}
      <div className="flex min-w-0 items-center gap-1.5 sm:gap-3">
        <div className="grid h-8 w-8 shrink-0 place-items-center overflow-hidden rounded-xl bg-[#0C121E] ring-1 ring-[#14b8a6]/35 sm:h-9 sm:w-9">
          <svg viewBox="0 0 64 64" className="h-7 w-7" fill="none" aria-hidden="true">
            <path
              d="M32 12L49 21.8V41.2L32 51L15 41.2V21.8L32 12Z"
              fill="#14B8A6"
              fillOpacity="0.15"
              stroke="#14B8A6"
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
            <path
              d="M22.5 32.5L29.5 25.5L34.5 30.5L42 23"
              stroke="#F8FAFC"
              strokeWidth="3.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="42" cy="23" r="3.8" fill="#14B8A6" />
          </svg>
        </div>

        <div className="min-w-0 leading-tight">
          <h1 className="truncate text-xs font-bold tracking-tight text-(--ink-strong) sm:text-sm">
            Cyber<span className="text-(--active)">Explorer</span>
          </h1>
          <p className="hidden text-[10px] font-medium text-(--ink-muted) sm:block">
            Studio Simulasi Serangan &amp; Pertahanan
          </p>
        </div>
      </div>

      {/* Kill Chain Stepper Pill */}
      <div className="well-3d hidden lg:flex items-center gap-2 rounded-full px-3 py-1">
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
                    ? "btn-3d-accent text-white"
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
      <div className="flex items-center gap-1 sm:gap-2">
        <button
          type="button"
          onClick={onOpenSearch}
          aria-label="Cari skenario dan CWE"
          className="btn-3d grid h-8 w-8 place-items-center rounded-xl text-sm text-(--ink-soft) hover:text-(--ink-strong) sm:flex sm:w-auto sm:items-center sm:gap-2.5 sm:px-3 sm:text-xs"
        >
          <span>⌕</span>
          <span className="hidden sm:inline 2xl:hidden">Cari...</span>
          <span className="hidden 2xl:inline">Cari skenario &amp; CWE...</span>
          <kbd className="kbd-3d font-mono-tech hidden rounded px-1.5 py-0.2 text-[10px] font-bold text-(--ink-muted) md:inline">
            Ctrl K
          </kbd>
        </button>

        <div
          className="well-3d hidden 2xl:flex h-8 items-center gap-1.5 rounded-xl px-2.5 text-[11px]"
          title="Skenario selesai"
        >
          <span className="font-medium text-(--ink-muted)">Selesai</span>
          <span className="font-mono-tech font-bold text-(--active)">
            {completedCount}/{scenarioCount}
          </span>
        </div>

        <a
          href="https://github.com/Bayaniadamsasaki"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Dirancang oleh Bayaniadamsasaki di GitHub"
          title="Dirancang oleh Bayaniadamsasaki"
          className="btn-3d grid h-8 w-8 place-items-center rounded-xl text-xs text-(--ink-soft) hover:text-(--ink-strong) md:flex md:w-auto md:items-center md:gap-1.5 md:px-2.5"
        >
          <span className="hidden xl:inline text-[11px] font-medium text-(--ink-muted)">
            Dirancang oleh
          </span>
          <svg
            viewBox="0 0 24 24"
            className="h-4 w-4 shrink-0 fill-current text-(--ink-strong)"
            aria-hidden="true"
          >
            <path d="M12 0.5C5.37 0.5 0 5.87 0 12.5C0 17.8 3.44 22.3 8.21 23.89C8.81 24 9.03 23.63 9.03 23.31C9.03 23.02 9.02 22.08 9.01 21.08C5.67 21.81 4.97 19.66 4.97 19.66C4.42 18.27 3.63 17.9 3.63 17.9C2.54 17.16 3.71 17.17 3.71 17.17C4.92 17.26 5.55 18.41 5.55 18.41C6.62 20.25 8.37 19.72 9.05 19.41C9.16 18.63 9.47 18.1 9.81 17.8C7.14 17.5 4.34 16.47 4.34 11.88C4.34 10.57 4.81 9.5 5.57 8.66C5.45 8.36 5.04 7.13 5.69 5.47C5.69 5.47 6.7 5.15 9 6.71C9.96 6.44 10.98 6.31 12 6.31C13.02 6.31 14.04 6.44 15 6.71C17.3 5.15 18.31 5.47 18.31 5.47C18.96 7.13 18.55 8.36 18.43 8.66C19.19 9.5 19.66 10.57 19.66 11.88C19.66 16.48 16.85 17.49 14.18 17.79C14.61 18.16 14.99 18.89 14.99 20.01C14.99 21.62 14.98 22.91 14.98 23.31C14.98 23.63 15.19 24.01 15.81 23.89C20.57 22.3 24 17.8 24 12.5C24 5.87 18.63 0.5 12 0.5Z" />
          </svg>
          <span className="hidden md:inline font-mono-tech text-[11px] font-bold text-(--ink-strong)">
            Bayaniadamsasaki
          </span>
        </a>
      </div>

      {/* View Tools & Theme */}
      <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
        <button
          type="button"
          onClick={onToggleList}
          aria-pressed={isListOpen}
          title="Tampilkan/Sembunyikan daftar skenario (L)"
          className={`flex h-8 items-center justify-center gap-1 rounded-xl px-2 text-xs font-bold xl:w-8 xl:px-0 ${
            isListOpen
              ? "btn-3d-accent"
              : "btn-3d text-(--ink-soft) hover:text-(--ink-strong)"
          }`}
        >
          <span>☰</span>
          <span className="text-[10.5px] sm:text-[11px] xl:hidden">Skenario</span>
        </button>
        <button
          type="button"
          onClick={onToggleFocus}
          aria-pressed={isFocusMode}
          title="Mode fokus kanvas (D)"
          className={`hidden xl:grid h-8 w-8 place-items-center rounded-xl text-xs font-bold ${
            isFocusMode
              ? "btn-3d-accent"
              : "btn-3d text-(--ink-soft) hover:text-(--ink-strong)"
          }`}
        >
          ◫
        </button>
        <button
          type="button"
          onClick={onOpenShortcuts}
          title="Pintasan keyboard (?)"
          className="btn-3d hidden lg:grid h-8 w-8 place-items-center rounded-xl text-xs font-bold text-(--ink-soft) hover:text-(--ink-strong)"
        >
          ?
        </button>

        <div
          role="group"
          aria-label="Tema"
          className="well-3d flex h-8 overflow-hidden rounded-xl p-0.5 sm:ml-1"
        >
          <button
            type="button"
            onClick={() => onSetTheme("light")}
            aria-pressed={theme === "light"}
            title="Tema terang (T)"
            className={`min-w-7 rounded-lg px-1.5 text-xs font-bold transition-all sm:min-w-0 sm:px-2 ${
              theme === "light"
                ? "btn-3d text-(--ink-strong)"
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
            className={`min-w-7 rounded-lg px-1.5 text-xs font-bold transition-all sm:min-w-0 sm:px-2 ${
              theme === "dark"
                ? "btn-3d text-(--ink-strong)"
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
