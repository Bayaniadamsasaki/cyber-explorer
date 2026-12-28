import type {
  ColorTone,
  HttpPayload,
  TelemetryPayload,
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

function buildHttpInspector(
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

export function createScenario(spec: CompactScenarioSpec): ScenarioDefinition {
  const atk = spec.attackerNode ?? {
    id: "attacker" as TopologyNodeId,
    name: "Penyerang",
    address: "198.51.100.44",
  };
  const transit = spec.transitNode ?? {
    id: "internet" as TopologyNodeId,
    name: "Internet",
    address: "Jalur Publik",
  };
  const target = spec.targetNode;
  const backend = spec.backendNode;
  const guard = spec.defenseNode ?? {
    id: "waf" as TopologyNodeId,
    name: "WAF / Guard",
    address: "203.0.113.5",
  };
  const siem: { id: TopologyNodeId; name: string; address: string } = {
    id: "siem",
    name: "SIEM / SOC",
    address: "10.0.99.50",
  };

  const attackNodes: TopologyNodeId[] = Array.from(
    new Set([
      atk.id,
      transit.id,
      target.id,
      ...(backend ? [backend.id] : []),
    ])
  );

  const defendNodes: TopologyNodeId[] = Array.from(
    new Set([atk.id, guard.id, target.id, siem.id])
  );

  const legend: Array<{ tone: ColorTone; label: string }> = [
    { tone: "amber", label: "Payload / Probe" },
    { tone: "red", label: "Eksploitasi / Dampak" },
    { tone: "green", label: "Diblokir / Aman" },
    { tone: "violet", label: "Alert SIEM" },
  ];

  const telemetry: TelemetryPayload = {
    kind: "telemetry",
    sensor: spec.defendFlow.sensor,
    action: "BLOCK",
    severity: spec.severity,
    ruleId: spec.defendFlow.ruleId,
    ruleName: spec.defendFlow.ruleName,
    matchedInput: spec.defendFlow.matchedInput,
    explanation: spec.defendFlow.explanation,
    mitigationHint: spec.defendFlow.mitigationHint,
  };

  const firstInspector = spec.attackFlow.wireAttack
    ? spec.attackFlow.wireAttack
    : spec.attackFlow.httpAttack
      ? buildHttpInspector(`${atk.name} → ${target.name}`, spec.attackFlow.httpAttack)
      : undefined;

  return {
    id: spec.id,
    name: spec.name,
    subtitle: spec.subtitle,
    category: spec.category,
    severity: spec.severity,
    primaryPhase: spec.primaryPhase,
    tags: spec.tags,
    overview: {
      fullName: spec.fullName,
      description: spec.description,
      facts: [
        { label: "Target", value: spec.targetLabel },
        { label: "Referensi", value: spec.tags.join(" · ") },
        { label: "Mitigasi", value: spec.mitigationSummary },
      ],
    },
    legend,
    mitigation: spec.mitigation,
    branches: {
      attack: {
        nodes: attackNodes,
        nodeLabels: {
          [atk.id]: { name: atk.name, address: atk.address },
          [transit.id]: { name: transit.name, address: transit.address },
          [target.id]: { name: target.name, address: target.address },
          ...(backend
            ? { [backend.id]: { name: backend.name, address: backend.address } }
            : {}),
        },
        latency: {
          [`${atk.id}-${transit.id}`]: 0.015,
          [`${transit.id}-${target.id}`]: 0.018,
          ...(backend ? { [`${target.id}-${backend.id}`]: 0.004 } : {}),
        },
        steps: [
          {
            index: 0,
            title: spec.attackFlow.step1Title,
            summary: spec.attackFlow.step1Summary,
            detail: spec.attackFlow.step1Detail,
            killChainPhase: spec.primaryPhase,
            focusNodes: [atk.id, transit.id, target.id],
            nodeStates: {
              [atk.id]: { badge: spec.attackFlow.step1Badge, tone: "attacker" },
              [target.id]: { badge: "MEMPROSES", tone: "target" },
            },
            facts: [
              { label: "Protokol", value: spec.attackFlow.packet1Proto },
              { label: "Target", value: target.address },
            ],
          },
          {
            index: 1,
            title: spec.attackFlow.step2Title,
            summary: spec.attackFlow.step2Summary,
            detail: spec.attackFlow.step2Detail,
            killChainPhase: 7,
            focusNodes: backend ? [target.id, backend.id, atk.id] : attackNodes,
            nodeStates: {
              [target.id]: { badge: spec.attackFlow.step2Badge, tone: "compromised" },
              ...(backend
                ? { [backend.id]: { badge: "TERDAMPAK", tone: "compromised" } }
                : {}),
            },
            facts: [
              { label: "Status", value: "Eksploitasi Berhasil" },
              { label: "Dampak", value: spec.attackFlow.outroTitle },
            ],
          },
        ],
        events: [
          {
            id: `${spec.id}-atk-1`,
            stepIndex: 0,
            type: "packet",
            from: atk.id,
            via: atk.id !== transit.id && target.id !== transit.id ? [transit.id] : undefined,
            to: target.id,
            tone: "amber",
            packetLabel: spec.attackFlow.packet1Label,
            row: {
              no: 1,
              timeSec: 0.0,
              source: atk.address,
              destination: target.address,
              protocol: spec.attackFlow.packet1Proto,
              info: spec.attackFlow.packet1Info,
              sizeLabel: spec.attackFlow.packet1Size,
              status: "suspicious",
            },
            inspector: firstInspector,
          },
          {
            id: `${spec.id}-atk-2`,
            stepIndex: 1,
            type: "packet",
            from: backend ? target.id : target.id,
            via: !backend && atk.id !== transit.id && target.id !== transit.id ? [transit.id] : undefined,
            to: backend ? backend.id : atk.id,
            tone: "red",
            packetLabel: spec.attackFlow.packet2Label,
            row: {
              no: 2,
              timeSec: 0.042,
              source: target.address,
              destination: backend ? backend.address : atk.address,
              protocol: spec.attackFlow.packet2Proto,
              info: spec.attackFlow.packet2Info,
              sizeLabel: spec.attackFlow.packet2Size,
              status: "exploit",
            },
          },
        ],
        outro: {
          title: spec.attackFlow.outroTitle,
          subtitle: spec.attackFlow.outroSubtitle,
          summary: spec.attackFlow.outroSummary,
          facts: [
            { label: "Severity", value: spec.severity.toUpperCase() },
            { label: "Referensi", value: spec.tags[0] ?? "Security" },
          ],
        },
      },
      defend: {
        nodes: defendNodes,
        nodeLabels: {
          [atk.id]: { name: atk.name, address: atk.address },
          [guard.id]: { name: guard.name, address: guard.address },
          [target.id]: { name: target.name, address: target.address },
          siem: { name: siem.name, address: siem.address },
        },
        latency: {
          [`${atk.id}-${guard.id}`]: 0.014,
          [`${guard.id}-${target.id}`]: 0.004,
          [`${target.id}-siem`]: 0.005,
        },
        steps: [
          {
            index: 0,
            title: spec.defendFlow.stepTitle,
            summary: spec.defendFlow.stepSummary,
            detail: spec.defendFlow.stepDetail,
            killChainPhase: spec.primaryPhase,
            focusNodes: defendNodes,
            nodeStates: {
              [guard.id]: { badge: spec.defendFlow.guardBadge, tone: "defense" },
              [target.id]: { badge: "TERLINDUNGI", tone: "defense" },
              siem: { badge: "ALERT SOC", tone: "defense" },
            },
            facts: [
              { label: "Sensor", value: spec.defendFlow.sensor },
              { label: "Rule", value: spec.defendFlow.ruleId },
            ],
          },
        ],
        events: [
          {
            id: `${spec.id}-def-1`,
            stepIndex: 0,
            type: "packet",
            from: atk.id,
            via: atk.id !== guard.id && target.id !== guard.id ? [guard.id] : undefined,
            to: target.id,
            tone: "amber",
            packetLabel: spec.attackFlow.packet1Label,
            row: {
              no: 1,
              timeSec: 0.0,
              source: atk.address,
              destination: target.address,
              protocol: spec.attackFlow.packet1Proto,
              info: spec.attackFlow.packet1Info,
              sizeLabel: spec.attackFlow.packet1Size,
              status: "suspicious",
            },
          },
          {
            id: `${spec.id}-def-2`,
            stepIndex: 0,
            type: "alert",
            from: target.id,
            to: "siem",
            tone: "violet",
            packetLabel: `Alert ${spec.defendFlow.ruleId}`,
            row: {
              no: 2,
              timeSec: 0.022,
              source: target.address,
              destination: siem.address,
              protocol: "SYSLOG",
              info: spec.defendFlow.ruleName,
              sizeLabel: "228 B",
              status: "blocked",
            },
            inspector: telemetry,
          },
          {
            id: `${spec.id}-def-3`,
            stepIndex: 0,
            type: "block",
            from: target.id,
            via: atk.id !== guard.id && target.id !== guard.id ? [guard.id] : undefined,
            to: atk.id,
            tone: "green",
            packetLabel: spec.defendFlow.blockPacketLabel,
            row: {
              no: 3,
              timeSec: 0.04,
              source: target.address,
              destination: atk.address,
              protocol: spec.defendFlow.blockProto,
              info: spec.defendFlow.blockInfo,
              sizeLabel: "160 B",
              status: "blocked",
            },
          },
        ],
        outro: {
          title: spec.defendFlow.outroTitle,
          subtitle: spec.defendFlow.outroSubtitle,
          summary: spec.defendFlow.outroSummary,
          facts: [
            { label: "Kontrol", value: spec.mitigationSummary },
            { label: "Rule ID", value: spec.defendFlow.ruleId },
          ],
        },
      },
    },
  };
}
