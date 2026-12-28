"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { TOPOLOGY_NODES } from "@/data/topology/nodes";
import {
  computeFocusViewBox,
  computeInverseLabelScale,
  formatViewBox,
  interpolateViewBox,
} from "@/engine/camera";
import type { ColorTone } from "@/types/inspector";
import type { ScenarioBranch, TrafficEvent } from "@/types/scenario";
import type { NodeSemanticTone, TopologyNodeId, ViewBoxRect } from "@/types/topology";

interface IsometricStageProps {
  branch: ScenarioBranch;
  activeStep: number;
  started: boolean;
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

function renderIsometricIcon(id: TopologyNodeId, stroke: string) {
  switch (id) {
    case "attacker":
      return (
        <g stroke={stroke} strokeWidth="2" strokeLinejoin="round" fill="none">
          {/* Isometric laptop + skull/terminal accent */}
          <polygon points="-32,-24 8,-44 38,-28 -2,-8" fill="color-mix(in srgb, var(--red) 12%, var(--panel))" />
          <polygon points="-2,-8 38,-28 38,6 -2,26" fill="color-mix(in srgb, var(--red) 8%, var(--panel))" />
          <polygon points="-42,10 -2,-8 38,14 -2,34" fill="var(--panel)" />
          <path d="M6,-18 L18,-12 M6,-11 L14,-7" strokeWidth="1.6" />
        </g>
      );
    case "victim-browser":
      return (
        <g stroke={stroke} strokeWidth="2" strokeLinejoin="round" fill="none">
          <polygon points="-30,-24 10,-44 36,-30 -4,-10" fill="color-mix(in srgb, var(--blue) 12%, var(--panel))" />
          <polygon points="-4,-10 36,-30 36,4 -4,24" fill="var(--panel)" />
          <polygon points="-40,12 -4,-6 34,14 -2,32" fill="var(--panel)" />
        </g>
      );
    case "waf":
      return (
        <g stroke={stroke} strokeWidth="2" strokeLinejoin="round" fill="none">
          {/* Shield wall / proxy prism */}
          <polygon points="0,-36 30,-20 30,14 0,30 -30,14 -30,-20" fill="color-mix(in srgb, var(--green) 14%, var(--panel))" />
          <path d="M0,-22 L16,-13 L16,4 C16,14 0,21 0,21 C0,21 -16,14 -16,4 L-16,-13 Z" />
          <path d="M-6,1 L-1,6 L8,-5" strokeWidth="2.2" />
        </g>
      );
    case "database":
      return (
        <g stroke={stroke} strokeWidth="2" strokeLinejoin="round" fill="none">
          {/* Isometric cylinder stack */}
          <ellipse cx="0" cy="-22" rx="28" ry="13" fill="color-mix(in srgb, var(--blue) 12%, var(--panel))" />
          <path d="M-28,-22 L-28,16 A28,13 0 0,0 28,16 L28,-22" fill="var(--panel)" />
          <path d="M-28,-9 A28,13 0 0,0 28,-9" />
          <path d="M-28,4 A28,13 0 0,0 28,4" />
        </g>
      );
    case "cloud-imds":
    case "internet":
      return (
        <g stroke={stroke} strokeWidth="2" strokeLinejoin="round" fill="none">
          <path
            d="M-34,12 C-44,12 -48,-4 -34,-8 C-30,-26 -4,-30 10,-18 C28,-24 46,-8 36,12 Z"
            fill="color-mix(in srgb, var(--amber) 12%, var(--panel))"
          />
          <circle cx="0" cy="-2" r="10" />
          <ellipse cx="0" cy="-2" rx="4.5" ry="10" />
          <line x1="-10" y1="-2" x2="10" y2="-2" />
        </g>
      );
    case "siem":
      return (
        <g stroke={stroke} strokeWidth="2" strokeLinejoin="round" fill="none">
          <polygon points="-32,-18 0,-34 32,-18 0,-2" fill="color-mix(in srgb, var(--violet) 14%, var(--panel))" />
          <polygon points="-32,-18 0,-2 0,28 -32,12" fill="var(--panel)" />
          <polygon points="32,-18 0,-2 0,28 32,12" fill="var(--panel)" />
          <circle cx="0" cy="-18" r="6" />
        </g>
      );
    case "router":
      return (
        <g stroke={stroke} strokeWidth="2" strokeLinejoin="round" fill="none">
          <polygon points="0,-24 34,-7 0,10 -34,-7" fill="color-mix(in srgb, var(--blue) 12%, var(--panel))" />
          <polygon points="-34,-7 0,10 0,26 -34,9" fill="var(--panel)" />
          <polygon points="34,-7 0,10 0,26 34,9" fill="var(--panel)" />
          <line x1="12" y1="-15" x2="12" y2="-38" />
          <circle cx="12" cy="-40" r="2.5" fill={stroke} />
        </g>
      );
    default:
      // Server tower (web-server, app-server, dns, domain-controller, c2-server)
      return (
        <g stroke={stroke} strokeWidth="2" strokeLinejoin="round" fill="none">
          <polygon points="0,-38 30,-23 0,-8 -30,-23" fill="color-mix(in srgb, var(--blue) 14%, var(--panel))" />
          <polygon points="-30,-23 0,-8 0,34 -30,19" fill="var(--panel)" />
          <polygon points="30,-23 0,-8 0,34 30,19" fill="var(--panel)" />
          <line x1="-22" y1="-8" x2="-6" y2="0" />
          <line x1="-22" y1="2" x2="-6" y2="10" />
          <line x1="-22" y1="12" x2="-6" y2="20" />
        </g>
      );
  }
}

export function IsometricStage({
  branch,
  activeStep,
  started,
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
    const duration = 650;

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

  // Animate packet dot traveling between source & target nodes
  useEffect(() => {
    if (!activeEvent) return;
    let rafId = 0;
    const start = performance.now();
    const duration = activeEvent.quick ? 380 : 720;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      setPacketProgress(t);
      if (t < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [activeEvent]);

  // Unique edges derived from events + sequential topology chain
  const edges = useMemo(() => {
    const pairs = new Map<string, { from: TopologyNodeId; to: TopologyNodeId }>();
    for (const ev of branch.events) {
      if (ev.from === ev.to) continue;
      const key = [ev.from, ev.to].sort().join("--");
      if (!pairs.has(key)) {
        pairs.set(key, { from: ev.from, to: ev.to });
      }
    }
    return Array.from(pairs.values());
  }, [branch.events]);

  const stepNodeStates = started ? branch.steps[activeStep]?.nodeStates : undefined;
  const labelScale = computeInverseLabelScale(viewBox.width);

  const packetPos = useMemo(() => {
    if (!activeEvent) return null;
    const a = TOPOLOGY_NODES[activeEvent.from]?.position;
    const b = TOPOLOGY_NODES[activeEvent.to]?.position;
    if (!a || !b) return null;
    return {
      x: a.x + (b.x - a.x) * packetProgress,
      y: a.y + (b.y - a.y) * packetProgress,
    };
  }, [activeEvent, packetProgress]);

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
              activeEvent &&
              ((activeEvent.from === from && activeEvent.to === to) ||
                (activeEvent.from === to && activeEvent.to === from));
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

                {renderIsometricIcon(nodeId, accent)}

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
