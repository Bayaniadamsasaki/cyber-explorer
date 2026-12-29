import { buildAttackBranch, buildDefendBranch } from "./factoryBranches";
import type { CompactScenarioSpec, FactoryNodeRef } from "./factoryTypes";
import type { ColorTone } from "@/types/inspector";
import type { ScenarioDefinition } from "@/types/scenario";

export type { CompactScenarioSpec };

export function createScenario(spec: CompactScenarioSpec): ScenarioDefinition {
  const atk: FactoryNodeRef = spec.attackerNode ?? {
    id: "attacker",
    name: "Penyerang",
    address: "198.51.100.44",
  };
  const transit: FactoryNodeRef = spec.transitNode ?? {
    id: "internet",
    name: "Internet",
    address: "Jalur Publik",
  };
  const target: FactoryNodeRef = spec.targetNode;
  const backend: FactoryNodeRef | undefined = spec.backendNode;
  const guard: FactoryNodeRef = spec.defenseNode ?? {
    id: "waf",
    name: "WAF / Guard",
    address: "203.0.113.5",
  };
  const siem: FactoryNodeRef = {
    id: "siem",
    name: "SIEM / SOC",
    address: "10.0.99.50",
  };

  const legend: Array<{ tone: ColorTone; label: string }> = [
    { tone: "amber", label: "Payload / Probe" },
    { tone: "red", label: "Eksploitasi / Dampak" },
    { tone: "green", label: "Diblokir / Aman" },
    { tone: "violet", label: "Alert SIEM" },
  ];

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
      attack: buildAttackBranch(spec, atk, transit, target, backend),
      defend: buildDefendBranch(spec, atk, guard, target, siem),
    },
  };
}
