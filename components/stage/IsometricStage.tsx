"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { renderIsometricNodeIcon } from "@/components/stage/IsometricIcons";
import { TOPOLOGY_NODES } from "@/data/topology/nodes";
import {
  computeFocusViewBox,
  computeInverseLabelScale,
  formatViewBox,
} from "@/engine/camera";
import { TOPOLOGY_NODE_EN, UI_TEXT } from "@/engine/i18n";
import { PLAYBACK_TIMINGS } from "@/engine/playback";
import type { LocaleMode } from "@/engine/storage";
import type { ColorTone } from "@/types/inspector";
import type { PlaybackSpeed, ScenarioBranch, TrafficEvent } from "@/types/scenario";
import type { NodeSemanticTone, TopologyNodeId, ViewBoxRect } from "@/types/topology";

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

const TONE_COLOR: Record<ColorTone, string> = {
  blue: "var(--blue)",
  green: "var(--green)",
  amber: "var(--amber)",
  red: "var(--red)",
  violet: "var(--violet)",
  grey: "var(--grey)",
};

const NODE_ACCENT: Record<NodeSemanticTone, string> = {
  neutral: "var(--active)",
  attacker: "var(--red)",
  target: "var(--amber)",
  defense: "var(--green)",
  compromised: "var(--red)",
};

function easePacket(t: number): number {
  const clamped = Math.min(1, Math.max(0, t));
  return clamped < 0.5
    ? 2 * clamped * clamped
    : 1 - Math.pow(-2 * clamped + 2, 2) / 2;
}

function computePacketMotion(
  activeEvent: TrafficEvent | null,
  flightProgress: number,
  nodePositions?: ScenarioBranch["nodePositions"]
): {
  x: number;
  y: number;
  angleDeg: number;
  hopIndex: number;
  hopCount: number;
} | null {
  if (!activeEvent) return null;
  const hops = [activeEvent.from, ...(activeEvent.via ?? []), activeEvent.to]
    .map((id) => nodePositions?.[id] ?? TOPOLOGY_NODES[id]?.position)
    .filter((pos): pos is { x: number; y: number } => Boolean(pos));
  if (hops.length < 2) return null;

  const segLengths: number[] = [];
  let totalLen = 0;
  for (let i = 0; i < hops.length - 1; i++) {
    const len = Math.hypot(hops[i + 1].x - hops[i].x, hops[i + 1].y - hops[i].y);
    segLengths.push(len);
    totalLen += len;
  }
  const hopCount = hops.length - 1;
  if (totalLen <= 0) {
    return { ...hops[0], angleDeg: 0, hopIndex: 0, hopCount };
  }

  const targetDist = totalLen * Math.min(1, Math.max(0, flightProgress));
  let walked = 0;
  for (let i = 0; i < segLengths.length; i++) {
    const segLen = segLengths[i];
    if (walked + segLen >= targetDist || i === segLengths.length - 1) {
      const localT =
        segLen > 0 ? Math.min(1, Math.max(0, (targetDist - walked) / segLen)) : 0;
      const dx = hops[i + 1].x - hops[i].x;
      const dy = hops[i + 1].y - hops[i].y;
      return {
        x: hops[i].x + dx * localT,
        y: hops[i].y + dy * localT,
        angleDeg: (Math.atan2(dy, dx) * 180) / Math.PI,
        hopIndex: i,
        hopCount,
      };
    }
    walked += segLen;
  }
  return {
    ...hops[hops.length - 1],
    angleDeg: 0,
    hopIndex: hopCount - 1,
    hopCount,
  };
}

type CameraPhase =
  | "overview"
  | "step-idle"
  | "focus-source"
  | "focus-pair"
  | "arrive-target"
  | `hop-${number}`;

