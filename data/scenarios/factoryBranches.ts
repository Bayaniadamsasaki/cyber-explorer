import {
  buildHttpInspector,
  type CompactScenarioSpec,
  type FactoryNodeRef,
} from "./factoryTypes";
import type { TelemetryPayload } from "@/types/inspector";
import type { ScenarioBranch } from "@/types/scenario";
import type { TopologyNodeId } from "@/types/topology";

export function buildAttackBranch(
  spec: CompactScenarioSpec,
  atk: FactoryNodeRef,
  transit: FactoryNodeRef,
  target: FactoryNodeRef,
  backend?: FactoryNodeRef
): ScenarioBranch {
  const attackNodes: TopologyNodeId[] = Array.from(
    new Set([atk.id, transit.id, target.id, ...(backend ? [backend.id] : [])])
  );

  const firstInspector = spec.attackFlow.wireAttack
    ? spec.attackFlow.wireAttack
    : spec.attackFlow.httpAttack
      ? buildHttpInspector(`${atk.name} → ${target.name}`, spec.attackFlow.httpAttack)
      : undefined;

  return {
    nodes: attackNodes,
    nodeLabels: {
      [atk.id]: { name: atk.name, address: atk.address },
      [transit.id]: { name: transit.name, address: transit.address },
      [target.id]: { name: target.name, address: target.address },
      ...(backend ? { [backend.id]: { name: backend.name, address: backend.address } } : {}),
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
          ...(backend ? { [backend.id]: { badge: "TERDAMPAK", tone: "compromised" } } : {}),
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
        from: target.id,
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
  };
}

export function buildDefendBranch(
  spec: CompactScenarioSpec,
  atk: FactoryNodeRef,
  guard: FactoryNodeRef,
  target: FactoryNodeRef,
  siem: FactoryNodeRef
): ScenarioBranch {
  const defendNodes: TopologyNodeId[] = Array.from(
    new Set([atk.id, guard.id, target.id, siem.id])
  );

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

  return {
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
  };
}
