import { arpSpoofingScenario } from "./arp-spoofing";
import { AUTH_PACK_SCENARIOS } from "./auth-pack";
import { c2LateralMovementScenario } from "./c2-lateral-movement";
import { CLOUD_PACK_SCENARIOS } from "./cloud-pack";
import { csrfTransferScenario } from "./csrf-transfer";
import { DEFENSE_PACK_SCENARIOS } from "./defense-pack";
import { dnsPoisoningScenario } from "./dns-poisoning";
import { jwtAlgNoneScenario } from "./jwt-alg-none";
import { NETWORK_PACK_SCENARIOS } from "./network-pack";
import { php2shellScenario } from "./php2shell";
import { s3PublicBucketScenario } from "./s3-public-bucket";
import { sqliAuthBypassScenario } from "./sqli-auth-bypass";
import { ssrfImdsScenario } from "./ssrf-imds";
import { ssrfInternalScenario } from "./ssrf-internal";
import { synFloodDdosScenario } from "./syn-flood-ddos";
import { WEB_PACK_SCENARIOS } from "./web-pack";
import { xssSessionHijackScenario } from "./xss-session-hijack";
import type { ScenarioDefinition, ScenarioMeta } from "@/types/scenario";

export const SCENARIOS: readonly ScenarioDefinition[] = [
  ssrfImdsScenario,
  ssrfInternalScenario,
  sqliAuthBypassScenario,
  php2shellScenario,
  xssSessionHijackScenario,
  jwtAlgNoneScenario,
  csrfTransferScenario,
  arpSpoofingScenario,
  dnsPoisoningScenario,
  synFloodDdosScenario,
  s3PublicBucketScenario,
  c2LateralMovementScenario,
  ...WEB_PACK_SCENARIOS,
  ...AUTH_PACK_SCENARIOS,
  ...NETWORK_PACK_SCENARIOS,
  ...CLOUD_PACK_SCENARIOS,
  ...DEFENSE_PACK_SCENARIOS,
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
