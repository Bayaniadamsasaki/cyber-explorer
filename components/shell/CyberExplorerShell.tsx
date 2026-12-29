"use client";

import { useMemo, useState } from "react";
import { ShortcutsDialog } from "@/components/dialogs/ShortcutsDialog";
import { SearchPalette } from "@/components/dialogs/SearchPalette";
import { InspectorDrawer } from "@/components/inspector/InspectorDrawer";
import { OverviewPanel } from "@/components/panels/OverviewPanel";
import { TrafficLogTable } from "@/components/panels/TrafficLogTable";
import { ScenarioSidebar } from "@/components/sidebar/ScenarioSidebar";
import { IsometricStage } from "@/components/stage/IsometricStage";
import { SequenceStage } from "@/components/stage/SequenceStage";
import { Topbar } from "@/components/topbar/Topbar";
import { localizeScenarios } from "@/engine/localizeScenario";
import { PLAYBACK_SPEEDS } from "@/engine/playback";
import { UI_TEXT } from "@/engine/i18n";
import { useKeyboardShortcuts } from "@/hooks/useKeyboardShortcuts";
import { useLocale } from "@/hooks/useLocale";
import { usePlayback } from "@/hooks/usePlayback";
import { useTheme } from "@/hooks/useTheme";
import type { PlaybackSpeed, ScenarioDefinition } from "@/types/scenario";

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
          {/* Desktop Left Sidebar */}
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

          {/* Mobile & Tablet Search Bar (< xl) */}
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
                  <path
                    d="M12.5 12.5L16.5 16.5"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                  />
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

          {/* Simulation Stage */}
          <section className="surface-3d relative flex h-[54dvh] min-h-85 flex-col overflow-hidden rounded-2xl md:col-span-2 md:block md:h-115 xl:col-span-1 xl:h-auto xl:min-h-0">
            {/* Stage View & Mode Controls (single bar on phone, floating 3D corner pills on md+/desktop) */}
            <div className="flex items-center justify-between gap-1 border-b border-(--line-soft) bg-(--panel-alt) px-2 py-1.5 sm:px-2.5 sm:py-2 md:pointer-events-none md:absolute md:inset-x-3.5 md:top-3.5 md:z-10 md:border-none md:bg-transparent md:p-0">
              {/* View Mode Pills */}
              <div
                role="tablist"
                aria-label={t.simViewLabel}
                className="surface-3d-floating pointer-events-auto flex items-center gap-0.5 rounded-full p-0.5 sm:p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={state.view === "network"}
                  onClick={() => setView("network")}
                  className={`min-h-8 rounded-full px-2 py-1 text-[10.5px] font-bold transition-all sm:px-2.5 sm:text-[11px] md:min-h-0 md:px-3 ${
                    state.view === "network"
                      ? "btn-3d-accent text-white"
                      : "text-(--ink-soft) hover:text-(--ink-strong)"
                  }`}
                >
                  {t.topologyView}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={state.view === "sequence"}
                  onClick={() => setView("sequence")}
                  className={`min-h-8 rounded-full px-2 py-1 text-[10.5px] font-bold transition-all sm:px-2.5 sm:text-[11px] md:min-h-0 md:px-3 ${
                    state.view === "sequence"
                      ? "btn-3d-accent text-white"
                      : "text-(--ink-soft) hover:text-(--ink-strong)"
                  }`}
                >
                  {t.sequenceView}
                </button>
              </div>

              {/* Attack vs Defend Switch */}
              <div
                role="group"
                aria-label="Mode"
                className="surface-3d-floating pointer-events-auto flex items-center gap-0.5 rounded-full p-0.5 sm:p-1"
              >
                <button
                  type="button"
                  aria-pressed={state.mode === "attack"}
                  onClick={() => setMode("attack")}
                  className={`min-h-8 rounded-full px-2 py-1 text-[10.5px] font-bold transition-all sm:px-2.5 sm:text-[11px] md:min-h-0 md:px-3 ${
                    state.mode === "attack"
                      ? "btn-3d-red text-white"
                      : "text-(--ink-soft) hover:text-(--ink-strong)"
                  }`}
                >
                  {t.attackMode}
                </button>
                <button
                  type="button"
                  aria-pressed={state.mode === "defend"}
                  onClick={() => setMode("defend")}
                  className={`min-h-8 rounded-full px-2 py-1 text-[10.5px] font-bold transition-all sm:px-2.5 sm:text-[11px] md:min-h-0 md:px-3 ${
                    state.mode === "defend"
                      ? "btn-3d-green text-white"
                      : "text-(--ink-soft) hover:text-(--ink-strong)"
                  }`}
                >
                  {t.defendMode}
                </button>
              </div>
            </div>

            <div className="flex-1 min-h-0 w-full md:h-full">
              {state.view === "network" ? (
                <IsometricStage
                  sceneKey={`${scenario.id}-${state.mode}`}
                  branch={branch}
                  activeStep={state.activeStep}
                  started={state.started}
                  done={state.done}
                  speed={state.speed}
                  activeEvent={activeEvent}
                  locale={locale}
                />
              ) : (
                <SequenceStage
                  branch={branch}
                  visibleEvents={visibleEvents}
                  inspectedEventId={state.inspectedEventId}
                  locale={locale}
                  onInspectEvent={inspectEvent}
                />
              )}
            </div>

            {/* Playback Dock (docked bar on phone, floating 3D pill on md+/desktop) */}
            <div className="flex shrink-0 items-center justify-center gap-2 border-t border-(--line-soft) bg-(--panel-alt) px-2 py-2 md:surface-3d-floating md:absolute md:bottom-4 md:left-1/2 md:z-10 md:-translate-x-1/2 md:rounded-full md:px-3 md:py-1.5">
              <div className="relative inline-flex items-center">
                <select
                  aria-label={t.speedLabel}
                  value={state.speed}
                  onChange={(e) => setSpeed(Number(e.target.value) as PlaybackSpeed)}
                  className="btn-3d font-mono-tech h-9 cursor-pointer appearance-none rounded-full pl-3 pr-6.5 text-[11px] font-bold leading-none text-(--ink-strong) outline-none md:h-7 md:pl-2.5 md:pr-6"
                >
                  {PLAYBACK_SPEEDS.map((s) => (
                    <option
                      key={s}
                      value={s}
                      className="bg-(--panel) text-(--ink-strong)"
                    >
                      {s}×
                    </option>
                  ))}
                </select>
                <svg
                  viewBox="0 0 12 12"
                  fill="none"
                  aria-hidden="true"
                  className="pointer-events-none absolute right-2.5 top-1/2 h-2.5 w-2.5 -translate-y-1/2 text-(--ink-muted) md:right-2"
                >
                  <path
                    d="M2.5 4.25L6 7.75L9.5 4.25"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>

              <button
                type="button"
                onClick={() => jumpToStep(state.activeStep - 1)}
                title={t.prevStepTitle}
                className="btn-3d grid h-9 w-9 place-items-center rounded-full text-xs font-bold text-(--ink-strong) md:h-7 md:w-7"
              >
                ‹
              </button>

              <button
                type="button"
                onClick={togglePlay}
                title={t.playPauseTitle}
                className="btn-3d-accent h-9 min-w-23 rounded-full px-4 text-xs font-bold text-white md:h-7 md:min-w-21.5 md:px-3.5 md:text-[11px]"
              >
                {state.playing ? t.pause : state.done ? t.replay : t.play}
              </button>

              <button
                type="button"
                onClick={stepForward}
                disabled={visibleEvents.length >= branch.events.length}
                title={t.stepForwardTitle}
                className="btn-3d h-9 rounded-full px-3.5 text-xs font-bold text-(--ink-strong) disabled:opacity-40 md:h-7 md:px-3 md:text-[11px]"
              >
                {t.stepBtn}
              </button>

              <button
                type="button"
                onClick={reset}
                title={t.resetTitle}
                className="btn-3d grid h-9 w-9 place-items-center rounded-full text-xs font-bold text-(--ink-soft) hover:text-(--ink-strong) md:h-7 md:w-7"
              >
                ↻
              </button>
            </div>

            {/* Polymorphic Inspector Overlay */}
            {inspectedEvent && (
              <InspectorDrawer
                event={inspectedEvent}
                hasPrev={inspectedIdx > 0}
                hasNext={
                  inspectedIdx !== -1 && inspectedIdx < inspectableEvents.length - 1
                }
                locale={locale}
                onPrev={() =>
                  inspectedIdx > 0 &&
                  inspectEvent(inspectableEvents[inspectedIdx - 1].id)
                }
                onNext={() =>
                  inspectedIdx < inspectableEvents.length - 1 &&
                  inspectEvent(inspectableEvents[inspectedIdx + 1].id)
                }
                onClose={() => inspectEvent(null)}
              />
            )}
          </section>

          {/* Mobile Panel Switcher (< md) */}
          <div
            role="tablist"
            aria-label="Panel"
            className="surface-3d grid grid-cols-2 gap-1.5 rounded-2xl p-1 md:hidden"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mobileTab === "details"}
              onClick={() => setMobileTab("details")}
              className={`min-h-10 rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                mobileTab === "details"
                  ? "btn-3d-accent text-white"
                  : "text-(--ink-soft)"
              }`}
            >
              {t.tabDetails}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mobileTab === "traffic"}
              onClick={() => setMobileTab("traffic")}
              className={`min-h-10 rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                mobileTab === "traffic"
                  ? "btn-3d-accent text-white"
                  : "text-(--ink-soft)"
              }`}
            >
              {t.tabTraffic} ({visibleEvents.length})
            </button>
          </div>

          {/* Right Intelligence / Details (Tablet left-bottom, Desktop right column) */}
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

          {/* Bottom Telemetry Log (Tablet right-bottom, Desktop bottom spanning log) */}
          {!isFocusMode && (
            <div
              className={`${
                mobileTab === "traffic" ? "block" : "hidden"
              } min-h-72 md:block md:h-85 xl:h-auto xl:min-h-0 ${
                isListOpen
                  ? "xl:col-start-2 xl:col-end-4"
                  : "xl:col-start-1 xl:col-end-3"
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

      {/* Slide-over Scenario Drawer for Mobile & Tablet (< xl) */}
      {mobileDrawerOpen && (
        <div
          className="fixed inset-0 z-40 flex justify-center bg-black/55 backdrop-blur-xs md:justify-start xl:hidden"
          onClick={() => setMobileDrawerOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label={t.sidebarTitle}
        >
          <div
            className="h-dvh w-full max-w-105 p-2.5 pb-4 sm:p-3 sm:pb-4 md:w-90 md:max-w-none"
            onClick={(e) => e.stopPropagation()}
          >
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
              onSelectScenario={(id, stepIndex) => {
                selectScenario(id, stepIndex);
                setMobileDrawerOpen(false);
              }}
              onCloseDrawer={() => setMobileDrawerOpen(false)}
            />
          </div>
        </div>
      )}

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