function getCameraPhase(
  started: boolean,
  doneOverviewReady: boolean,
  effectiveProgress: number,
  flightT: number,
  activeEvent: TrafficEvent | null,
  activeHopIndex: number
): CameraPhase {
  if (!started || doneOverviewReady) {
    return "overview";
  }
  if (!activeEvent) {
    return "step-idle";
  }
  if (activeEvent.quick) {
    return effectiveProgress >= 0.72 ? "arrive-target" : "focus-pair";
  }
  if (effectiveProgress < 0.28) {
    return "focus-source";
  }
  if (flightT >= 0.85 || effectiveProgress >= 0.74) {
    return "arrive-target";
  }
  return `hop-${activeHopIndex}`;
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
  const [packetState, setPacketState] = useState<{
    eventId: string | null;
    progress: number;
    settled: boolean;
  }>({
    eventId: null,
    progress: 0,
    settled: false,
  });

  const effectiveProgress =
    activeEvent && packetState.eventId === activeEvent.id ? packetState.progress : 0;
  const isEventSettled =
    Boolean(activeEvent && packetState.eventId === activeEvent.id && packetState.settled);
  const doneOverviewReady = done && (!activeEvent || isEventSettled);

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

  const isQuick = Boolean(activeEvent?.quick);
  // 0..0.28: zoom-in fokus 1 perangkat pengirim; 0.22: perangkat tujuan mulai muncul halus; 0.28..0.80: paket meluncur halus; 0.80..1.00: zoom-in ke penerima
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
  const activeHopIndex = packetPos?.hopIndex ?? 0;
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
    activeHopIndex
  );

  // Perangkat dimunculkan satu per satu secara progresif sebelum kamera/paket tiba
  const revealedNodes = (() => {
    if (!started || doneOverviewReady) {
      return new Set<TopologyNodeId>(branch.nodes);
    }

    const revealed = new Set<TopologyNodeId>();
    if (!activeEvent) {
      const firstId =
        branch.events[0]?.from ??
        branch.steps[activeStep]?.focusNodes[0] ??
        branch.nodes[0];
      if (firstId) revealed.add(firstId);
      return revealed;
    }

    const activeIdx = branch.events.findIndex((ev) => ev.id === activeEvent.id);
    if (activeIdx > 0) {
      for (let i = 0; i < activeIdx; i++) {
        const ev = branch.events[i];
        revealed.add(ev.from);
        for (const v of ev.via ?? []) revealed.add(v);
        revealed.add(ev.to);
      }
    }

    const hops = [activeEvent.from, ...(activeEvent.via ?? []), activeEvent.to];
    revealed.add(activeEvent.from);

    if (isQuick) {
      for (const h of hops) revealed.add(h);
    } else if (effectiveProgress >= 0.2) {
      const hopCount = Math.max(1, hops.length - 1);
      // Munculkan node berikutnya sedikit sebelum paket tiba di node perantara agar transisi terasa mengalir
      const lookaheadHop = Math.min(
        hops.length - 1,
        Math.floor(rawFlightT * hopCount + 0.18) + 1
      );
      for (let i = 1; i <= lookaheadHop; i++) {
        revealed.add(hops[i]);
      }
    }

    return revealed;
  })();

  const targetViewBox = (() => {
    if (cameraPhase === "overview") {
      return computeFocusViewBox(
        branch.nodes,
        branch.nodes,
        stageSize.width,
        stageSize.height,
        false,
        undefined,
        branch.nodePositions
      );
    }

    const step = branch.steps[activeStep];
    if (cameraPhase === "step-idle" || !activeEvent) {
      const focusOne = step?.focusNodes[0] ?? branch.events[0]?.from ?? branch.nodes[0];
      return computeFocusViewBox(
        focusOne ? [focusOne] : branch.nodes,
        branch.nodes,
        stageSize.width,
        stageSize.height,
        true,
        undefined,
        branch.nodePositions
      );
    }

    if (cameraPhase === "focus-source") {
      return computeFocusViewBox(
        [activeEvent.from],
        branch.nodes,
        stageSize.width,
        stageSize.height,
        true,
        undefined,
        branch.nodePositions
      );
    }

    if (cameraPhase === "focus-pair") {
      return computeFocusViewBox(
        [activeEvent.from, activeEvent.to],
        branch.nodes,
        stageSize.width,
        stageSize.height,
        true,
        undefined,
        branch.nodePositions
      );
    }

    if (cameraPhase === "arrive-target") {
      return computeFocusViewBox(
        [activeEvent.to],
        branch.nodes,
        stageSize.width,
        stageSize.height,
        true,
        undefined,
        branch.nodePositions
      );
    }

    const hops = [activeEvent.from, ...(activeEvent.via ?? []), activeEvent.to];
    const hopIdx = Number(cameraPhase.slice(4)) || 0;
    const segA = hops[hopIdx] ?? activeEvent.from;
    const segB = hops[hopIdx + 1] ?? activeEvent.to;
    return computeFocusViewBox(
      [segA, segB],
      branch.nodes,
      stageSize.width,
      stageSize.height,
      true,
      undefined,
      branch.nodePositions
    );
  })();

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

    if (isSceneChange) {
      cameraStiffnessBoostRef.current = true;
      currentViewBoxRef.current = {
        x: to.x - to.width * 0.09,
        y: to.y - to.height * 0.09,
        width: to.width * 1.18,
        height: to.height * 1.18,
      };
    } else {
      cameraStiffnessBoostRef.current = false;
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

    if (cameraLoopActiveRef.current) {
      return;
    }

    cameraLoopActiveRef.current = true;
    let lastTime = performance.now();

    const stepCamera = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const cur = currentViewBoxRef.current;
      const goal = targetViewBoxRef.current;
      const speedFactor = Math.max(0.25, speedRef.current);
      const baseRate = cameraStiffnessBoostRef.current ? 6.8 : 6.2;
      const rate = baseRate * Math.pow(speedFactor, 0.72);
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
        const dwellDelay = Math.round(
          timing.dwellMs / Math.max(0.25, speedRef.current)
        );
        dwellTimer = window.setTimeout(() => {
          setPacketState({ eventId, progress: 1, settled: true });
        }, dwellDelay);
      }
    };
    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      if (dwellTimer !== null) {
        window.clearTimeout(dwellTimer);
      }
    };
  }, [activeEvent]);

  const edges = useMemo(() => {
    const pairs = new Map<string, { from: TopologyNodeId; to: TopologyNodeId }>();
    const nodeSet = new Set(branch.nodes);

    for (const linkKey of Object.keys(branch.latency)) {
      const match = branch.nodes.find((n) => linkKey.startsWith(`${n}-`));
      if (!match) continue;
      const other = linkKey.slice(match.length + 1) as TopologyNodeId;
      if (!nodeSet.has(other) || match === other) continue;
      const key = [match, other].sort().join("--");
      if (!pairs.has(key)) {
        pairs.set(key, { from: match, to: other });
      }
    }

    for (const ev of branch.events) {
      const hops = [ev.from, ...(ev.via ?? []), ev.to];
      for (let i = 0; i < hops.length - 1; i++) {
        const a = hops[i];
        const b = hops[i + 1];
        if (a === b) continue;
        const key = [a, b].sort().join("--");
        if (!pairs.has(key)) {
          pairs.set(key, { from: a, to: b });
        }
      }
    }
    return Array.from(pairs.values());
  }, [branch.nodes, branch.latency, branch.events]);

  const activeHopSegments = useMemo(() => {
    if (!activeEvent) return new Set<string>();
    const hops = [activeEvent.from, ...(activeEvent.via ?? []), activeEvent.to];
    const segs = new Set<string>();
    for (let i = 0; i < hops.length - 1; i++) {
      segs.add([hops[i], hops[i + 1]].sort().join("--"));
    }
    return segs;
  }, [activeEvent]);

  const stepNodeStates = started ? branch.steps[activeStep]?.nodeStates : undefined;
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

        {/* Subtle 3D Ambient Stage Glow */}
        <ellipse
          cx={targetViewBox.x + targetViewBox.width / 2}
          cy={targetViewBox.y + targetViewBox.height / 2}
          rx={targetViewBox.width * 0.44}
          ry={targetViewBox.height * 0.36}
          fill="url(#stage-depth-glow)"
          className="pointer-events-none"
        />

        {/* Keyed Scene Wrapper: replays smooth ease-in when user clicks a scenario */}
        <g key={sceneKey}>
          {/* 3D Connection Cables with Projected Floor Trace Shadows */}
          <g className="animate-cable-enter" style={{ animationDelay: "90ms" }}>
            {edges.map(({ from, to }) => {
              const p1 = branch.nodePositions?.[from] ?? TOPOLOGY_NODES[from].position;
              const p2 = branch.nodePositions?.[to] ?? TOPOLOGY_NODES[to].position;
              const isEdgeRevealed = revealedNodes.has(from) && revealedNodes.has(to);
              const isActiveEdge =
                activeEvent !== null &&
                isEdgeRevealed &&
                activeHopSegments.has([from, to].sort().join("--"));
              const edgeColor = isActiveEdge
                ? TONE_COLOR[activeEvent.tone]
                : "var(--line)";

              return (
                <g
                  key={`${from}-${to}`}
                  style={{
                    opacity: isEdgeRevealed ? 1 : 0,
                    transition: "opacity 560ms cubic-bezier(0.22, 1, 0.36, 1)",
                  }}
                >
                  {/* Floor projection shadow beneath elevated 3D cable */}
                  <line
                    x1={p1.x}
                    y1={p1.y + 16}
                    x2={p2.x}
                    y2={p2.y + 16}
                    stroke="var(--ink-strong)"
                    strokeWidth={isActiveEdge ? 4.5 : 2.5}
                    opacity="0.055"
                    strokeLinecap="round"
                  />
                  {/* Subtle cable casing */}
                  <line
                    x1={p1.x}
                    y1={p1.y}
                    x2={p2.x}
                    y2={p2.y}
                    stroke={edgeColor}
                    strokeWidth={isActiveEdge ? 5.5 : 2.8}
                    opacity={isActiveEdge ? 0.18 : 0.15}
                    strokeLinecap="round"
                  />
                  {/* Core dashed signal line */}
                  <line
                    x1={p1.x}
                    y1={p1.y}
                    x2={p2.x}
                    y2={p2.y}
                    stroke={edgeColor}
                    strokeWidth={isActiveEdge ? 2.6 : 1.6}
                    strokeDasharray={isActiveEdge ? "8 6" : "4 5"}
                    className={isActiveEdge ? "animate-lane-flow" : "opacity-80"}
                  />
                </g>
              );
            })}
          </g>

          {/* 3D Isometric Topology Devices */}
          <g>
            {branch.nodes.map((nodeId, idx) => {
              const meta = TOPOLOGY_NODES[nodeId];
              const nodePos = branch.nodePositions?.[nodeId] ?? meta.position;
              const override = branch.nodeLabels?.[nodeId];
              const enFallback = locale === "en" ? TOPOLOGY_NODE_EN[nodeId] : undefined;
              const label = override?.name ?? enFallback?.name ?? meta.defaultLabel;
              const address = override?.address ?? enFallback?.address ?? meta.defaultAddress;
              const state = stepNodeStates?.[nodeId];
              const tone: NodeSemanticTone = state?.tone ?? "neutral";
              const accent = NODE_ACCENT[tone];
              const isRevealed = revealedNodes.has(nodeId);
              const isDestinationHit = showImpact && activeEvent?.to === nodeId;
              const isFocused =
                !started ||
                doneOverviewReady ||
                activeEvent?.from === nodeId ||
                activeEvent?.to === nodeId ||
                Boolean(activeEvent?.via?.includes(nodeId)) ||
                (!activeEvent && (branch.steps[activeStep]?.focusNodes.includes(nodeId) ?? true));

              const nodeOpacity = !isRevealed ? 0 : isFocused ? 1 : 0.35;

              return (
                <g
                  key={nodeId}
                  transform={`translate(${nodePos.x} ${nodePos.y})`}
                >
                  <g
                    style={{
                      opacity: nodeOpacity,
                      transform: isRevealed
                        ? "translateY(0px) scale(1)"
                        : "translateY(18px) scale(0.88)",
                      transformBox: "fill-box",
                      transformOrigin: "center bottom",
                      pointerEvents: isRevealed ? "auto" : "none",
                      transition:
                        "opacity 580ms cubic-bezier(0.22, 1, 0.36, 1), transform 620ms cubic-bezier(0.22, 1, 0.36, 1)",
                    }}
                  >
                    <g
                      className="animate-iso-enter"
                      style={{ animationDelay: `${idx * 65}ms` }}
                    >
                      {isRevealed && state?.tone && state.tone !== "neutral" && (
                        <circle
                          cx="0"
                          cy="0"
                          r="54"
                          fill="none"
                          stroke={accent}
                          strokeWidth="2.4"
                          className="animate-pulse-ring"
                        />
                      )}

                      {isDestinationHit && activeEvent && (
                        <circle
                          cx="0"
                          cy="0"
                          r="50"
                          fill="none"
                          stroke={TONE_COLOR[activeEvent.tone]}
                          strokeWidth="3.5"
                          className="animate-impact-burst"
                        />
                      )}

                      <g transform="scale(1.52)" filter="url(#iso-drop-shadow)">
                        {renderIsometricNodeIcon(nodeId, accent)}
                      </g>

                      {/* Node Label */}
                      <g transform={`translate(0 68) scale(${labelScale.toFixed(3)})`}>
                        <text
                          textAnchor="middle"
                          className="fill-(--ink-strong) text-[13px] font-bold tracking-tight"
                        >
                          {label}
                        </text>
                        <text
                          y="15"
                          textAnchor="middle"
                          className="font-mono-tech fill-(--ink-soft) text-[10.5px] font-medium"
                        >
                          {address}
                        </text>
                        {state?.badge && (
                          <g transform="translate(0 23)">
                            <rect
                              x="-46"
                              y="0"
                              width="92"
                              height="16"
                              rx="8"
                              fill={accent}
                            />
                            <text
                              y="11"
                              textAnchor="middle"
                              className="font-mono-tech fill-white text-[9px] font-extrabold tracking-wider"
                            >
                              {state.badge}
                            </text>
                          </g>
                        )}
                      </g>
                    </g>
                  </g>
                </g>
              );
            })}
          </g>
        </g>

        {/* Active Traveling Packet + Comet Trail */}
        {activeEvent && isPacketInFlight && packetPos && (
          <g>
            {trail2 && (
              <circle
                cx={trail2.x}
                cy={trail2.y}
                r="3.5"
                fill={TONE_COLOR[activeEvent.tone]}
                opacity="0.25"
              />
            )}
            {trail1 && (
              <circle
                cx={trail1.x}
                cy={trail1.y}
                r="5"
                fill={TONE_COLOR[activeEvent.tone]}
                opacity="0.5"
              />
            )}
            <g transform={`translate(${packetPos.x} ${packetPos.y})`}>
              <circle r="13" fill={TONE_COLOR[activeEvent.tone]} opacity="0.22" />
              <circle r="6.5" fill={TONE_COLOR[activeEvent.tone]} stroke="var(--panel)" strokeWidth="1.5" />
              <g transform={`translate(0 -16) scale(${labelScale.toFixed(3)})`}>
                <rect
                  x="-112"
                  y="-19"
                  width="224"
                  height="21"
                  rx="10.5"
                  fill="var(--panel)"
                  stroke={TONE_COLOR[activeEvent.tone]}
                  strokeWidth="1.5"
                />
                <text
                  y="-5"
                  textAnchor="middle"
                  className="font-mono-tech fill-(--ink-strong) text-[9.5px] font-bold"
                >
                  {activeEvent.packetLabel.slice(0, 34)}
                </text>
              </g>
            </g>
          </g>
        )}
      </svg>
    </div>
  );
}
