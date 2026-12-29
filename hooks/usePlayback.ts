"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  createInitialPlaybackState,
  getStepFirstEventIndex,
  getStepLastEventIndex,
  PLAYBACK_TIMINGS,
  type PlaybackState,
} from "@/engine/playback";
import {
  readProgressMap,
  readStoredSpeed,
  writeProgressMap,
  writeStoredSpeed,
} from "@/engine/storage";
import type {
  PlaybackSpeed,
  ScenarioDefinition,
  ScenarioMode,
  ScenarioProgress,
  StageViewMode,
} from "@/types/scenario";

const STORAGE_SYNC_EVENT = "cyber-explorer:storage-sync";
const EMPTY_PROGRESS: Record<string, ScenarioProgress> = {};
let cachedProgressRaw: string | null = null;
let cachedProgressObj: Record<string, ScenarioProgress> = EMPTY_PROGRESS;

function subscribeStorage(callback: () => void) {
  window.addEventListener(STORAGE_SYNC_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(STORAGE_SYNC_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

function getProgressSnapshot(): Record<string, ScenarioProgress> {
  try {
    const raw = window.localStorage.getItem("cyber-explorer:progress:v1");
    if (raw === cachedProgressRaw) return cachedProgressObj;
    cachedProgressRaw = raw;
    cachedProgressObj = raw ? (JSON.parse(raw) as Record<string, ScenarioProgress>) : EMPTY_PROGRESS;
    return cachedProgressObj;
  } catch {
    return EMPTY_PROGRESS;
  }
}

function getServerProgressSnapshot(): Record<string, ScenarioProgress> {
  return EMPTY_PROGRESS;
}

function getSpeedSnapshot(): PlaybackSpeed {
  return readStoredSpeed();
}

function getServerSpeedSnapshot(): PlaybackSpeed {
  return 1;
}

export function usePlayback(
  scenariosMap: Record<string, ScenarioDefinition>,
  defaultScenarioId: string
) {
  const [state, setState] = useState<PlaybackState>(() =>
    createInitialPlaybackState(defaultScenarioId)
  );
  const progressMap = useSyncExternalStore(
    subscribeStorage,
    getProgressSnapshot,
    getServerProgressSnapshot
  );
  const speed = useSyncExternalStore(
    subscribeStorage,
    getSpeedSnapshot,
    getServerSpeedSnapshot
  );
  const timerRef = useRef<number | null>(null);

  const scenario = scenariosMap[state.scenarioId] ?? Object.values(scenariosMap)[0];
  const branch = scenario.branches[state.mode];

  const markVisited = useCallback(
    (scenarioId: string, stepIndex: number, mode: ScenarioMode, isDone: boolean) => {
      const prev = readProgressMap();
      const cur = prev[scenarioId] ?? {
        visitedSteps: [],
        completedAttack: false,
        completedDefend: false,
      };
      const visited = cur.visitedSteps.includes(stepIndex)
        ? cur.visitedSteps
        : [...cur.visitedSteps, stepIndex];
      const next: Record<string, ScenarioProgress> = {
        ...prev,
        [scenarioId]: {
          visitedSteps: visited,
          completedAttack: cur.completedAttack || (isDone && mode === "attack"),
          completedDefend: cur.completedDefend || (isDone && mode === "defend"),
        },
      };
      writeProgressMap(next);
      window.dispatchEvent(new Event(STORAGE_SYNC_EVENT));
    },
    []
  );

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

  // Timer loop for auto-playback
  useEffect(() => {
    clearScheduled();
    if (!state.playing) return;

    const currentEvents = branch.events;
    if (state.visibleEventCount >= currentEvents.length) return;

    const timing = PLAYBACK_TIMINGS[state.view];
    const isInitialEvent = state.visibleEventCount === 0 && state.activeEventIndex === null;

    let delayMs: number;
    if (isInitialEvent) {
      // Beri waktu kamera zoom-in ke perangkat pertama sebelum paket meluncur
      delayMs = Math.round(650 / speed);
    } else {
      const currentShowing =
        state.activeEventIndex !== null ? currentEvents[state.activeEventIndex] : null;
      const upcoming = currentEvents[state.visibleEventCount];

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
      delayMs = Math.round(baseTotal / speed);
    }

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
        return {
          ...createInitialPlaybackState(prev.scenarioId, mode, prev.view, speed),
        };
      });
    },
    [clearScheduled, speed]
  );

  const setView = useCallback((view: StageViewMode) => {
    setState((prev) => ({ ...prev, view }));
  }, []);

  const setSpeed = useCallback((nextSpeed: PlaybackSpeed) => {
    writeStoredSpeed(nextSpeed);
    window.dispatchEvent(new Event(STORAGE_SYNC_EVENT));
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
