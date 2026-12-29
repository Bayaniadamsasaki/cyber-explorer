"use client";

import { InspectorDrawer } from "@/components/inspector/InspectorDrawer";
import { PlaybackDock } from "@/components/shell/PlaybackDock";
import { StageToolbar } from "@/components/shell/StageToolbar";
import { IsometricStage } from "@/components/stage/IsometricStage";
import { SequenceStage } from "@/components/stage/SequenceStage";
import type { LocaleMode } from "@/engine/storage";
import type {
  PlaybackSpeed,
  ScenarioBranch,
  ScenarioMode,
  StageViewMode,
  TrafficEvent,
} from "@/types/scenario";

interface StageSectionProps {
  sceneKey: string;
  view: StageViewMode;
  mode: ScenarioMode;
  speed: PlaybackSpeed;
  playing: boolean;
  started: boolean;
  done: boolean;
  activeStep: number;
  branch: ScenarioBranch;
  visibleEvents: TrafficEvent[];
  activeEvent: TrafficEvent | null;
  inspectedEvent: TrafficEvent | null;
  inspectedIdx: number;
  inspectableEvents: TrafficEvent[];
  locale: LocaleMode;
  onSetView: (v: StageViewMode) => void;
  onSetMode: (m: ScenarioMode) => void;
  onSetSpeed: (s: PlaybackSpeed) => void;
  onPrevStep: () => void;
  onTogglePlay: () => void;
  onStepForward: () => void;
  onReset: () => void;
  onInspectEvent: (id: string | null) => void;
}

export function StageSection({
  sceneKey,
  view,
  mode,
  speed,
  playing,
  started,
  done,
  activeStep,
  branch,
  visibleEvents,
  activeEvent,
  inspectedEvent,
  inspectedIdx,
  inspectableEvents,
  locale,
  onSetView,
  onSetMode,
  onSetSpeed,
  onPrevStep,
  onTogglePlay,
  onStepForward,
  onReset,
  onInspectEvent,
}: StageSectionProps) {
  return (
    <section className="surface-3d relative flex h-[54dvh] min-h-85 flex-col overflow-hidden rounded-2xl md:col-span-2 md:block md:h-115 xl:col-span-1 xl:h-auto xl:min-h-0">
      <StageToolbar
        view={view}
        mode={mode}
        locale={locale}
        onSetView={onSetView}
        onSetMode={onSetMode}
      />

      <div className="flex-1 min-h-0 w-full md:h-full">
        {view === "network" ? (
          <IsometricStage
            sceneKey={sceneKey}
            branch={branch}
            activeStep={activeStep}
            started={started}
            done={done}
            speed={speed}
            activeEvent={activeEvent}
            locale={locale}
          />
        ) : (
          <SequenceStage
            branch={branch}
            visibleEvents={visibleEvents}
            inspectedEventId={inspectedEvent?.id ?? null}
            locale={locale}
            onInspectEvent={(id) => onInspectEvent(id)}
          />
        )}
      </div>

      <PlaybackDock
        speed={speed}
        playing={playing}
        done={done}
        activeStep={activeStep}
        canStepForward={visibleEvents.length < branch.events.length}
        locale={locale}
        onSetSpeed={onSetSpeed}
        onPrevStep={onPrevStep}
        onTogglePlay={onTogglePlay}
        onStepForward={onStepForward}
        onReset={onReset}
      />

      {inspectedEvent && (
        <InspectorDrawer
          event={inspectedEvent}
          hasPrev={inspectedIdx > 0}
          hasNext={inspectedIdx !== -1 && inspectedIdx < inspectableEvents.length - 1}
          locale={locale}
          onPrev={() =>
            inspectedIdx > 0 && onInspectEvent(inspectableEvents[inspectedIdx - 1].id)
          }
          onNext={() =>
            inspectedIdx < inspectableEvents.length - 1 &&
            onInspectEvent(inspectableEvents[inspectedIdx + 1].id)
          }
          onClose={() => onInspectEvent(null)}
        />
      )}
    </section>
  );
}
