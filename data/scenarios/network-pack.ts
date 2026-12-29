import { NETWORK_PACK_1 } from "./packs/network-1";
import { NETWORK_PACK_2 } from "./packs/network-2";
import { NETWORK_PACK_3 } from "./packs/network-3";
import type { ScenarioDefinition } from "@/types/scenario";

export const NETWORK_PACK_SCENARIOS: readonly ScenarioDefinition[] = [
  ...NETWORK_PACK_1,
  ...NETWORK_PACK_2,
  ...NETWORK_PACK_3,
];
