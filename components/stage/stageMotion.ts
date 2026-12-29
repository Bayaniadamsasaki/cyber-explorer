import { TOPOLOGY_NODES } from "@/data/topology/nodes";
import { computeFocusViewBox } from "@/engine/camera";
import type { ColorTone } from "@/types/inspector";
import type { ScenarioBranch, TrafficEvent } from "@/types/scenario";
import type { NodeSemanticTone, TopologyNodeId, ViewBoxRect } from "@/types/topology";

export const TONE_COLOR: Record<ColorTone, string> = {
  blue: "var(--blue)",
  green: "var(--green)",
  amber: "var(--amber)",
  red: "var(--red)",
  violet: "var(--violet)",
  grey: "var(--grey)",
};

export const NODE_ACCENT: Record<NodeSemanticTone, string> = {
  neutral: "var(--active)",
  attacker: "var(--red)",
  target: "var(--amber)",
  defense: "var(--green)",
  compromised: "var(--red)",
};

export type CameraPhase =
  | "overview"
  | "step-idle"
  | "focus-source"
  | "focus-pair"
  | "arrive-target"
  | `hop-${number}`;

export function easePacket(t: number): number {
  const clamped = Math.min(1, Math.max(0, t));
  return clamped < 0.5
    ? 2 * clamped * clamped
    : 1 - Math.pow(-2 * clamped + 2, 2) / 2;
}

export function computePacketMotion(
  activeEvent: TrafficEvent | null,
  flightProgress: number,
  nodePositions?: ScenarioBranch["nodePositions"]
) {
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
  return { ...hops[hops.length - 1], angleDeg: 0, hopIndex: hopCount - 1, hopCount };
}

export function getCameraPhase(
  started: boolean,
  doneOverviewReady: boolean,
  effectiveProgress: number,
  flightT: number,
  activeEvent: TrafficEvent | null,
  activeHopIndex: number
): CameraPhase {
  if (!started || doneOverviewReady) return "overview";
  if (!activeEvent) return "step-idle";
  if (activeEvent.quick) {
    return effectiveProgress >= 0.72 ? "arrive-target" : "focus-pair";
  }
  if (effectiveProgress < 0.28) return "focus-source";
  if (flightT >= 0.85 || effectiveProgress >= 0.74) return "arrive-target";
  return `hop-${activeHopIndex}`;
}

export function computeRevealedNodes(params: {
  branch: ScenarioBranch;
  activeStep: number;
  started: boolean;
  doneOverviewReady: boolean;
  activeEvent: TrafficEvent | null;
  effectiveProgress: number;
  rawFlightT: number;
  isQuick: boolean;
}): Set<TopologyNodeId> {
  const {
    branch,
    activeStep,
    started,
    doneOverviewReady,
    activeEvent,
    effectiveProgress,
    rawFlightT,
    isQuick,
  } = params;

  if (!started || doneOverviewReady) {
    return new Set<TopologyNodeId>(branch.nodes);
  }

  const revealed = new Set<TopologyNodeId>();
  if (!activeEvent) {
    const firstId =
      branch.events[0]?.from ?? branch.steps[activeStep]?.focusNodes[0] ?? branch.nodes[0];
    if (firstId) revealed.add(firstId);
    return revealed;
  }

  const activeIdx = branch.events.findIndex((ev) => ev.id === activeEvent.id);
  for (let i = 0; i < activeIdx; i++) {
    const ev = branch.events[i];
    revealed.add(ev.from);
    for (const v of ev.via ?? []) revealed.add(v);
    revealed.add(ev.to);
  }

  const hops = [activeEvent.from, ...(activeEvent.via ?? []), activeEvent.to];
  revealed.add(activeEvent.from);

  if (isQuick) {
    for (const h of hops) revealed.add(h);
  } else if (effectiveProgress >= 0.2) {
    const hopCount = Math.max(1, hops.length - 1);
    const lookaheadHop = Math.min(
      hops.length - 1,
      Math.floor(rawFlightT * hopCount + 0.18) + 1
    );
    for (let i = 1; i <= lookaheadHop; i++) revealed.add(hops[i]);
  }
  return revealed;
}

export function computeStageTargetViewBox(params: {
  cameraPhase: CameraPhase;
  branch: ScenarioBranch;
  activeStep: number;
  activeEvent: TrafficEvent | null;
  stageSize: { width: number; height: number };
}): ViewBoxRect {
  const { cameraPhase, branch, activeStep, activeEvent, stageSize } = params;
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
  return computeFocusViewBox(
    [hops[hopIdx] ?? activeEvent.from, hops[hopIdx + 1] ?? activeEvent.to],
    branch.nodes,
    stageSize.width,
    stageSize.height,
    true,
    undefined,
    branch.nodePositions
  );
}

export function collectTopologyEdges(branch: ScenarioBranch) {
  const pairs = new Map<string, { from: TopologyNodeId; to: TopologyNodeId }>();
  const nodeSet = new Set(branch.nodes);

  for (const linkKey of Object.keys(branch.latency)) {
    const match = branch.nodes.find((n) => linkKey.startsWith(`${n}-`));
    if (!match) continue;
    const other = linkKey.slice(match.length + 1) as TopologyNodeId;
    if (!nodeSet.has(other) || match === other) continue;
    const key = [match, other].sort().join("--");
    if (!pairs.has(key)) pairs.set(key, { from: match, to: other });
  }

  for (const ev of branch.events) {
    const hops = [ev.from, ...(ev.via ?? []), ev.to];
    for (let i = 0; i < hops.length - 1; i++) {
      const a = hops[i];
      const b = hops[i + 1];
      if (a === b) continue;
      const key = [a, b].sort().join("--");
      if (!pairs.has(key)) pairs.set(key, { from: a, to: b });
    }
  }
  return Array.from(pairs.values());
}
