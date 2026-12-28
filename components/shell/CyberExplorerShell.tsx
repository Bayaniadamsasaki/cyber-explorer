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
import { useKeyboardShortcuts } from "@/hooks/useKeyboardShortcuts";
import { usePlayback } from "@/hooks/usePlayback";
import { useTheme } from "@/hooks/useTheme";
import type { ScenarioDefinition } from "@/types/scenario";

interface CyberExplorerShellProps {
  scenarios: readonly ScenarioDefinition[];
}

export function CyberExplorerShell({ scenarios }: CyberExplorerShellProps) {
  const scenariosMap = useMemo(
    () => Object.fromEntries(scenarios.map((s) => [s.id, s])),
    [scenarios]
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
  const [isListOpen, setIsListOpen] = useState(true);
  const [isFocusMode, setIsFocusMode] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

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
    onToggleList: () => setIsListOpen((v) => !v),
    onToggleTheme: toggleTheme,
    onPrevScenario: () => stepScenarioBy(-1),
    onNextScenario: () => stepScenarioBy(1),
    onOpenSearch: () => setSearchOpen(true),
    onOpenShortcuts: () => setShortcutsOpen(true),
    onChangeSpeed: setSpeed,
  });

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[var(--bg)] text-[var(--ink)]">
      <Topbar
        activePhase={activeKillChainPhase}
        scenarioCount={scenarios.length}
        progressMap={progressMap}
        isListOpen={isListOpen}
        isFocusMode={isFocusMode}
        theme={theme}
        onOpenSearch={() => setSearchOpen(true)}
        onToggleList={() => setIsListOpen((v) => !v)}
        onToggleFocus={() => setIsFocusMode((v) => !v)}
        onOpenShortcuts={() => setShortcutsOpen(true)}
        onSetTheme={setTheme}
      />

      <main className="flex-1 min-h-0 p-3">
        <div
          className="grid h-full min-h-0 gap-3"
          style={{
            gridTemplateColumns: isListOpen
              ? isFocusMode
                ? "340px minmax(0, 1fr)"
                : "340px minmax(0, 1fr) 310px"
              : isFocusMode
                ? "minmax(0, 1fr)"
                : "minmax(0, 1fr) 310px",
            gridTemplateRows: isFocusMode
              ? "minmax(0, 1fr)"
              : "minmax(0, 1fr) 220px",
          }}
        >
          {/* Left Sidebar */}
          {isListOpen && (
            <div className="min-h-0 row-span-full">
              <ScenarioSidebar
                scenarios={scenarios}
                activeScenarioId={scenario.id}
                activeMode={state.mode}
                activeStep={state.activeStep}
                started={state.started}
                done={state.done}
                activeBranch={branch}
                progressMap={progressMap}
                onSelectScenario={selectScenario}
              />
            </div>
          )}

          {/* Center Simulation Stage */}
          <section className="relative min-h-0 overflow-hidden border border-[var(--line-mid)] bg-[var(--panel)]">
            {/* Floating View & Attack/Defend Controls */}
            <div className="absolute left-3 top-3 z-10 flex flex-wrap items-center gap-2">
              <div
                role="tablist"
                aria-label="Tampilan panggung"
                className="flex overflow-hidden rounded-[2px] border border-[var(--line-mid)] bg-[var(--panel)] shadow-sm"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={state.view === "network"}
                  onClick={() => setView("network")}
                  className={`px-3 py-1.5 text-[11px] font-extrabold tracking-wider transition-colors ${
                    state.view === "network"
                      ? "bg-[var(--active)] text-white"
                      : "text-[var(--ink-soft)] hover:text-[var(--ink-strong)]"
                  }`}
                >
                  ◈ JARINGAN
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={state.view === "sequence"}
                  onClick={() => setView("sequence")}
                  className={`px-3 py-1.5 text-[11px] font-extrabold tracking-wider transition-colors ${
                    state.view === "sequence"
                      ? "bg-[var(--active)] text-white"
                      : "text-[var(--ink-soft)] hover:text-[var(--ink-strong)]"
                  }`}
                >
                  ⇅ URUTAN
                </button>
              </div>

              {/* Attack vs Defend Dual-Mode Switcher */}
              <div
                role="group"
                aria-label="Mode simulasi"
                className="flex overflow-hidden rounded-[2px] border border-[var(--line-mid)] bg-[var(--panel)] shadow-sm"
              >
                <button
                  type="button"
                  aria-pressed={state.mode === "attack"}
                  onClick={() => setMode("attack")}
                  className={`px-3 py-1.5 text-[11px] font-extrabold tracking-wider transition-colors ${
                    state.mode === "attack"
                      ? "bg-[var(--red)] text-white"
                      : "text-[var(--ink-soft)] hover:text-[var(--ink-strong)]"
                  }`}
                >
                  ⚔ SERANGAN
                </button>
                <button
                  type="button"
                  aria-pressed={state.mode === "defend"}
                  onClick={() => setMode("defend")}
                  className={`px-3 py-1.5 text-[11px] font-extrabold tracking-wider transition-colors ${
                    state.mode === "defend"
                      ? "bg-[var(--green)] text-white"
                      : "text-[var(--ink-soft)] hover:text-[var(--ink-strong)]"
                  }`}
                >
                  🛡 PERTAHANAN
                </button>
              </div>
            </div>

            {state.view === "network" ? (
              <IsometricStage
                branch={branch}
                activeStep={state.activeStep}
                started={state.started}
                speed={state.speed}
                activeEvent={activeEvent}
              />
            ) : (
              <SequenceStage
                branch={branch}
                visibleEvents={visibleEvents}
                inspectedEventId={state.inspectedEventId}
                onInspectEvent={inspectEvent}
              />
            )}

            {/* Polymorphic Inspector Overlay */}
            {inspectedEvent && (
              <InspectorDrawer
                event={inspectedEvent}
                hasPrev={inspectedIdx > 0}
                hasNext={
                  inspectedIdx !== -1 && inspectedIdx < inspectableEvents.length - 1
                }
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

          {/* Right Overview / Step Details */}
          {!isFocusMode && (
            <div className="min-h-0">
              <OverviewPanel
                scenario={scenario}
                branch={branch}
                mode={state.mode}
                started={state.started}
                done={state.done}
                activeStep={state.activeStep}
                onBackToOverview={reset}
                onSwitchMode={setMode}
              />
            </div>
          )}

          {/* Bottom Traffic & Telemetry Log */}
          {!isFocusMode && (
            <div
              className="min-h-0"
              style={{ gridColumn: isListOpen ? "2 / 4" : "1 / 3" }}
            >
              <TrafficLogTable
                scenario={scenario}
                visibleEvents={visibleEvents}
                totalEvents={branch.events.length}
                playing={state.playing}
                done={state.done}
                speed={state.speed}
                inspectedEventId={state.inspectedEventId}
                onTogglePlay={togglePlay}
                onStepForward={stepForward}
                onPrevStep={() => jumpToStep(state.activeStep - 1)}
                onReset={reset}
                onChangeSpeed={setSpeed}
                onInspectEvent={inspectEvent}
              />
            </div>
          )}
        </div>
      </main>

      <SearchPalette
        open={searchOpen}
        scenarios={scenarios}
        onSelect={(id) => selectScenario(id)}
        onClose={() => setSearchOpen(false)}
      />

      <ShortcutsDialog
        open={shortcutsOpen}
        onClose={() => setShortcutsOpen(false)}
      />
    </div>
  );
}
