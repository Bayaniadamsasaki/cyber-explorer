import { arpSpoofingScenario } from "./arp-spoofing";
import { sqliAuthBypassScenario } from "./sqli-auth-bypass";
import { ssrfImdsScenario } from "./ssrf-imds";
import type { ScenarioDefinition, ScenarioMeta } from "@/types/scenario";

export const SCENARIOS: readonly ScenarioDefinition[] = [
  ssrfImdsScenario,
  sqliAuthBypassScenario,
  arpSpoofingScenario,
];

export const SCENARIO_MAP: Record<string, ScenarioDefinition> = Object.fromEntries(
  SCENARIOS.map((scenario) => [scenario.id, scenario])
);

export const SCENARIO_META_LIST: readonly ScenarioMeta[] = SCENARIOS.map(
  ({ id, name, subtitle, category, severity, primaryPhase, tags }) => ({
    id,
    name,
    subtitle,
    category,
    severity,
    primaryPhase,
    tags,
  })
);
