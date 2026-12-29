"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  createInitialPlaybackState,
  getStepFirstEventIndex,
  getStepLastEventIndex,
  type PlaybackState,
} from "@/engine/playback";
import { computePlaybackDelayMs } from "@/engine/playbackSteps";
import { usePlaybackStorage } from "@/hooks/usePlaybackStorage";
import type {
  ScenarioDefinition,
  ScenarioMode,
  StageViewMode,
} from "@/types/scenario";

export function usePlayback(
  scenariosMap: Record<string, ScenarioDefinition>,
  defaultScenarioId: string
) {
  const [state, setState] = useState<PlaybackState>(() =>
    createInitialPlaybackState(defaultScenarioId)
  );
  const { progressMap, speed, markVisited, setSpeed } = usePlaybackStorage();
  const timerRef = useRef<number | null>(null);

  const scenario = scenariosMap[state.scenarioId] ?? Object.values(scenariosMap)[0];
  const branch = scenario.branches[state.mode];

  const clearScheduled = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const advanceOneEvent = useCallback(() => {
    let recorded: { id: string; step: number; mode: ScenarioMode; done: boolean } | null = null;
    setState((prev) => {
      const sc = scenariosMap[prev.scenarioId];
      if (!sc) return prev;
      const br = sc.branches[prev.mode];
      const nextIndex = prev.visibleEventCount;

      if (nextIndex >= br.events.length) {
        return { ...prev, playing: false, done: true, activeEventIndex: null };
      }

      const ev = br.events[nextIndex];
      const newCount = nextIndex + 1;
      const isDone = newCount >= br.events.length;
      recorded = { id: prev.scenarioId, step: ev.stepIndex, mode: prev.mode, done: isDone };

      return {
        ...prev,
        started: true,
        activeStep: ev.stepIndex,
        visibleEventCount: newCount,
        activeEventIndex: nextIndex,
        done: isDone,
        playing: isDone ? false : prev.playing,
      };
    });

    if (recorded) {
      const rec = recorded as { id: string; step: number; mode: ScenarioMode; done: boolean };
      markVisited(rec.id, rec.step, rec.mode, rec.done);
    }
  }, [scenariosMap, markVisited]);

  useEffect(() => {
    clearScheduled();
    if (!state.playing) return;
    if (state.visibleEventCount >= branch.events.length) return;

    const delayMs = computePlaybackDelayMs({
      view: state.view,
      visibleEventCount: state.visibleEventCount,
      activeEventIndex: state.activeEventIndex,
      events: branch.events,
      speed,
    });

    timerRef.current = window.setTimeout(() => {
      advanceOneEvent();
    }, delayMs);

    return clearScheduled;
  }, [
    state.playing,
    state.visibleEventCount,
    state.activeEventIndex,
    state.view,
    speed,
    branch.events,
    advanceOneEvent,
    clearScheduled,
  ]);

  const selectScenario = useCallback(
    (scenarioId: string, stepIndex?: number) => {
      clearScheduled();
      setState((prev) => {
        const sc = scenariosMap[scenarioId];
        if (!sc) return prev;
        const br = sc.branches[prev.mode];
        if (stepIndex === undefined) {
          return createInitialPlaybackState(scenarioId, prev.mode, prev.view, speed);
        }
        const firstIdx = getStepFirstEventIndex(br, stepIndex);
        return {
          ...createInitialPlaybackState(scenarioId, prev.mode, prev.view, speed),
          started: true,
          playing: true,
          activeStep: stepIndex,
          visibleEventCount: firstIdx,
          activeEventIndex: null,
        };
      });
    },
    [clearScheduled, scenariosMap, speed]
  );

  const setMode = useCallback(
    (mode: ScenarioMode) => {
      clearScheduled();
      setState((prev) => {
        if (prev.mode === mode) return prev;
        return createInitialPlaybackState(prev.scenarioId, mode, prev.view, speed);
      });
    },
    [clearScheduled, speed]
  );

  const setView = useCallback((view: StageViewMode) => {
    setState((prev) => ({ ...prev, view }));
  }, []);

  const togglePlay = useCallback(() => {
    setState((prev) => {
      const sc = scenariosMap[prev.scenarioId];
      const br = sc.branches[prev.mode];
      if (prev.done || prev.visibleEventCount >= br.events.length) {
        return {
          ...prev,
          started: true,
          playing: true,
          done: false,
          activeStep: 0,
          visibleEventCount: 0,
          activeEventIndex: null,
          inspectedEventId: null,
        };
      }
      return { ...prev, started: true, playing: !prev.playing };
    });
  }, [scenariosMap]);

  const stepForward = useCallback(() => {
    clearScheduled();
    let recorded: { id: string; step: number; mode: ScenarioMode; done: boolean } | null = null;
    setState((prev) => {
      const sc = scenariosMap[prev.scenarioId];
      const br = sc.branches[prev.mode];
      if (prev.visibleEventCount >= br.events.length) {
        return { ...prev, playing: false, done: true };
      }
      const nextIdx = prev.visibleEventCount;
      const ev = br.events[nextIdx];
      const newCount = nextIdx + 1;
      const isDone = newCount >= br.events.length;
      recorded = { id: prev.scenarioId, step: ev.stepIndex, mode: prev.mode, done: isDone };
      return {
        ...prev,
        started: true,
        playing: false,
        activeStep: ev.stepIndex,
        visibleEventCount: newCount,
        activeEventIndex: nextIdx,
        done: isDone,
      };
    });
    if (recorded) {
      const rec = recorded as { id: string; step: number; mode: ScenarioMode; done: boolean };
      markVisited(rec.id, rec.step, rec.mode, rec.done);
    }
  }, [clearScheduled, scenariosMap, markVisited]);

  const jumpToStep = useCallback(
    (stepIndex: number) => {
      clearScheduled();
      let recorded: { id: string; step: number; mode: ScenarioMode; done: boolean } | null = null;
      setState((prev) => {
        const sc = scenariosMap[prev.scenarioId];
        const br = sc.branches[prev.mode];
        const clamped = Math.max(0, Math.min(br.steps.length - 1, stepIndex));
        const lastIdx = getStepLastEventIndex(br, clamped);
        const visibleCount = lastIdx + 1;
        const isDone = visibleCount >= br.events.length;
        recorded = { id: prev.scenarioId, step: clamped, mode: prev.mode, done: isDone };
        return {
          ...prev,
          started: true,
          playing: false,
          done: isDone,
          activeStep: clamped,
          visibleEventCount: visibleCount,
          activeEventIndex: lastIdx >= 0 ? lastIdx : null,
          inspectedEventId: null,
        };
      });
      if (recorded) {
        const rec = recorded as { id: string; step: number; mode: ScenarioMode; done: boolean };
        markVisited(rec.id, rec.step, rec.mode, rec.done);
      }
    },
    [clearScheduled, scenariosMap, markVisited]
  );

  const reset = useCallback(() => {
    clearScheduled();
    setState((prev) =>
      createInitialPlaybackState(prev.scenarioId, prev.mode, prev.view, speed)
    );
  }, [clearScheduled, speed]);

  const inspectEvent = useCallback((eventId: string | null) => {
    setState((prev) => ({ ...prev, inspectedEventId: eventId }));
  }, []);

  const visibleEvents = useMemo(
    () => branch.events.slice(0, state.visibleEventCount),
    [branch.events, state.visibleEventCount]
  );

  const activeEvent =
    state.activeEventIndex !== null ? branch.events[state.activeEventIndex] ?? null : null;

  const inspectedEvent = useMemo(() => {
    if (!state.inspectedEventId) return null;
    return branch.events.find((ev) => ev.id === state.inspectedEventId) ?? null;
  }, [branch.events, state.inspectedEventId]);

  return {
    state: { ...state, speed },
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
  };
}
