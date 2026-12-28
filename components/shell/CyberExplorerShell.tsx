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
        scenarioCount={scenarios.length}
        progressMap={progressMap}
        isListOpen={mobileDrawerOpen || isListOpen}
        isFocusMode={isFocusMode}
        theme={theme}
        onOpenSearch={() => setSearchOpen(true)}
        onToggleList={handleToggleList}
        onToggleFocus={() => setIsFocusMode((v) => !v)}
        onOpenShortcuts={() => setShortcutsOpen(true)}
        onSetTheme={setTheme}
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

          {/* Mobile Active Scenario Quick Switcher (< md) */}
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(true)}
            className="flex min-h-11 items-center justify-between gap-2 rounded-xl border border-(--line-mid) bg-(--panel) px-3.5 py-2 text-left shadow-(--shadow-card) md:hidden"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span
                  className={`h-2 w-2 shrink-0 rounded-full ${
                    state.mode === "attack" ? "bg-(--red)" : "bg-(--green)"
                  }`}
                />
                <span className="truncate text-xs font-bold text-(--ink-strong)">
                  {scenario.name}
                </span>
              </div>
              <div className="mt-0.5 truncate text-[10px] text-(--ink-soft)">
                {state.started
                  ? `Langkah ${state.activeStep + 1}/${branch.steps.length} · ${
                      branch.steps[state.activeStep]?.title ?? ""
                    }`
                  : scenario.subtitle}
              </div>
            </div>
            <span className="shrink-0 rounded-full border border-(--line-mid) bg-(--panel-alt) px-2.5 py-1 text-[10px] font-bold text-(--active)">
              Ganti ▾
            </span>
          </button>

          {/* Simulation Stage */}
          <section className="relative flex h-[54dvh] min-h-85 flex-col overflow-hidden rounded-xl border border-(--line-mid) bg-(--panel) shadow-(--shadow-card) md:col-span-2 md:block md:h-115 xl:col-span-1 xl:h-auto xl:min-h-0">
            {/* Stage View & Mode Controls (bar on phone, floating corner pills on md+/desktop) */}
            <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-(--line-soft) bg-(--panel-alt) px-2.5 py-2 md:pointer-events-none md:absolute md:inset-x-3.5 md:top-3.5 md:z-10 md:border-none md:bg-transparent md:p-0">
              {/* View Mode Pills */}
              <div
                role="tablist"
                aria-label="Tampilan simulasi"
                className="pointer-events-auto flex items-center rounded-full border border-(--line-mid) bg-[color-mix(in_srgb,var(--panel)_92%,transparent)] p-0.5 backdrop-blur-md shadow-sm"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={state.view === "network"}
                  onClick={() => setView("network")}
                  className={`min-h-8 rounded-full px-2.5 py-1 text-[11px] font-bold transition-colors md:min-h-0 md:px-3 ${
                    state.view === "network"
                      ? "bg-(--active) text-white"
                      : "text-(--ink-soft) hover:text-(--ink-strong)"
                  }`}
                >
                  ◈ Topologi
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={state.view === "sequence"}
                  onClick={() => setView("sequence")}
                  className={`min-h-8 rounded-full px-2.5 py-1 text-[11px] font-bold transition-colors md:min-h-0 md:px-3 ${
                    state.view === "sequence"
                      ? "bg-(--active) text-white"
                      : "text-(--ink-soft) hover:text-(--ink-strong)"
                  }`}
                >
                  ⇅ Urutan
                </button>
              </div>

              {/* Attack vs Defend Switch */}
              <div
                role="group"
                aria-label="Mode simulasi"
                className="pointer-events-auto flex items-center rounded-full border border-(--line-mid) bg-[color-mix(in_srgb,var(--panel)_92%,transparent)] p-0.5 backdrop-blur-md shadow-sm"
              >
                <button
                  type="button"
                  aria-pressed={state.mode === "attack"}
                  onClick={() => setMode("attack")}
                  className={`min-h-8 rounded-full px-2.5 py-1 text-[11px] font-bold transition-colors md:min-h-0 md:px-3 ${
                    state.mode === "attack"
                      ? "bg-(--red) text-white"
                      : "text-(--ink-soft) hover:text-(--ink-strong)"
                  }`}
                >
                  ⚔ Serangan
                </button>
                <button
                  type="button"
                  aria-pressed={state.mode === "defend"}
                  onClick={() => setMode("defend")}
                  className={`min-h-8 rounded-full px-2.5 py-1 text-[11px] font-bold transition-colors md:min-h-0 md:px-3 ${
                    state.mode === "defend"
                      ? "bg-(--green) text-white"
                      : "text-(--ink-soft) hover:text-(--ink-strong)"
                  }`}
                >
                  🛡 Pertahanan
                </button>
              </div>
            </div>

            <div className="flex-1 min-h-0 w-full md:h-full">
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
            </div>

            {/* Playback Dock (docked bar on phone, floating center pill on md+/desktop) */}
            <div className="flex shrink-0 items-center justify-center gap-1.5 border-t border-(--line-soft) bg-(--panel-alt) px-2 py-2 md:absolute md:bottom-3.5 md:left-1/2 md:z-10 md:-translate-x-1/2 md:rounded-full md:border md:border-(--line-mid) md:bg-[color-mix(in_srgb,var(--panel)_88%,transparent)] md:px-2.5 md:py-1.5 md:backdrop-blur-md md:shadow-lg">
              <select
                aria-label="Kecepatan simulasi"
                value={state.speed}
                onChange={(e) => setSpeed(Number(e.target.value) as PlaybackSpeed)}
                className="font-mono-tech h-9 rounded-full border border-(--line-mid) bg-(--panel) px-2.5 text-[11px] font-bold text-(--ink-strong) outline-none md:h-7 md:bg-(--panel-alt) md:px-2"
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
                className="grid h-9 w-9 place-items-center rounded-full border border-(--line-mid) bg-(--panel) text-xs font-bold text-(--ink-strong) hover:border-(--active) md:h-7 md:w-7 md:bg-(--panel-alt)"
              >
                ‹
              </button>

              <button
                type="button"
                onClick={togglePlay}
                title="Mulai / Jeda (Spasi)"
                className="h-9 min-w-23 rounded-full bg-(--active) px-4 text-xs font-bold text-white transition-opacity hover:opacity-90 md:h-7 md:min-w-21.5 md:px-3.5 md:text-[11px]"
              >
                {state.playing ? "❚❚ Jeda" : state.done ? "▶ Ulangi" : "▶ Mulai"}
              </button>

              <button
                type="button"
                onClick={stepForward}
                disabled={visibleEvents.length >= branch.events.length}
                title="Maju satu event (S)"
                className="h-9 rounded-full border border-(--line-mid) bg-(--panel) px-3.5 text-xs font-bold text-(--ink-strong) hover:border-(--active) disabled:opacity-40 md:h-7 md:bg-(--panel-alt) md:px-3 md:text-[11px]"
              >
                Langkah
              </button>

              <button
                type="button"
                onClick={reset}
                title="Reset simulasi (Esc)"
                className="grid h-9 w-9 place-items-center rounded-full border border-(--line-mid) bg-(--panel) text-xs font-bold text-(--ink-soft) hover:border-(--active) hover:text-(--ink-strong) md:h-7 md:w-7 md:bg-(--panel-alt)"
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
            aria-label="Panel informasi"
            className="grid grid-cols-2 gap-1.5 rounded-xl border border-(--line-mid) bg-(--panel) p-1 shadow-(--shadow-card) md:hidden"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mobileTab === "details"}
              onClick={() => setMobileTab("details")}
              className={`min-h-10 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                mobileTab === "details"
                  ? "bg-(--active) text-white"
                  : "text-(--ink-soft)"
              }`}
            >
              Ringkasan &amp; Langkah
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mobileTab === "traffic"}
              onClick={() => setMobileTab("traffic")}
              className={`min-h-10 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                mobileTab === "traffic"
                  ? "bg-(--active) text-white"
                  : "text-(--ink-soft)"
              }`}
            >
              Aliran Trafik ({visibleEvents.length})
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
                scenario={scenario}
                visibleEvents={visibleEvents}
                inspectedEventId={state.inspectedEventId}
                onInspectEvent={inspectEvent}
              />
            </div>
          )}
        </div>
      </main>

      {/* Slide-over Scenario Drawer for Mobile & Tablet (< xl) */}
      {mobileDrawerOpen && (
        <div
          className="fixed inset-0 z-40 flex bg-black/55 backdrop-blur-xs xl:hidden"
          onClick={() => setMobileDrawerOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Daftar skenario keamanan"
        >
          <div
            className="h-dvh w-[min(350px,90vw)] p-2 sm:p-3"
            onClick={(e) => e.stopPropagation()}
          >
            <ScenarioSidebar
              scenarios={scenarios}
              activeScenarioId={scenario.id}
              activeMode={state.mode}
              activeStep={state.activeStep}
              started={state.started}
              done={state.done}
              activeBranch={branch}
              progressMap={progressMap}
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
