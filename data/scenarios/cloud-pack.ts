import { CLOUD_PACK_1 } from "./packs/cloud-1";
import { CLOUD_PACK_2 } from "./packs/cloud-2";
import { CLOUD_PACK_3 } from "./packs/cloud-3";
import type { ScenarioDefinition } from "@/types/scenario";

export const CLOUD_PACK_SCENARIOS: readonly ScenarioDefinition[] = [
  ...CLOUD_PACK_1,
  ...CLOUD_PACK_2,
  ...CLOUD_PACK_3,
];
