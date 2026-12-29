import { DEFENSE_PACK_1 } from "./packs/defense-1";
import { DEFENSE_PACK_2 } from "./packs/defense-2";
import { DEFENSE_PACK_3 } from "./packs/defense-3";
import type { ScenarioDefinition } from "@/types/scenario";

export const DEFENSE_PACK_SCENARIOS: readonly ScenarioDefinition[] = [
  ...DEFENSE_PACK_1,
  ...DEFENSE_PACK_2,
  ...DEFENSE_PACK_3,
];
