"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { StageEdgesLayer } from "@/components/stage/StageEdgesLayer";
import { StageNodesLayer } from "@/components/stage/StageNodesLayer";
import { StagePacketLayer } from "@/components/stage/StagePacketLayer";
import {
  collectTopologyEdges,
  computePacketMotion,
  computeRevealedNodes,
  computeStageTargetViewBox,
  easePacket,
  getCameraPhase,
} from "@/components/stage/stageMotion";
import {
  usePacketProgress,
  useStageCamera,
} from "@/components/stage/useStagePlayback";
import { computeInverseLabelScale, formatViewBox } from "@/engine/camera";
import { UI_TEXT } from "@/engine/i18n";
import type { LocaleMode } from "@/engine/storage";
import type { PlaybackSpeed, ScenarioBranch, TrafficEvent } from "@/types/scenario";

interface IsometricStageProps {
  sceneKey: string;
  branch: ScenarioBranch;
  activeStep: number;
  started: boolean;
  done: boolean;
  speed: PlaybackSpeed;
  activeEvent: TrafficEvent | null;
  locale: LocaleMode;
}

export function IsometricStage({
  sceneKey,
  branch,
  activeStep,
  started,
  done,
  speed,
  activeEvent,
  locale,
}: IsometricStageProps) {
  const t = UI_TEXT[locale];
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [stageSize, setStageSize] = useState({ width: 920, height: 520 });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect && rect.width > 0 && rect.height > 0) {
        setStageSize({ width: rect.width, height: rect.height });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const { effectiveProgress, isEventSettled } = usePacketProgress(activeEvent, speed);
  const doneOverviewReady = done && (!activeEvent || isEventSettled);

  const isQuick = Boolean(activeEvent?.quick);
  const rawFlightT = activeEvent
    ? isQuick
      ? Math.min(1, effectiveProgress / 0.76)
      : effectiveProgress <= 0.28
        ? 0
        : Math.min(1, (effectiveProgress - 0.28) / 0.52)
    : 0;
  const flightT = easePacket(rawFlightT);

  const isPacketInFlight = Boolean(activeEvent && (isQuick || effectiveProgress >= 0.26));
  const packetPos = computePacketMotion(activeEvent, flightT, branch.nodePositions);
  const trail1 = computePacketMotion(
    activeEvent,
    Math.max(0, flightT - 0.055),
    branch.nodePositions
  );
  const trail2 = computePacketMotion(
    activeEvent,
    Math.max(0, flightT - 0.11),
    branch.nodePositions
  );
  const showImpact = Boolean(
    activeEvent && (isQuick ? effectiveProgress >= 0.76 : effectiveProgress >= 0.8)
  );

  const cameraPhase = getCameraPhase(
    started,
    doneOverviewReady,
    effectiveProgress,
    flightT,
    activeEvent,
    packetPos?.hopIndex ?? 0
  );
  const revealedNodes = computeRevealedNodes({
    branch,
    activeStep,
    started,
    doneOverviewReady,
    activeEvent,
    effectiveProgress,
    rawFlightT,
    isQuick,
  });
  const targetViewBox = computeStageTargetViewBox({
    cameraPhase,
    branch,
    activeStep,
    activeEvent,
    stageSize,
  });
  const viewBox = useStageCamera(targetViewBox, sceneKey, speed);

  const edges = useMemo(() => collectTopologyEdges(branch), [branch]);
  const activeHopSegments = useMemo(() => {
    if (!activeEvent) return new Set<string>();
    const hops = [activeEvent.from, ...(activeEvent.via ?? []), activeEvent.to];
    const segs = new Set<string>();
    for (let i = 0; i < hops.length - 1; i++) {
      segs.add([hops[i], hops[i + 1]].sort().join("--"));
    }
    return segs;
  }, [activeEvent]);

  const labelScale = computeInverseLabelScale(viewBox.width);

  return (
    <div ref={containerRef} className="studio-canvas relative h-full w-full overflow-hidden">
      <svg
        viewBox={formatViewBox(viewBox)}
        className="h-full w-full select-none"
        role="img"
        aria-label={t.stageAriaLabel}
      >
        <defs>
          <filter id="iso-drop-shadow" x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0" dy="8" stdDeviation="4.5" floodOpacity="0.16" />
          </filter>
          <radialGradient id="stage-depth-glow" cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor="var(--active)" stopOpacity="0.06" />
            <stop offset="100%" stopColor="var(--active)" stopOpacity="0" />
          </radialGradient>
        </defs>

        <ellipse
          cx={targetViewBox.x + targetViewBox.width / 2}
          cy={targetViewBox.y + targetViewBox.height / 2}
          rx={targetViewBox.width * 0.44}
          ry={targetViewBox.height * 0.36}
          fill="url(#stage-depth-glow)"
          className="pointer-events-none"
        />

        <g key={sceneKey}>
          <StageEdgesLayer
            edges={edges}
            branch={branch}
            revealedNodes={revealedNodes}
            activeEvent={activeEvent}
            activeHopSegments={activeHopSegments}
          />
          <StageNodesLayer
            branch={branch}
            activeStep={activeStep}
            started={started}
            doneOverviewReady={doneOverviewReady}
            activeEvent={activeEvent}
            revealedNodes={revealedNodes}
            showImpact={showImpact}
            labelScale={labelScale}
            locale={locale}
          />
        </g>

        {activeEvent && isPacketInFlight && packetPos && (
          <StagePacketLayer
            activeEvent={activeEvent}
            packetPos={packetPos}
            trail1={trail1}
            trail2={trail2}
            labelScale={labelScale}
          />
        )}
      </svg>
    </div>
  );
}
