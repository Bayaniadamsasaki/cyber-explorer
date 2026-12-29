import { TONE_COLOR } from "@/components/stage/stageMotion";
import { TOPOLOGY_NODES } from "@/data/topology/nodes";
import type { ScenarioBranch, TrafficEvent } from "@/types/scenario";
import type { TopologyNodeId } from "@/types/topology";

interface StageEdgesLayerProps {
  edges: Array<{ from: TopologyNodeId; to: TopologyNodeId }>;
  branch: ScenarioBranch;
  revealedNodes: Set<TopologyNodeId>;
  activeEvent: TrafficEvent | null;
  activeHopSegments: Set<string>;
}

export function StageEdgesLayer({
  edges,
  branch,
  revealedNodes,
  activeEvent,
  activeHopSegments,
}: StageEdgesLayerProps) {
  return (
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
  );
}
