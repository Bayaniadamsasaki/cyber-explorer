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
  done: boolean;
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
  neutral: "var(--active)",
  attacker: "var(--red)",
  target: "var(--amber)",
  defense: "var(--green)",
  compromised: "var(--red)",
};

function computePacketPoint(
  activeEvent: TrafficEvent | null,
  progress: number
): { x: number; y: number; angleDeg: number } | null {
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
  if (totalLen <= 0) return { ...hops[0], angleDeg: 0 };

  const targetDist = totalLen * Math.min(1, Math.max(0, progress));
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
      };
    }
    walked += segLen;
  }
  return { ...hops[hops.length - 1], angleDeg: 0 };
}

export function IsometricStage({
  branch,
  activeStep,
  started,
  done,
  speed,
  activeEvent,
}: IsometricStageProps) {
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
  const [packetProgress, setPacketProgress] = useState(0);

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

  /**
   * Zoom dinamis yang lebih agresif & hidup:
   * - Sebelum mulai atau sesudah selesai: zoom-out menampilkan seluruh topologi.
   * - Saat event/step aktif: zoom-in ketat pada hop atau node fokus!
   */
  const targetViewBox = useMemo(() => {
    if (!started || done) {
      return computeFocusViewBox(
        branch.nodes,
        branch.nodes,
        stageSize.width,
        stageSize.height,
        false
      );
    }

    const step = branch.steps[activeStep];
    const eventFocus: TopologyNodeId[] = activeEvent
      ? [activeEvent.from, ...(activeEvent.via ?? []), activeEvent.to]
      : step?.focusNodes ?? branch.nodes;

    const focus = eventFocus.length > 0 ? eventFocus : branch.nodes;
    return computeFocusViewBox(
      focus,
      branch.nodes,
      stageSize.width,
      stageSize.height,
      true
    );
  }, [branch.nodes, branch.steps, activeStep, started, done, activeEvent, stageSize]);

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
    const duration = Math.max(
      260,
      Math.round(PLAYBACK_TIMINGS.network.cameraMs / Math.max(0.75, speedRef.current))
    );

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
      progress = Math.min(1, progress + (dt * speedRef.current) / baseDuration);
      setPacketProgress(progress);
      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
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

  const packetPos = computePacketPoint(activeEvent, packetProgress);
  const trail1 = computePacketPoint(activeEvent, Math.max(0, packetProgress - 0.06));
  const trail2 = computePacketPoint(activeEvent, Math.max(0, packetProgress - 0.12));
  const showImpact = Boolean(activeEvent && packetProgress >= 0.88);

  return (
    <div ref={containerRef} className="studio-canvas relative h-full w-full overflow-hidden">
      <svg
        viewBox={formatViewBox(viewBox)}
        className="h-full w-full select-none"
        role="img"
        aria-label="Diagram topologi keamanan interaktif"
      >
        {/* Connection Cables */}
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
              <g key={`${from}-${to}`}>
                {/* Subtle cable casing */}
                <line
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke={edgeColor}
                  strokeWidth={isActiveEdge ? 5 : 2.5}
                  opacity={isActiveEdge ? 0.16 : 0.14}
                  strokeLinecap="round"
                />
                {/* Core dashed signal line */}
                <line
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke={edgeColor}
                  strokeWidth={isActiveEdge ? 2.4 : 1.5}
                  strokeDasharray={isActiveEdge ? "8 6" : "4 5"}
                  className={isActiveEdge ? "animate-lane-flow" : "opacity-75"}
                />
              </g>
            );
          })}
        </g>

        {/* Topology Devices */}
        <g>
          {branch.nodes.map((nodeId) => {
            const meta = TOPOLOGY_NODES[nodeId];
            const override = branch.nodeLabels?.[nodeId];
            const label = override?.name ?? meta.defaultLabel;
            const address = override?.address ?? meta.defaultAddress;
            const state = stepNodeStates?.[nodeId];
            const tone: NodeSemanticTone = state?.tone ?? "neutral";
            const accent = NODE_ACCENT[tone];
            const isDestinationHit = showImpact && activeEvent?.to === nodeId;
            const isFocused =
              !started ||
              done ||
              (branch.steps[activeStep]?.focusNodes.includes(nodeId) ?? true) ||
              activeEvent?.from === nodeId ||
              activeEvent?.to === nodeId ||
              Boolean(activeEvent?.via?.includes(nodeId));

            return (
              <g
                key={nodeId}
                transform={`translate(${meta.position.x} ${meta.position.y})`}
                style={{ opacity: isFocused ? 1 : 0.32, transition: "opacity 280ms" }}
              >
                {state?.tone && state.tone !== "neutral" && (
                  <circle
                    cx="0"
                    cy="0"
                    r="38"
                    fill="none"
                    stroke={accent}
                    strokeWidth="2"
                    className="animate-pulse-ring"
                  />
                )}

                {isDestinationHit && activeEvent && (
                  <circle
                    cx="0"
                    cy="0"
                    r="34"
                    fill="none"
                    stroke={TONE_COLOR[activeEvent.tone]}
                    strokeWidth="3"
                    className="animate-impact-burst"
                  />
                )}

                {renderIsometricNodeIcon(nodeId, accent)}

                {/* Node Label */}
                <g transform={`translate(0 46) scale(${labelScale.toFixed(3)})`}>
                  <text
                    textAnchor="middle"
                    className="fill-[var(--ink-strong)] text-[12.5px] font-bold tracking-tight"
                  >
                    {label}
                  </text>
                  <text
                    y="15"
                    textAnchor="middle"
                    className="font-mono-tech fill-[var(--ink-soft)] text-[10.5px] font-medium"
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
            );
          })}
        </g>

        {/* Active Traveling Packet + Comet Trail */}
        {activeEvent && packetPos && (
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
                  className="font-mono-tech fill-[var(--ink-strong)] text-[9.5px] font-bold"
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
