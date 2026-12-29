import type { TopologyNodeId } from "@/types/topology";

export interface CompactEnTranslation {
  name?: string;
  subtitle: string;
  fullName: string;
  description: string;
  targetLabel: string;
  mitigationSummary: string;
  nodeNames?: Partial<Record<TopologyNodeId, { name?: string; address?: string }>>;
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
    packet1Info: string;
    packet1Size?: string;
    packet2Label: string;
    packet2Info: string;
    packet2Size?: string;
    httpHighlightLabel?: string;
    httpHighlightExplanation?: string;
    outroTitle: string;
    outroSubtitle: string;
    outroSummary: string;
  };
  defendFlow: {
    stepTitle: string;
    stepSummary: string;
    stepDetail: string;
    guardBadge: string;
    sensor: string;
    ruleName: string;
    matchedInput?: string;
    explanation: string;
    mitigationHint?: string;
    blockPacketLabel: string;
    blockInfo: string;
    outroTitle: string;
    outroSubtitle: string;
    outroSummary: string;
  };
  mitigation: {
    title: string;
    vulnerableSnippet?: string;
    secureSnippet?: string;
    explanation: string;
  };
}

export interface StepEnPatch {
  title: string;
  summary: string;
  detail: string;
  nodeStates?: Record<string, string>;
  facts: Array<{ label: string; value: string }>;
}

export interface InspectorEnPatch {
  seenOn?: string;
  highlights?: Array<{ label: string; explanation: string }>;
  decodedSections?: Array<{
    title: string;
    entries: Array<{ key?: string; value?: string; note?: string }>;
  }>;
  wireLayers?: Record<string, { name?: string; summary?: string }>;
  wireFields?: Array<{ name?: string; value?: string; note?: string }>;
  telemetry?: {
    sensor?: string;
    ruleName?: string;
    matchedInput?: string;
    explanation?: string;
    mitigationHint?: string;
  };
}

export interface EventEnPatch {
  packetLabel?: string;
  source?: string;
  destination?: string;
  info?: string;
  sizeLabel?: string;
  inspector?: InspectorEnPatch;
}

export interface BranchEnPatch {
  nodeLabels?: Record<string, { name?: string; address?: string }>;
  steps: StepEnPatch[];
  events: Record<string, EventEnPatch>;
  outro: {
    title: string;
    subtitle: string;
    summary: string;
    facts: Array<{ label: string; value: string }>;
  };
}

export interface FullEnTranslation {
  name?: string;
  subtitle: string;
  overview: {
    fullName: string;
    description: string;
    facts: Array<{ label: string; value: string }>;
  };
  branches: {
    attack: BranchEnPatch;
    defend: BranchEnPatch;
  };
  mitigation?: {
    title: string;
    vulnerableSnippet?: string;
    secureSnippet?: string;
    explanation: string;
  };
}
