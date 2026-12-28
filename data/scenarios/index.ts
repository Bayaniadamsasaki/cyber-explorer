import { arpSpoofingScenario } from "./arp-spoofing";
import { c2LateralMovementScenario } from "./c2-lateral-movement";
import { csrfTransferScenario } from "./csrf-transfer";
import { dnsPoisoningScenario } from "./dns-poisoning";
import { jwtAlgNoneScenario } from "./jwt-alg-none";
import { s3PublicBucketScenario } from "./s3-public-bucket";
import { sqliAuthBypassScenario } from "./sqli-auth-bypass";
import { ssrfImdsScenario } from "./ssrf-imds";
import { synFloodDdosScenario } from "./syn-flood-ddos";
import { xssSessionHijackScenario } from "./xss-session-hijack";
import type { ScenarioDefinition, ScenarioMeta } from "@/types/scenario";

export const SCENARIOS: readonly ScenarioDefinition[] = [
  ssrfImdsScenario,
  sqliAuthBypassScenario,
  xssSessionHijackScenario,
  jwtAlgNoneScenario,
  csrfTransferScenario,
  arpSpoofingScenario,
  dnsPoisoningScenario,
  synFloodDdosScenario,
  s3PublicBucketScenario,
  c2LateralMovementScenario,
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
