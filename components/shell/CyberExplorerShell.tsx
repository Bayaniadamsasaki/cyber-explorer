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
import { PLAYBACK_SPEEDS } from "@/engine/playback";
import { useKeyboardShortcuts } from "@/hooks/useKeyboardShortcuts";
import { usePlayback } from "@/hooks/usePlayback";
import { useTheme } from "@/hooks/useTheme";
import type { PlaybackSpeed, ScenarioDefinition } from "@/types/scenario";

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
                ? "330px minmax(0, 1fr)"
                : "330px minmax(0, 1fr) 310px"
              : isFocusMode
                ? "minmax(0, 1fr)"
                : "minmax(0, 1fr) 310px",
            gridTemplateRows: isFocusMode
              ? "minmax(0, 1fr)"
              : "minmax(0, 1fr) 210px",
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
          <section className="relative min-h-0 overflow-hidden rounded-xl border border-[var(--line-mid)] bg-[var(--panel)] shadow-[var(--shadow-card)]">
            {/* Top-Left View Mode Pills */}
            <div className="absolute left-3.5 top-3.5 z-10 flex items-center rounded-full border border-[var(--line-mid)] bg-[color-mix(in_srgb,var(--panel)_90%,transparent)] p-0.5 backdrop-blur-md shadow-sm">
              <button
                type="button"
                role="tab"
                aria-selected={state.view === "network"}
                onClick={() => setView("network")}
                className={`rounded-full px-3 py-1 text-[11px] font-bold transition-colors ${
                  state.view === "network"
                    ? "bg-[var(--active)] text-white"
                    : "text-[var(--ink-soft)] hover:text-[var(--ink-strong)]"
                }`}
              >
                ◈ Topologi
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={state.view === "sequence"}
                onClick={() => setView("sequence")}
                className={`rounded-full px-3 py-1 text-[11px] font-bold transition-colors ${
                  state.view === "sequence"
                    ? "bg-[var(--active)] text-white"
                    : "text-[var(--ink-soft)] hover:text-[var(--ink-strong)]"
                }`}
              >
                ⇅ Urutan
              </button>
            </div>

            {/* Top-Right Attack vs Defend Switch */}
            <div
              role="group"
              aria-label="Mode simulasi"
              className="absolute right-3.5 top-3.5 z-10 flex items-center rounded-full border border-[var(--line-mid)] bg-[color-mix(in_srgb,var(--panel)_90%,transparent)] p-0.5 backdrop-blur-md shadow-sm"
            >
              <button
                type="button"
                aria-pressed={state.mode === "attack"}
                onClick={() => setMode("attack")}
                className={`rounded-full px-3 py-1 text-[11px] font-bold transition-colors ${
                  state.mode === "attack"
                    ? "bg-[var(--red)] text-white"
                    : "text-[var(--ink-soft)] hover:text-[var(--ink-strong)]"
                }`}
              >
                ⚔ Serangan
              </button>
              <button
                type="button"
                aria-pressed={state.mode === "defend"}
                onClick={() => setMode("defend")}
                className={`rounded-full px-3 py-1 text-[11px] font-bold transition-colors ${
                  state.mode === "defend"
                    ? "bg-[var(--green)] text-white"
                    : "text-[var(--ink-soft)] hover:text-[var(--ink-strong)]"
                }`}
              >
                🛡 Pertahanan
              </button>
            </div>

            {/* Floating Bottom-Center Playback Dock */}
            <div className="absolute bottom-3.5 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-[var(--line-mid)] bg-[color-mix(in_srgb,var(--panel)_88%,transparent)] px-2.5 py-1.5 backdrop-blur-md shadow-lg">
              <select
                aria-label="Kecepatan simulasi"
                value={state.speed}
                onChange={(e) => setSpeed(Number(e.target.value) as PlaybackSpeed)}
                className="font-mono-tech h-7 rounded-full border border-[var(--line-mid)] bg-[var(--panel-alt)] px-2 text-[11px] font-bold text-[var(--ink-strong)] outline-none"
              >
                {PLAYBACK_SPEEDS.map((s) => (
                  <option key={s} value={s}>
                    {s}×
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => jumpToStep(state.activeStep - 1)}
                title="Langkah sebelumnya (←)"
                className="grid h-7 w-7 place-items-center rounded-full border border-[var(--line-mid)] bg-[var(--panel-alt)] text-xs font-bold text-[var(--ink-strong)] hover:border-[var(--active)]"
              >
                ‹
              </button>

              <button
                type="button"
                onClick={togglePlay}
                title="Mulai / Jeda (Spasi)"
                className="h-7 min-w-[86px] rounded-full bg-[var(--active)] px-3.5 text-[11px] font-bold text-white transition-opacity hover:opacity-90"
              >
                {state.playing ? "❚❚ Jeda" : state.done ? "▶ Ulangi" : "▶ Mulai"}
              </button>

              <button
                type="button"
                onClick={stepForward}
                disabled={visibleEvents.length >= branch.events.length}
                title="Maju satu event (S)"
                className="h-7 rounded-full border border-[var(--line-mid)] bg-[var(--panel-alt)] px-3 text-[11px] font-bold text-[var(--ink-strong)] hover:border-[var(--active)] disabled:opacity-40"
              >
                Langkah
              </button>

              <button
                type="button"
                onClick={reset}
                title="Reset simulasi (Esc)"
                className="grid h-7 w-7 place-items-center rounded-full border border-[var(--line-mid)] bg-[var(--panel-alt)] text-xs font-bold text-[var(--ink-soft)] hover:border-[var(--active)] hover:text-[var(--ink-strong)]"
              >
                ↻
              </button>
            </div>

            {state.view === "network" ? (
              <IsometricStage
                branch={branch}
                activeStep={state.activeStep}
                started={state.started}
                done={state.done}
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

          {/* Right Intelligence / Details */}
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

          {/* Bottom Telemetry Log */}
          {!isFocusMode && (
            <div
              className="min-h-0"
              style={{ gridColumn: isListOpen ? "2 / 4" : "1 / 3" }}
            >
              <TrafficLogTable
                scenario={scenario}
                visibleEvents={visibleEvents}
                inspectedEventId={state.inspectedEventId}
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
