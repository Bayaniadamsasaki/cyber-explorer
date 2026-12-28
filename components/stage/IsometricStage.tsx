"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { renderIsometricNodeIcon } from "@/components/stage/IsometricIcons";
import { TOPOLOGY_NODES } from "@/data/topology/nodes";
import {
  computeFocusViewBox,
  computeInverseLabelScale,
  formatViewBox,
  interpolateViewBox,
} from "@/engine/camera";
import { PLAYBACK_TIMINGS } from "@/engine/playback";
import type { ColorTone } from "@/types/inspector";
import type { PlaybackSpeed, ScenarioBranch, TrafficEvent } from "@/types/scenario";
import type { NodeSemanticTone, TopologyNodeId, ViewBoxRect } from "@/types/topology";

interface IsometricStageProps {
  branch: ScenarioBranch;
  activeStep: number;
  started: boolean;
  speed: PlaybackSpeed;
  activeEvent: TrafficEvent | null;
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
  neutral: "var(--blue)",
  attacker: "var(--red)",
  target: "var(--amber)",
  defense: "var(--green)",
  compromised: "var(--red)",
};

function computePacketPosition(
  activeEvent: TrafficEvent | null,
  packetProgress: number
): { x: number; y: number } | null {
  if (!activeEvent) return null;
  const hops = [activeEvent.from, ...(activeEvent.via ?? []), activeEvent.to]
    .map((id) => TOPOLOGY_NODES[id]?.position)
    .filter((pos): pos is { x: number; y: number } => Boolean(pos));
  if (hops.length < 2) return null;

  const segLengths: number[] = [];
  let totalLen = 0;
  for (let i = 0; i < hops.length - 1; i++) {
    const len = Math.hypot(hops[i + 1].x - hops[i].x, hops[i + 1].y - hops[i].y);
    segLengths.push(len);
    totalLen += len;
  }
  if (totalLen <= 0) return hops[0];

  const targetDist = totalLen * packetProgress;
  let walked = 0;
  for (let i = 0; i < segLengths.length; i++) {
    const segLen = segLengths[i];
    if (walked + segLen >= targetDist || i === segLengths.length - 1) {
      const localT =
        segLen > 0 ? Math.min(1, Math.max(0, (targetDist - walked) / segLen)) : 0;
      return {
        x: hops[i].x + (hops[i + 1].x - hops[i].x) * localT,
        y: hops[i].y + (hops[i + 1].y - hops[i].y) * localT,
      };
    }
    walked += segLen;
  }
  return hops[hops.length - 1];
}

