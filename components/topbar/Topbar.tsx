"use client";

import { KILL_CHAIN_PHASE_NAMES, UI_TEXT } from "@/engine/i18n";
import type { LocaleMode, ThemeMode } from "@/engine/storage";
import type { KillChainPhase } from "@/types/scenario";

interface TopbarProps {
  activePhase: KillChainPhase;
  isMobileDrawerOpen: boolean;
  isFocusMode: boolean;
  theme: ThemeMode;
  locale: LocaleMode;
  onOpenSearch: () => void;
  onToggleList: () => void;
  onToggleFocus: () => void;
  onOpenShortcuts: () => void;
  onSetTheme: (theme: ThemeMode) => void;
  onSetLocale: (locale: LocaleMode) => void;
}

export function Topbar({
  activePhase,
  isMobileDrawerOpen,
  isFocusMode,
  theme,
  locale,
  onOpenSearch,
  onToggleList,
  onToggleFocus,
  onOpenShortcuts,
  onSetTheme,
  onSetLocale,
}: TopbarProps) {
  const t = UI_TEXT[locale];
  const phaseNames = KILL_CHAIN_PHASE_NAMES[locale];
  const activePhaseName = phaseNames[activePhase] ?? phaseNames[1];

  return (
    <header className="surface-3d mx-2 mt-2 flex h-13 shrink-0 items-center justify-between gap-2 rounded-2xl px-2.5 sm:mx-3 sm:mt-3 sm:h-14 sm:gap-3 sm:px-3.5">
      {/* Left: Mobile/Tablet Sidebar Hamburger + Brand Logo & Name */}
      <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
        <button
          type="button"
          onClick={onToggleList}
          aria-pressed={isMobileDrawerOpen}
          aria-label={t.openScenarioList}
          title={t.openScenarioList}
          className={`grid h-8 w-8 shrink-0 place-items-center rounded-xl sm:h-9 sm:w-9 xl:hidden ${
            isMobileDrawerOpen
              ? "btn-3d-accent"
              : "btn-3d text-(--ink-soft) hover:text-(--ink-strong)"
          }`}
        >
          <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" aria-hidden="true">
            <path
              d="M3.5 5.5H16.5M3.5 10H16.5M3.5 14.5H16.5"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
            />
          </svg>
        </button>

        <div className="btn-3d-accent grid h-8 w-8 shrink-0 place-items-center overflow-hidden rounded-xl sm:h-9 sm:w-9">
          <svg viewBox="0 0 64 64" className="h-7 w-7" fill="none" aria-hidden="true">
            <path
              d="M32 12L49 21.8V41.2L32 51L15 41.2V21.8L32 12Z"
              fill="#FFFFFF"
              fillOpacity="0.18"
              stroke="#FFFFFF"
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
            <path
              d="M22.5 32.5L29.5 25.5L34.5 30.5L42 23"
              stroke="#FFFFFF"
              strokeWidth="3.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="42" cy="23" r="3.8" fill="#CCFBF1" />
          </svg>
        </div>

        <div className="min-w-0 leading-tight">
          <h1 className="truncate text-xs font-bold tracking-tight text-(--ink-strong) sm:text-sm">
            Cyber<span className="text-(--active)">Explorer</span>
          </h1>
          <p className="hidden truncate text-[10px] font-medium text-(--ink-muted) sm:block">
            {t.brandSubtitle}
          </p>
        </div>
      </div>

      {/* Center: Kill Chain Stepper Pill */}
      <div className="well-3d hidden lg:flex items-center gap-2 rounded-full px-3 py-1">
        <span className="text-[10px] font-bold tracking-wider text-(--ink-muted) uppercase">
          {t.phase}
        </span>
        <div className="flex items-center gap-1" role="group" aria-label={t.phase}>
          {([1, 2, 3, 4, 5, 6, 7] as const).map((phaseNum) => {
            const isActive = phaseNum === activePhase;
            return (
              <span
                key={phaseNum}
                title={`${t.phase} ${phaseNum}: ${phaseNames[phaseNum]}`}
                className={`font-mono-tech grid h-5 min-w-5.5 place-items-center rounded-full px-1 text-[10px] font-bold transition-all ${
                  isActive
                    ? "btn-3d-accent text-white"
                    : "text-(--ink-muted)"
                }`}
              >
                {phaseNum}
              </span>
            );
          })}
        </div>
        <span className="hidden xl:inline border-l border-(--line-mid) pl-2 text-[11px] font-semibold text-(--ink-strong)">
          {activePhaseName}
        </span>
      </div>

      {/* Right: Desktop Search, Credit, View Tools, Language & Theme */}
      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={onOpenSearch}
          aria-label={t.searchLong}
          className="btn-3d hidden xl:flex h-9 items-center gap-2 rounded-xl px-3 text-xs text-(--ink-soft) hover:text-(--ink-strong)"
        >
          <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 shrink-0 text-(--active)" fill="none" aria-hidden="true">
            <circle cx="8.5" cy="8.5" r="5" stroke="currentColor" strokeWidth="1.9" />
            <path d="M12.5 12.5L16.5 16.5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
          </svg>
          <span className="2xl:hidden">{t.searchShort}</span>
          <span className="hidden 2xl:inline">{t.searchLong}</span>
          <kbd className="kbd-3d font-mono-tech rounded px-1.5 py-0.2 text-[10px] font-bold text-(--ink-muted)">
            Ctrl K
          </kbd>
        </button>

        <a
          href="https://github.com/Bayaniadamsasaki"
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${t.craftedBy} Bayaniadamsasaki`}
          title={`${t.craftedBy} Bayaniadamsasaki`}
          className="btn-3d grid h-8 w-8 place-items-center rounded-xl text-xs text-(--ink-soft) hover:text-(--ink-strong) sm:h-9 sm:w-9 md:flex md:w-auto md:items-center md:gap-1.5 md:px-2.5"
        >
          <span className="hidden xl:inline text-[11px] font-medium text-(--ink-muted)">
            {t.craftedBy}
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

        <span
          aria-hidden="true"
          className="hidden sm:block mx-0.5 h-4 w-px bg-(--line-mid)"
        />

        <button
          type="button"
          onClick={onToggleFocus}
          aria-pressed={isFocusMode}
          aria-label={t.focusModeTitle}
          title={t.focusModeTitle}
          className={`hidden xl:grid h-9 w-9 place-items-center rounded-xl ${
            isFocusMode
              ? "btn-3d-accent"
              : "btn-3d text-(--ink-soft) hover:text-(--ink-strong)"
          }`}
        >
          <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" aria-hidden="true">
            <rect
              x="3"
              y="3.5"
              width="14"
              height="13"
              rx="2.5"
              stroke="currentColor"
              strokeWidth="1.7"
            />
            <path
              d="M9 3.5V16.5"
              stroke="currentColor"
              strokeWidth="1.7"
            />
          </svg>
        </button>

        <button
          type="button"
          onClick={onOpenShortcuts}
          aria-label={t.shortcutsTitle}
          title={t.shortcutsTitle}
          className="btn-3d hidden lg:grid h-9 w-9 place-items-center rounded-xl font-mono-tech text-xs font-bold text-(--ink-soft) hover:text-(--ink-strong)"
        >
          ?
        </button>

        {/* Language Switch (ID / EN) */}
        <div
          role="group"
          aria-label={t.langSwitchLabel}
          className="well-3d flex h-8 items-center gap-0.5 rounded-xl p-0.5 sm:h-9"
        >
          <button
            type="button"
            onClick={() => onSetLocale("id")}
            aria-pressed={locale === "id"}
            title="Bahasa Indonesia"
            className={`font-mono-tech grid h-full min-w-7 place-items-center rounded-lg px-1.5 text-[10px] font-extrabold transition-all sm:min-w-8 ${
              locale === "id"
                ? "btn-3d-accent text-white"
                : "text-(--ink-muted) hover:text-(--ink-strong)"
            }`}
          >
            ID
          </button>
          <button
            type="button"
            onClick={() => onSetLocale("en")}
            aria-pressed={locale === "en"}
            title="English"
            className={`font-mono-tech grid h-full min-w-7 place-items-center rounded-lg px-1.5 text-[10px] font-extrabold transition-all sm:min-w-8 ${
              locale === "en"
                ? "btn-3d-accent text-white"
                : "text-(--ink-muted) hover:text-(--ink-strong)"
            }`}
          >
            EN
          </button>
        </div>

        <div
          role="group"
          aria-label="Tema"
          className="well-3d flex h-8 items-center gap-0.5 rounded-xl p-0.5 sm:h-9"
        >
          <button
            type="button"
            onClick={() => onSetTheme("light")}
            aria-pressed={theme === "light"}
            aria-label={t.lightThemeTitle}
            title={t.lightThemeTitle}
            className={`grid h-full w-7 place-items-center rounded-lg transition-all sm:w-8 ${
              theme === "light"
                ? "btn-3d text-(--ink-strong)"
                : "text-(--ink-muted) hover:text-(--ink-strong)"
            }`}
          >
            <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none" aria-hidden="true">
              <circle cx="10" cy="10" r="3.5" stroke="currentColor" strokeWidth="1.8" />
              <path
                d="M10 2.5V4M10 16V17.5M2.5 10H4M16 10H17.5M4.7 4.7L5.8 5.8M14.2 14.2L15.3 15.3M15.3 4.7L14.2 5.8M5.8 14.2L4.7 15.3"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
              />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => onSetTheme("dark")}
            aria-pressed={theme === "dark"}
            aria-label="Tema gelap"
            title="Tema gelap (T)"
            className={`grid h-full w-7 place-items-center rounded-lg transition-all sm:w-8 ${
              theme === "dark"
                ? "btn-3d text-(--ink-strong)"
                : "text-(--ink-muted) hover:text-(--ink-strong)"
            }`}
          >
            <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none" aria-hidden="true">
              <path
                d="M15.5 11.8A5.8 5.8 0 0 1 8.2 4.5a5.8 5.8 0 1 0 7.3 7.3Z"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
      </div>
    </header>
  );
}
