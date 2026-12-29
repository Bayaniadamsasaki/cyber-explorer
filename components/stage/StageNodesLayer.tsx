import { renderIsometricNodeIcon } from "@/components/stage/IsometricIcons";
import { NODE_ACCENT, TONE_COLOR } from "@/components/stage/stageMotion";
import { TOPOLOGY_NODES } from "@/data/topology/nodes";
import { TOPOLOGY_NODE_EN } from "@/engine/i18n";
import type { LocaleMode } from "@/engine/storage";
import type { ScenarioBranch, TrafficEvent } from "@/types/scenario";
import type { NodeSemanticTone, TopologyNodeId } from "@/types/topology";

interface StageNodesLayerProps {
  branch: ScenarioBranch;
  activeStep: number;
  started: boolean;
  doneOverviewReady: boolean;
  activeEvent: TrafficEvent | null;
  revealedNodes: Set<TopologyNodeId>;
  showImpact: boolean;
  labelScale: number;
  locale: LocaleMode;
}

export function StageNodesLayer({
  branch,
  activeStep,
  started,
  doneOverviewReady,
  activeEvent,
  revealedNodes,
  showImpact,
  labelScale,
  locale,
}: StageNodesLayerProps) {
  const stepNodeStates = started
    ? branch.steps[activeStep]?.nodeStates
    : branch.steps[0]?.nodeStates;

  return (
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
          <g key={nodeId} transform={`translate(${nodePos.x} ${nodePos.y})`}>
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
              <g className="animate-iso-enter" style={{ animationDelay: `${idx * 65}ms` }}>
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
                      <rect x="-46" y="0" width="92" height="16" rx="8" fill={accent} />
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
  );
}
