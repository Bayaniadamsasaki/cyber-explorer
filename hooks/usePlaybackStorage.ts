"use client";

import { useCallback, useSyncExternalStore } from "react";
import {
  readProgressMap,
  readStoredSpeed,
  writeProgressMap,
  writeStoredSpeed,
} from "@/engine/storage";
import type {
  PlaybackSpeed,
  ScenarioMode,
  ScenarioProgress,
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
    cachedProgressObj = raw
      ? (JSON.parse(raw) as Record<string, ScenarioProgress>)
      : EMPTY_PROGRESS;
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

export function usePlaybackStorage() {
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

  const setSpeed = useCallback((nextSpeed: PlaybackSpeed) => {
    writeStoredSpeed(nextSpeed);
    window.dispatchEvent(new Event(STORAGE_SYNC_EVENT));
  }, []);

  return { progressMap, speed, markVisited, setSpeed };
}
