"use client";

import { useEffect, useRef, useState } from "react";
import { PLAYBACK_TIMINGS } from "@/engine/playback";
import type { PlaybackSpeed, TrafficEvent } from "@/types/scenario";
import type { ViewBoxRect } from "@/types/topology";

export function useStageCamera(
  targetViewBox: ViewBoxRect,
  sceneKey: string,
  speed: PlaybackSpeed
): ViewBoxRect {
  const [viewBox, setViewBox] = useState<ViewBoxRect>({
    x: 0,
    y: 0,
    width: 920,
    height: 560,
  });
  const currentViewBoxRef = useRef<ViewBoxRect>(viewBox);
  const speedRef = useRef<PlaybackSpeed>(speed);
  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  const lastSceneKeyRef = useRef<string | null>(null);
  const targetViewBoxRef = useRef<ViewBoxRect>(targetViewBox);
  const cameraRafRef = useRef<number>(0);
  const cameraLoopActiveRef = useRef<boolean>(false);
  const cameraStiffnessBoostRef = useRef<boolean>(false);

  const targetX = Number(targetViewBox.x.toFixed(1));
  const targetY = Number(targetViewBox.y.toFixed(1));
  const targetW = Number(targetViewBox.width.toFixed(1));
  const targetH = Number(targetViewBox.height.toFixed(1));

  useEffect(() => {
    return () => {
      if (cameraRafRef.current) {
        window.cancelAnimationFrame(cameraRafRef.current);
        cameraRafRef.current = 0;
      }
      cameraLoopActiveRef.current = false;
    };
  }, []);

  useEffect(() => {
    const isSceneChange = lastSceneKeyRef.current !== sceneKey;
    const to: ViewBoxRect = { x: targetX, y: targetY, width: targetW, height: targetH };
    targetViewBoxRef.current = to;
    cameraStiffnessBoostRef.current = isSceneChange;

    if (isSceneChange) {
      currentViewBoxRef.current = {
        x: to.x - to.width * 0.09,
        y: to.y - to.height * 0.09,
        width: to.width * 1.18,
        height: to.height * 1.18,
      };
    }
    lastSceneKeyRef.current = sceneKey;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      if (cameraRafRef.current) {
        window.cancelAnimationFrame(cameraRafRef.current);
        cameraRafRef.current = 0;
        cameraLoopActiveRef.current = false;
      }
      cameraRafRef.current = window.requestAnimationFrame(() => {
        currentViewBoxRef.current = to;
        setViewBox(to);
      });
      return;
    }

    if (cameraLoopActiveRef.current) return;
    cameraLoopActiveRef.current = true;
    let lastTime = performance.now();

    const stepCamera = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const cur = currentViewBoxRef.current;
      const goal = targetViewBoxRef.current;
      const rate =
        (cameraStiffnessBoostRef.current ? 6.8 : 6.2) *
        Math.pow(Math.max(0.25, speedRef.current), 0.72);
      const alpha = 1 - Math.exp(-rate * dt);

      const dx = goal.x - cur.x;
      const dy = goal.y - cur.y;
      const dw = goal.width - cur.width;
      const dh = goal.height - cur.height;

      if (
        Math.abs(dx) < 0.08 &&
        Math.abs(dy) < 0.08 &&
        Math.abs(dw) < 0.08 &&
        Math.abs(dh) < 0.08
      ) {
        currentViewBoxRef.current = goal;
        setViewBox(goal);
        cameraLoopActiveRef.current = false;
        cameraRafRef.current = 0;
        return;
      }

      const next: ViewBoxRect = {
        x: cur.x + dx * alpha,
        y: cur.y + dy * alpha,
        width: cur.width + dw * alpha,
        height: cur.height + dh * alpha,
      };
      currentViewBoxRef.current = next;
      setViewBox(next);
      cameraRafRef.current = window.requestAnimationFrame(stepCamera);
    };

    cameraRafRef.current = window.requestAnimationFrame(stepCamera);
  }, [targetX, targetY, targetW, targetH, sceneKey]);

  return viewBox;
}

export function usePacketProgress(
  activeEvent: TrafficEvent | null,
  speed: PlaybackSpeed
) {
  const speedRef = useRef<PlaybackSpeed>(speed);
  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  const [packetState, setPacketState] = useState<{
    eventId: string | null;
    progress: number;
    settled: boolean;
  }>({ eventId: null, progress: 0, settled: false });

  useEffect(() => {
    if (!activeEvent) return;
    const eventId = activeEvent.id;
    let rafId = 0;
    let dwellTimer: number | null = null;
    let lastTime = performance.now();
    let progress = 0;
    const timing = PLAYBACK_TIMINGS.network;
    const baseDuration = activeEvent.quick
      ? timing.quickFlightMs
      : activeEvent.via && activeEvent.via.length > 0
        ? timing.multiHopFlightMs
        : timing.flightMs;

    const tick = (now: number) => {
      const dt = Math.max(0, now - lastTime);
      lastTime = now;
      progress = Math.min(1, progress + (dt * speedRef.current) / baseDuration);
      setPacketState({ eventId, progress, settled: false });
      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        const dwellDelay = Math.round(timing.dwellMs / Math.max(0.25, speedRef.current));
        dwellTimer = window.setTimeout(() => {
          setPacketState({ eventId, progress: 1, settled: true });
        }, dwellDelay);
      }
    };
    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      if (dwellTimer !== null) window.clearTimeout(dwellTimer);
    };
  }, [activeEvent]);

  const effectiveProgress =
    activeEvent && packetState.eventId === activeEvent.id ? packetState.progress : 0;
  const isEventSettled =
    Boolean(activeEvent && packetState.eventId === activeEvent.id && packetState.settled);

  return { effectiveProgress, isEventSettled };
}
