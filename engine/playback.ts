import type {
  PlaybackSpeed,
  ScenarioBranch,
  ScenarioMode,
  StageViewMode,
} from "@/types/scenario";

export const PLAYBACK_SPEEDS: readonly PlaybackSpeed[] = [0.5, 1, 1.5, 2];

export const PLAYBACK_TIMINGS: Record<
  StageViewMode,
  {
    flightMs: number;
    multiHopFlightMs: number;
    quickFlightMs: number;
    dwellMs: number;
    stepPauseMs: number;
    cameraMs: number;
  }
> = {
  network: {
    flightMs: 2600,
    multiHopFlightMs: 3400,
    quickFlightMs: 1200,
    dwellMs: 1050,
    stepPauseMs: 1100,
    cameraMs: 760,
  },
  sequence: {
    flightMs: 650,
    multiHopFlightMs: 650,
    quickFlightMs: 320,
    dwellMs: 250,
    stepPauseMs: 500,
    cameraMs: 450,
  },
};

export interface PlaybackState {
  scenarioId: string;
  mode: ScenarioMode;
  view: StageViewMode;
  speed: PlaybackSpeed;
  started: boolean;
  playing: boolean;
  done: boolean;
  activeStep: number;
  visibleEventCount: number;
  activeEventIndex: number | null;
  inspectedEventId: string | null;
}

export function createInitialPlaybackState(
  scenarioId: string,
  mode: ScenarioMode = "attack",
  view: StageViewMode = "network",
  speed: PlaybackSpeed = 1
): PlaybackState {
  return {
    scenarioId,
    mode,
    view,
    speed,
    started: false,
    playing: false,
    done: false,
    activeStep: 0,
    visibleEventCount: 0,
    activeEventIndex: null,
    inspectedEventId: null,
  };
}

export function getStepFirstEventIndex(
  branch: ScenarioBranch,
  stepIndex: number
): number {
  const idx = branch.events.findIndex((ev) => ev.stepIndex >= stepIndex);
  return idx === -1 ? branch.events.length : idx;
}

export function getStepLastEventIndex(
  branch: ScenarioBranch,
  stepIndex: number
): number {
  let last = -1;
  branch.events.forEach((ev, idx) => {
    if (ev.stepIndex <= stepIndex) last = idx;
  });
  return last;
}
