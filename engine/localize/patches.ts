import type {
  BranchEnPatch,
  FullEnTranslation,
  InspectorEnPatch,
} from "@/data/i18n/en/types";
import {
  translateNodeLabel,
  translateWirePayloadToEn,
  translateWireText,
} from "@/engine/localize/maps";
import type { InspectorPayload } from "@/types/inspector";
import type { ScenarioBranch, ScenarioDefinition } from "@/types/scenario";
import type { TopologyNodeId } from "@/types/topology";

export function applyInspectorPatch(
  inspector: InspectorPayload | undefined,
  patch: InspectorEnPatch | undefined
): InspectorPayload | undefined {
  if (!inspector) return undefined;
  if (inspector.kind === "wire") {
    const baseWire = translateWirePayloadToEn(inspector);
    if (!patch) return baseWire;
    return {
      ...baseWire,
      seenOn: patch.seenOn ?? baseWire.seenOn,
      layers: baseWire.layers.map((layer) => {
        const lp = patch.wireLayers?.[layer.id];
        return lp
          ? { ...layer, name: lp.name ?? layer.name, summary: lp.summary ?? layer.summary }
          : layer;
      }),
      fields: baseWire.fields.map((field, idx) => {
        const fp = patch.wireFields?.[idx];
        return fp
          ? {
              ...field,
              name: fp.name ?? field.name,
              value: fp.value ?? field.value,
              note: fp.note ?? field.note,
            }
          : field;
      }),
    };
  }
  if (!patch) return inspector;
  if (inspector.kind === "http") {
    return {
      ...inspector,
      seenOn: patch.seenOn ?? translateWireText(inspector.seenOn),
      highlights: inspector.highlights.map((h, idx) => {
        const hp = patch.highlights?.[idx];
        return hp ? { ...h, label: hp.label, explanation: hp.explanation } : h;
      }),
      decodedSections: inspector.decodedSections?.map((sec, sIdx) => {
        const sp = patch.decodedSections?.[sIdx];
        if (!sp) return sec;
        return {
          title: sp.title,
          entries: sec.entries.map((entry, eIdx) => {
            const ep = sp.entries[eIdx];
            return ep
              ? {
                  ...entry,
                  key: ep.key ?? entry.key,
                  value: ep.value ?? entry.value,
                  note: ep.note ?? entry.note,
                }
              : entry;
          }),
        };
      }),
    };
  }
  return {
    ...inspector,
    sensor: patch.telemetry?.sensor ?? inspector.sensor,
    ruleName: patch.telemetry?.ruleName ?? inspector.ruleName,
    matchedInput: patch.telemetry?.matchedInput ?? inspector.matchedInput,
    explanation: patch.telemetry?.explanation ?? inspector.explanation,
    mitigationHint: patch.telemetry?.mitigationHint ?? inspector.mitigationHint,
  };
}

export function applyBranchPatch(
  branch: ScenarioBranch,
  patch: BranchEnPatch
): ScenarioBranch {
  const localizedNodeLabels: Partial<
    Record<TopologyNodeId, { name: string; address: string }>
  > = {};
  if (branch.nodeLabels) {
    for (const [nodeId, val] of Object.entries(branch.nodeLabels)) {
      if (!val) continue;
      localizedNodeLabels[nodeId as TopologyNodeId] = translateNodeLabel(
        val,
        patch.nodeLabels?.[nodeId]
      );
    }
  }

  return {
    ...branch,
    nodeLabels: branch.nodeLabels ? localizedNodeLabels : undefined,
    steps: branch.steps.map((step, idx) => {
      const sp = patch.steps[idx];
      if (!sp) return step;
      const nextNodeStates = step.nodeStates ? { ...step.nodeStates } : undefined;
      if (nextNodeStates && sp.nodeStates) {
        for (const [nodeId, badge] of Object.entries(sp.nodeStates)) {
          const id = nodeId as TopologyNodeId;
          if (nextNodeStates[id]) {
            nextNodeStates[id] = { ...nextNodeStates[id], badge };
          }
        }
      }
      return {
        ...step,
        title: sp.title,
        summary: sp.summary,
        detail: sp.detail,
        nodeStates: nextNodeStates,
        facts: sp.facts,
      };
    }),
    events: branch.events.map((ev) => {
      const ep = patch.events[ev.id];
      return {
        ...ev,
        packetLabel: ep?.packetLabel ?? ev.packetLabel,
        row: {
          ...ev.row,
          source: ep?.source ?? ev.row.source,
          destination: ep?.destination ?? ev.row.destination,
          info: ep?.info ?? ev.row.info,
          sizeLabel: ep?.sizeLabel ?? ev.row.sizeLabel,
        },
        inspector: applyInspectorPatch(ev.inspector, ep?.inspector),
      };
    }),
    outro: patch.outro,
  };
}

export function applyFullTranslation(
  scenario: ScenarioDefinition,
  en: FullEnTranslation
): ScenarioDefinition {
  return {
    ...scenario,
    name: en.name ?? scenario.name,
    subtitle: en.subtitle,
    overview: {
      fullName: en.overview.fullName,
      description: en.overview.description,
      facts: en.overview.facts,
    },
    branches: {
      attack: applyBranchPatch(scenario.branches.attack, en.branches.attack),
      defend: applyBranchPatch(scenario.branches.defend, en.branches.defend),
    },
    mitigation:
      scenario.mitigation && en.mitigation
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
        : scenario.mitigation,
  };
}
