"use client";

import { useMemo, useState } from "react";
import { ShortcutsDialog } from "@/components/dialogs/ShortcutsDialog";
import { SearchPalette } from "@/components/dialogs/SearchPalette";
import { OverviewPanel } from "@/components/panels/OverviewPanel";
import { TrafficLogTable } from "@/components/panels/TrafficLogTable";
import { MobileScenarioDrawer } from "@/components/shell/MobileScenarioDrawer";
import { StageSection } from "@/components/shell/StageSection";
import { ScenarioSidebar } from "@/components/sidebar/ScenarioSidebar";
import { Topbar } from "@/components/topbar/Topbar";
import { UI_TEXT } from "@/engine/i18n";
import { localizeScenarios } from "@/engine/localizeScenario";
import { useKeyboardShortcuts } from "@/hooks/useKeyboardShortcuts";
import { useLocale } from "@/hooks/useLocale";
import { usePlayback } from "@/hooks/usePlayback";
import { useTheme } from "@/hooks/useTheme";
import type { ScenarioDefinition } from "@/types/scenario";

interface CyberExplorerShellProps {
  scenarios: readonly ScenarioDefinition[];
}

export function CyberExplorerShell({ scenarios }: CyberExplorerShellProps) {
  const { locale, setLocale } = useLocale();
  const localizedScenarios = useMemo(
    () => localizeScenarios(scenarios, locale),
    [scenarios, locale]
  );
  const scenariosMap = useMemo(
    () => Object.fromEntries(localizedScenarios.map((s) => [s.id, s])),
    [localizedScenarios]
  );

  const {
    state,
    scenario,
    branch,
    visibleEvents,
    activeEvent,
    inspectedEvent,
    progressMap,
    selectScenario,
    setMode,
    setView,
    setSpeed,
    togglePlay,
    stepForward,
    jumpToStep,
    reset,
    inspectEvent,
  } = usePlayback(scenariosMap, scenarios[0]?.id ?? "ssrf-imds");

  const { theme, setTheme, toggleTheme } = useTheme();
  const t = UI_TEXT[locale];
  const [isListOpen, setIsListOpen] = useState(true);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [mobileTab, setMobileTab] = useState<"details" | "traffic">("details");
  const [isFocusMode, setIsFocusMode] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  const handleToggleList = () => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(min-width: 1280px)").matches
    ) {
      setIsListOpen((v) => !v);
    } else {
      setMobileDrawerOpen((v) => !v);
    }
  };

  const inspectableEvents = useMemo(
    () => visibleEvents.filter((ev) => Boolean(ev.inspector)),
    [visibleEvents]
  );
  const inspectedIdx = inspectedEvent
    ? inspectableEvents.findIndex((ev) => ev.id === inspectedEvent.id)
    : -1;

  const activeKillChainPhase = state.started
    ? (branch.steps[state.activeStep]?.killChainPhase ?? scenario.primaryPhase)
    : scenario.primaryPhase;

  const stepScenarioBy = (delta: number) => {
    const idx = scenarios.findIndex((s) => s.id === scenario.id);
    if (idx === -1) return;
    const next = scenarios[(idx + delta + scenarios.length) % scenarios.length];
    selectScenario(next.id);
  };

  useKeyboardShortcuts({
    disabled: searchOpen || shortcutsOpen,
    hasInspector: Boolean(inspectedEvent),
    currentSpeed: state.speed,
    onTogglePlay: togglePlay,
    onStepForward: stepForward,
    onPrevStep: () => jumpToStep(state.activeStep - 1),
    onNextStep: () => jumpToStep(state.started ? state.activeStep + 1 : 0),
    onJumpStep: (stepIdx) => jumpToStep(stepIdx),
    onReset: reset,
    onCloseInspector: () => inspectEvent(null),
    onToggleView: () => setView(state.view === "network" ? "sequence" : "network"),
    onToggleMode: () => setMode(state.mode === "attack" ? "defend" : "attack"),
    onToggleFocus: () => setIsFocusMode((v) => !v),
    onToggleList: handleToggleList,
    onToggleTheme: toggleTheme,
    onPrevScenario: () => stepScenarioBy(-1),
    onNextScenario: () => stepScenarioBy(1),
    onOpenSearch: () => setSearchOpen(true),
    onOpenShortcuts: () => setShortcutsOpen(true),
    onChangeSpeed: setSpeed,
  });

  return (
    <div className="flex min-h-dvh w-full flex-col overflow-x-hidden bg-(--bg) text-(--ink) xl:h-dvh xl:w-screen xl:overflow-hidden">
      <Topbar
        activePhase={activeKillChainPhase}
        isMobileDrawerOpen={mobileDrawerOpen}
        isFocusMode={isFocusMode}
        theme={theme}
        locale={locale}
        onOpenSearch={() => setSearchOpen(true)}
        onToggleList={handleToggleList}
        onToggleFocus={() => setIsFocusMode((v) => !v)}
        onOpenShortcuts={() => setShortcutsOpen(true)}
        onSetTheme={setTheme}
        onSetLocale={setLocale}
      />

      <main className="flex-1 min-h-0 p-2 sm:p-3">
        <div
          className="bento-shell-grid flex flex-col gap-2.5 md:grid md:grid-cols-2 md:gap-3"
          data-list={isListOpen ? "open" : "closed"}
          data-focus={isFocusMode ? "on" : "off"}
        >
          {isListOpen && (
            <div className="hidden min-h-0 xl:block xl:row-span-full">
              <ScenarioSidebar
                scenarios={localizedScenarios}
                activeScenarioId={scenario.id}
                activeMode={state.mode}
                activeStep={state.activeStep}
                started={state.started}
                done={state.done}
                activeBranch={branch}
                progressMap={progressMap}
                locale={locale}
                onSelectScenario={selectScenario}
              />
            </div>
          )}

          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label={t.searchLong}
            className="surface-3d flex min-h-11 items-center justify-between gap-2.5 rounded-2xl px-3 py-2 text-left transition-colors hover:border-(--active) md:col-span-2 xl:hidden"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                aria-hidden="true"
                className="btn-3d grid h-7 w-7 shrink-0 place-items-center rounded-xl text-(--active)"
              >
                <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none">
                  <circle cx="8.5" cy="8.5" r="5" stroke="currentColor" strokeWidth="1.9" />
                  <path d="M12.5 12.5L16.5 16.5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
                </svg>
              </span>
              <span className="truncate text-xs font-medium text-(--ink-muted)">
                {t.searchPlaceholder}
              </span>
            </div>
            <span className="btn-3d shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold text-(--active)">
              {t.searchBtn}
            </span>
          </button>

          <StageSection
            sceneKey={`${scenario.id}-${state.mode}`}
            view={state.view}
            mode={state.mode}
            speed={state.speed}
            playing={state.playing}
            started={state.started}
            done={state.done}
            activeStep={state.activeStep}
            branch={branch}
            visibleEvents={visibleEvents}
            activeEvent={activeEvent}
            inspectedEvent={inspectedEvent}
            inspectedIdx={inspectedIdx}
            inspectableEvents={inspectableEvents}
            locale={locale}
            onSetView={setView}
            onSetMode={setMode}
            onSetSpeed={setSpeed}
            onPrevStep={() => jumpToStep(state.activeStep - 1)}
            onTogglePlay={togglePlay}
            onStepForward={stepForward}
            onReset={reset}
            onInspectEvent={inspectEvent}
          />

          <div
            role="tablist"
            aria-label="Panel"
            className="surface-3d grid grid-cols-2 gap-1.5 rounded-2xl p-1 md:hidden"
          >
            {(["details", "traffic"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={mobileTab === tab}
                onClick={() => setMobileTab(tab)}
                className={`min-h-10 rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                  mobileTab === tab ? "btn-3d-accent text-white" : "text-(--ink-soft)"
                }`}
              >
                {tab === "details" ? t.tabDetails : `${t.tabTraffic} (${visibleEvents.length})`}
              </button>
            ))}
          </div>

          {!isFocusMode && (
            <div
              className={`${
                mobileTab === "details" ? "block" : "hidden"
              } min-h-72 md:block md:h-85 xl:h-auto xl:min-h-0`}
            >
              <OverviewPanel
                scenario={scenario}
                branch={branch}
                mode={state.mode}
                started={state.started}
                done={state.done}
                activeStep={state.activeStep}
                locale={locale}
                onBackToOverview={reset}
                onSwitchMode={setMode}
              />
            </div>
          )}

          {!isFocusMode && (
            <div
              className={`${
                mobileTab === "traffic" ? "block" : "hidden"
              } min-h-72 md:block md:h-85 xl:h-auto xl:min-h-0 ${
                isListOpen ? "xl:col-start-2 xl:col-end-4" : "xl:col-start-1 xl:col-end-3"
              }`}
            >
              <TrafficLogTable
                visibleEvents={visibleEvents}
                inspectedEventId={state.inspectedEventId}
                locale={locale}
                onInspectEvent={inspectEvent}
              />
            </div>
          )}
        </div>
      </main>

      <MobileScenarioDrawer
        open={mobileDrawerOpen}
        scenarios={localizedScenarios}
        activeScenarioId={scenario.id}
        activeMode={state.mode}
        activeStep={state.activeStep}
        started={state.started}
        done={state.done}
        activeBranch={branch}
        progressMap={progressMap}
        locale={locale}
        onSelectScenario={selectScenario}
        onClose={() => setMobileDrawerOpen(false)}
      />

      <SearchPalette
        open={searchOpen}
        scenarios={localizedScenarios}
        locale={locale}
        onSelect={(id) => selectScenario(id)}
        onClose={() => setSearchOpen(false)}
      />

      <ShortcutsDialog
        open={shortcutsOpen}
        locale={locale}
        onClose={() => setShortcutsOpen(false)}
      />
    </div>
  );
}
