import type { ColorTone, InspectorPayload } from "./inspector";
import type { LinkKey, NodeSemanticTone, TopologyNodeId } from "./topology";

export type SecurityCategory =
  | "web"
  | "network"
  | "auth"
  | "cloud"
  | "defense";

/** 7 Cyber Kill Chain / ATT&CK-inspired stages for the Topbar phase indicator */
export type KillChainPhase = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type ScenarioMode = "attack" | "defend";

export type StageViewMode = "network" | "sequence";

export type PlaybackSpeed = 0.5 | 1 | 1.5 | 2;

export interface TrafficEvent {
  id: string;
  stepIndex: number;
  type: "packet" | "stream" | "note" | "alert" | "block";
  from: TopologyNodeId;
  /** Optional intermediate transit nodes (e.g. ["internet"] or ["waf"]) */
  via?: TopologyNodeId[];
  to: TopologyNodeId;
  tone: ColorTone;
  packetLabel: string;
  quick?: boolean;
  row: {
    no: number;
    timeSec: number;
    source: string;
    destination: string;
    protocol: string;
    info: string;
    sizeLabel: string;
    status: "normal" | "suspicious" | "exploit" | "blocked";
  };
  inspector?: InspectorPayload;
}

export interface ScenarioStep {
  index: number;
  title: string;
  summary: string;
  detail: string;
  killChainPhase: KillChainPhase;
  focusNodes: TopologyNodeId[];
  nodeStates?: Partial<
    Record<TopologyNodeId, { badge?: string; tone?: NodeSemanticTone }>
  >;
  facts: Array<{ label: string; value: string }>;
}

export interface ScenarioBranch {
  nodes: TopologyNodeId[];
  nodeLabels?: Partial<
    Record<TopologyNodeId, { name: string; address: string }>
  >;
  nodePositions?: Partial<
    Record<TopologyNodeId, { x: number; y: number }>
  >;
  latency: Partial<Record<LinkKey, number>>;
  steps: ScenarioStep[];
  events: TrafficEvent[];
  outro: {
    title: string;
    subtitle: string;
    summary: string;
    facts: Array<{ label: string; value: string }>;
  };
}

export interface MitigationCodeDiff {
  title: string;
  language: "typescript" | "sql" | "nginx" | "yaml" | "json";
  vulnerableSnippet: string;
  secureSnippet: string;
  explanation: string;
}

export interface ScenarioMeta {
  id: string;
  name: string;
  subtitle: string;
  category: SecurityCategory;
  severity: "low" | "medium" | "high" | "critical";
  primaryPhase: KillChainPhase;
  tags: string[];
}

export interface ScenarioDefinition extends ScenarioMeta {
  overview: {
    fullName: string;
    description: string;
    facts: Array<{ label: string; value: string }>;
  };
  legend: Array<{ tone: ColorTone; label: string }>;
  branches: Record<ScenarioMode, ScenarioBranch>;
  mitigation?: MitigationCodeDiff;
}

export interface ScenarioProgress {
  visitedSteps: number[];
  completedAttack: boolean;
  completedDefend: boolean;
}
