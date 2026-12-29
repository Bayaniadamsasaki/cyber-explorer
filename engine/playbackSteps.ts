import { PLAYBACK_TIMINGS } from "@/engine/playback";
import type { PlaybackSpeed, StageViewMode, TrafficEvent } from "@/types/scenario";

export function computePlaybackDelayMs(params: {
  view: StageViewMode;
  visibleEventCount: number;
  activeEventIndex: number | null;
  events: TrafficEvent[];
  speed: PlaybackSpeed;
}): number {
  const timing = PLAYBACK_TIMINGS[params.view];
  const isInitialEvent =
    params.visibleEventCount === 0 && params.activeEventIndex === null;

  if (isInitialEvent) {
    return Math.round(650 / params.speed);
  }

  const currentShowing =
    params.activeEventIndex !== null
      ? params.events[params.activeEventIndex]
      : null;
  const upcoming = params.events[params.visibleEventCount];

  const flightBase = currentShowing
    ? currentShowing.quick
      ? timing.quickFlightMs
      : currentShowing.via && currentShowing.via.length > 0
        ? timing.multiHopFlightMs
        : timing.flightMs
    : timing.flightMs;

  let baseTotal = flightBase + timing.dwellMs;
  if (currentShowing && upcoming.stepIndex !== currentShowing.stepIndex) {
    baseTotal += timing.stepPauseMs;
  }
  return Math.round(baseTotal / params.speed);
}
