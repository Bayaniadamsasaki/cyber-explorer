import type { CompactEnTranslation } from "@/data/i18n/en/types";
import { translateNodeLabel } from "@/engine/localize/maps";
import { applyInspectorPatch } from "@/engine/localize/patches";
import type { ScenarioBranch, ScenarioDefinition } from "@/types/scenario";
import type { TopologyNodeId } from "@/types/topology";

function translateBranchNodes(
  labels: ScenarioBranch["nodeLabels"],
  overrides: CompactEnTranslation["nodeNames"]
): ScenarioBranch["nodeLabels"] {
  if (!labels) return undefined;
  const out: ScenarioBranch["nodeLabels"] = {};
  for (const [nodeId, val] of Object.entries(labels)) {
    if (!val) continue;
    out[nodeId as TopologyNodeId] = translateNodeLabel(
      val,
      overrides?.[nodeId as TopologyNodeId]
    );
  }
  return out;
}

export function applyCompactTranslation(
  scenario: ScenarioDefinition,
  en: CompactEnTranslation
): ScenarioDefinition {
  const atkBranch = scenario.branches.attack;
  const defBranch = scenario.branches.defend;
  const atkNodes = translateBranchNodes(atkBranch.nodeLabels, en.nodeNames);
  const defNodes = translateBranchNodes(defBranch.nodeLabels, en.nodeNames);

  const atkTargetId = atkBranch.steps[1]?.focusNodes[0] ?? atkBranch.nodes[2];
  const atkBackendId = atkBranch.nodes.length > 3 ? atkBranch.nodes[3] : undefined;
  const atkFirstNodeId = atkBranch.nodes[0];
  const atkTargetName = (atkTargetId && atkNodes?.[atkTargetId]?.name) ?? "Target";
  const atkFirstName =
    (atkFirstNodeId && atkNodes?.[atkFirstNodeId]?.name) ?? "Attacker";

  const defGuardId = defBranch.nodes[1];
  const defTargetId = defBranch.nodes[2];
  const firstInspector = atkBranch.events[0]?.inspector;

  const localizedFirstInspector = applyInspectorPatch(
    firstInspector,
    firstInspector?.kind === "http"
      ? {
          seenOn: `${atkFirstName} → ${atkTargetName}`,
          highlights:
            en.attackFlow.httpHighlightLabel ||
            en.attackFlow.httpHighlightExplanation
              ? [
                  {
                    label:
                      en.attackFlow.httpHighlightLabel ??
                      firstInspector.highlights[0]?.label ??
                      "",
                    explanation:
                      en.attackFlow.httpHighlightExplanation ??
                      firstInspector.highlights[0]?.explanation ??
                      "",
                  },
                ]
              : undefined,
        }
      : undefined
  );

  return {
    ...scenario,
    name: en.name ?? scenario.name,
    subtitle: en.subtitle,
    overview: {
      fullName: en.fullName,
      description: en.description,
      facts: [
        { label: "Target", value: en.targetLabel },
        { label: "Reference", value: scenario.tags.join(" · ") },
        { label: "Mitigation", value: en.mitigationSummary },
      ],
    },
    mitigation: scenario.mitigation
      ? {
          ...scenario.mitigation,
          title: en.mitigation.title,
          vulnerableSnippet:
            en.mitigation.vulnerableSnippet ??
            scenario.mitigation.vulnerableSnippet,
          secureSnippet:
            en.mitigation.secureSnippet ?? scenario.mitigation.secureSnippet,
          explanation: en.mitigation.explanation,
        }
      : undefined,
    branches: {
      attack: {
        ...atkBranch,
        nodeLabels: atkNodes,
        steps: [
          {
            ...atkBranch.steps[0],
            title: en.attackFlow.step1Title,
            summary: en.attackFlow.step1Summary,
            detail: en.attackFlow.step1Detail,
            nodeStates: {
              ...atkBranch.steps[0]?.nodeStates,
              [atkFirstNodeId]: { badge: en.attackFlow.step1Badge, tone: "attacker" },
              ...(atkTargetId ? { [atkTargetId]: { badge: "PROCESSING", tone: "target" } } : {}),
            },
            facts: [
              { label: "Protocol", value: atkBranch.steps[0]?.facts[0]?.value ?? "HTTPS" },
              { label: "Target", value: atkBranch.steps[0]?.facts[1]?.value ?? "" },
            ],
          },
          {
            ...atkBranch.steps[1],
            title: en.attackFlow.step2Title,
            summary: en.attackFlow.step2Summary,
            detail: en.attackFlow.step2Detail,
            nodeStates: {
              ...atkBranch.steps[1]?.nodeStates,
              ...(atkTargetId
                ? { [atkTargetId]: { badge: en.attackFlow.step2Badge, tone: "compromised" } }
                : {}),
              ...(atkBackendId
                ? { [atkBackendId]: { badge: "COMPROMISED", tone: "compromised" } }
                : {}),
            },
            facts: [
              { label: "Status", value: "Exploit Succeeded" },
              { label: "Impact", value: en.attackFlow.outroTitle },
            ],
          },
        ],
        events: [
          {
            ...atkBranch.events[0],
            packetLabel: en.attackFlow.packet1Label,
            row: {
              ...atkBranch.events[0].row,
              info: en.attackFlow.packet1Info,
              sizeLabel: en.attackFlow.packet1Size ?? atkBranch.events[0].row.sizeLabel,
            },
            inspector: localizedFirstInspector,
          },
          {
            ...atkBranch.events[1],
            packetLabel: en.attackFlow.packet2Label,
            row: {
              ...atkBranch.events[1].row,
              info: en.attackFlow.packet2Info,
              sizeLabel: en.attackFlow.packet2Size ?? atkBranch.events[1].row.sizeLabel,
            },
          },
        ],
        outro: {
          title: en.attackFlow.outroTitle,
          subtitle: en.attackFlow.outroSubtitle,
          summary: en.attackFlow.outroSummary,
          facts: [
            { label: "Severity", value: scenario.severity.toUpperCase() },
            { label: "Reference", value: scenario.tags[0] ?? "Security" },
          ],
        },
      },
      defend: {
        ...defBranch,
        nodeLabels: defNodes,
        steps: [
          {
            ...defBranch.steps[0],
            title: en.defendFlow.stepTitle,
            summary: en.defendFlow.stepSummary,
            detail: en.defendFlow.stepDetail,
            nodeStates: {
              ...defBranch.steps[0]?.nodeStates,
              ...(defGuardId ? { [defGuardId]: { badge: en.defendFlow.guardBadge, tone: "defense" } } : {}),
              ...(defTargetId ? { [defTargetId]: { badge: "PROTECTED", tone: "defense" } } : {}),
              siem: { badge: "SOC ALERT", tone: "defense" },
            },
            facts: [
              { label: "Sensor", value: en.defendFlow.sensor },
              { label: "Rule", value: defBranch.steps[0]?.facts[1]?.value ?? "" },
            ],
          },
        ],
        events: [
          {
            ...defBranch.events[0],
            packetLabel: en.attackFlow.packet1Label,
            row: {
              ...defBranch.events[0].row,
              info: en.attackFlow.packet1Info,
              sizeLabel: en.attackFlow.packet1Size ?? defBranch.events[0].row.sizeLabel,
            },
          },
          {
            ...defBranch.events[1],
            row: { ...defBranch.events[1].row, info: en.defendFlow.ruleName },
            inspector: applyInspectorPatch(defBranch.events[1]?.inspector, {
              telemetry: {
                sensor: en.defendFlow.sensor,
                ruleName: en.defendFlow.ruleName,
                matchedInput: en.defendFlow.matchedInput,
                explanation: en.defendFlow.explanation,
                mitigationHint: en.defendFlow.mitigationHint,
              },
            }),
          },
          {
            ...defBranch.events[2],
            packetLabel: en.defendFlow.blockPacketLabel,
            row: { ...defBranch.events[2].row, info: en.defendFlow.blockInfo },
          },
        ],
        outro: {
          title: en.defendFlow.outroTitle,
          subtitle: en.defendFlow.outroSubtitle,
          summary: en.defendFlow.outroSummary,
          facts: [
            { label: "Control", value: en.mitigationSummary },
            { label: "Rule ID", value: defBranch.outro.facts[1]?.value ?? "" },
          ],
        },
      },
    },
  };
}
