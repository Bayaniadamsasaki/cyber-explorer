import type {
  HttpPayload,
  WireHexPayload,
} from "@/types/inspector";
import type {
  KillChainPhase,
  MitigationCodeDiff,
  ScenarioDefinition,
  SecurityCategory,
} from "@/types/scenario";
import type { TopologyNodeId } from "@/types/topology";

export interface CompactScenarioSpec {
  id: string;
  name: string;
  subtitle: string;
  category: SecurityCategory;
  severity: ScenarioDefinition["severity"];
  primaryPhase: KillChainPhase;
  tags: string[];
  fullName: string;
  description: string;
  targetLabel: string;
  mitigationSummary: string;
  attackerNode?: { id: TopologyNodeId; name: string; address: string };
  transitNode?: { id: TopologyNodeId; name: string; address: string };
  targetNode: { id: TopologyNodeId; name: string; address: string };
  backendNode?: { id: TopologyNodeId; name: string; address: string };
  defenseNode?: { id: TopologyNodeId; name: string; address: string };
  attackFlow: {
    step1Title: string;
    step1Summary: string;
    step1Detail: string;
    step1Badge: string;
    step2Title: string;
    step2Summary: string;
    step2Detail: string;
    step2Badge: string;
    packet1Label: string;
    packet1Proto: string;
    packet1Info: string;
    packet1Size: string;
    packet2Label: string;
    packet2Proto: string;
    packet2Info: string;
    packet2Size: string;
    httpAttack?: {
      rawHead: string;
      rawBody?: string;
      highlightToken: string;
      highlightLabel: string;
      highlightExplanation: string;
    };
    wireAttack?: WireHexPayload;
    outroTitle: string;
    outroSubtitle: string;
    outroSummary: string;
  };
  defendFlow: {
    stepTitle: string;
    stepSummary: string;
    stepDetail: string;
    guardBadge: string;
    ruleId: string;
    ruleName: string;
    sensor: string;
    matchedInput: string;
    explanation: string;
    mitigationHint: string;
    blockPacketLabel: string;
    blockProto: string;
    blockInfo: string;
    outroTitle: string;
    outroSubtitle: string;
    outroSummary: string;
  };
  mitigation: MitigationCodeDiff;
}

export interface FactoryNodeRef {
  id: TopologyNodeId;
  name: string;
  address: string;
}

export function buildHttpInspector(
  seenOn: string,
  cfg: NonNullable<CompactScenarioSpec["attackFlow"]["httpAttack"]>
): HttpPayload {
  const full = cfg.rawBody ? `${cfg.rawHead}\n\n${cfg.rawBody}` : cfg.rawHead;
  const idx = full.indexOf(cfg.highlightToken);
  return {
    kind: "http",
    seenOn,
    direction: "request",
    rawHead: cfg.rawHead,
    rawBody: cfg.rawBody,
    highlights:
      idx >= 0
        ? [
            {
              start: idx,
              end: idx + cfg.highlightToken.length,
              label: cfg.highlightLabel,
              tone: "danger",
              explanation: cfg.highlightExplanation,
            },
          ]
        : [],
  };
}