export function IsometricStage({
  branch,
  activeStep,
  started,
  speed,
  activeEvent,
}: IsometricStageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [stageSize, setStageSize] = useState({ width: 960, height: 520 });
  const [viewBox, setViewBox] = useState<ViewBoxRect>({
    x: 0,
    y: 0,
    width: 1200,
    height: 720,
  });
  const currentViewBoxRef = useRef<ViewBoxRect>(viewBox);
  const speedRef = useRef<PlaybackSpeed>(speed);
  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);
  const [packetProgress, setPacketProgress] = useState(0);

  // Measure container via ResizeObserver for responsive camera calculation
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

  // Compute target viewBox from active step focusNodes (or all branch nodes before start)
  const targetViewBox = useMemo(() => {
    const step = branch.steps[activeStep];
    const focus = started && step ? step.focusNodes : branch.nodes;
    return computeFocusViewBox(
      focus,
      branch.nodes,
      stageSize.width,
      stageSize.height
    );
  }, [branch.nodes, branch.steps, activeStep, started, stageSize]);

  // Smooth cubic camera transition (650ms) via requestAnimationFrame
  useEffect(() => {
    const from = currentViewBoxRef.current;
    const to = targetViewBox;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let rafId = 0;

    if (prefersReduced) {
      rafId = window.requestAnimationFrame(() => {
        currentViewBoxRef.current = to;
        setViewBox(to);
      });
      return () => window.cancelAnimationFrame(rafId);
    }

    const start = performance.now();
    const duration = Math.round(PLAYBACK_TIMINGS.network.cameraMs / speedRef.current);

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const next = interpolateViewBox(from, to, t);
      currentViewBoxRef.current = next;
      setViewBox(next);
      if (t < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [targetViewBox]);

  // Animate packet dot traveling between source & target nodes scaled by speed
  useEffect(() => {
    if (!activeEvent) return;
    let rafId = 0;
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
      // Scale progress dynamically by speedRef so changing 0.5x/1x/2x mid-flight responds immediately
      progress = Math.min(1, progress + (dt * speedRef.current) / baseDuration);
      setPacketProgress(progress);
      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [activeEvent]);

  // Unique edges derived from declared topology links (latency) + consecutive event hop segments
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
  const packetPos = computePacketPosition(activeEvent, packetProgress);

  return (
    <div ref={containerRef} className="blueprint-grid relative h-full w-full overflow-hidden">
      <svg
        viewBox={formatViewBox(viewBox)}
        className="h-full w-full select-none"
        role="img"
        aria-label="Interactive security topology diagram"
      >
        {/* Connection Lanes */}
        <g>
          {edges.map(({ from, to }) => {
            const p1 = TOPOLOGY_NODES[from].position;
            const p2 = TOPOLOGY_NODES[to].position;
            const isActiveEdge =
              activeEvent !== null &&
              activeHopSegments.has([from, to].sort().join("--"));
            const edgeColor = isActiveEdge
              ? TONE_COLOR[activeEvent.tone]
              : "var(--line)";

            return (
              <line
                key={`${from}-${to}`}
                x1={p1.x}
                y1={p1.y}
                x2={p2.x}
                y2={p2.y}
                stroke={edgeColor}
                strokeWidth={isActiveEdge ? 2.6 : 1.6}
                strokeDasharray="6 6"
                className={isActiveEdge ? "animate-lane-flow" : "opacity-65"}
              />
            );
          })}
        </g>

        {/* Topology Nodes */}
        <g>
          {branch.nodes.map((nodeId) => {
            const meta = TOPOLOGY_NODES[nodeId];
            const override = branch.nodeLabels?.[nodeId];
            const label = override?.name ?? meta.defaultLabel;
            const address = override?.address ?? meta.defaultAddress;
            const state = stepNodeStates?.[nodeId];
            const tone: NodeSemanticTone = state?.tone ?? "neutral";
            const accent = NODE_ACCENT[tone];
            const isFocused =
              !started ||
              (branch.steps[activeStep]?.focusNodes.includes(nodeId) ?? true);

            return (
              <g
                key={nodeId}
                transform={`translate(${meta.position.x} ${meta.position.y})`}
                style={{ opacity: isFocused ? 1 : 0.42, transition: "opacity 300ms" }}
              >
                {state?.tone && state.tone !== "neutral" && (
                  <circle
                    cx="0"
                    cy="0"
                    r="44"
                    fill="none"
                    stroke={accent}
                    strokeWidth="2"
                    className="animate-pulse-ring"
                  />
                )}

                {renderIsometricNodeIcon(nodeId, accent)}

                {/* Node Label with inverse scaling so text stays legible when zoomed */}
                <g transform={`translate(0 54) scale(${labelScale.toFixed(3)})`}>
                  <text
                    textAnchor="middle"
                    className="fill-[var(--ink-strong)] text-[14px] font-extrabold tracking-wide"
                  >
                    {label}
                  </text>
                  <text
                    y="17"
                    textAnchor="middle"
                    className="fill-[var(--ink-soft)] text-[12px] font-medium"
                  >
                    {address}
                  </text>
                  {state?.badge && (
                    <g transform="translate(0 28)">
                      <rect
                        x="-48"
                        y="0"
                        width="96"
                        height="18"
                        rx="2"
                        fill={accent}
                      />
                      <text
                        y="13"
                        textAnchor="middle"
                        className="fill-white text-[10px] font-extrabold tracking-wider"
                      >
                        {state.badge}
                      </text>
                    </g>
                  )}
                </g>
              </g>
            );
          })}
        </g>

        {/* Active Traveling Packet */}
        {activeEvent && packetPos && (
          <g transform={`translate(${packetPos.x} ${packetPos.y})`}>
            <circle
              r="11"
              fill={TONE_COLOR[activeEvent.tone]}
              opacity="0.24"
            />
            <circle r="6" fill={TONE_COLOR[activeEvent.tone]} />
            <g transform={`translate(0 -16) scale(${labelScale.toFixed(3)})`}>
              <rect
                x="-110"
                y="-18"
                width="220"
                height="20"
                rx="3"
                fill="var(--panel)"
                stroke={TONE_COLOR[activeEvent.tone]}
                strokeWidth="1.5"
              />
              <text
                y="-4"
                textAnchor="middle"
                className="fill-[var(--ink-strong)] text-[10px] font-bold"
              >
                {activeEvent.packetLabel.slice(0, 34)}
              </text>
            </g>
          </g>
        )}
      </svg>
    </div>
  );
}
