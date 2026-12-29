import type { ScenarioDefinition } from "@/types/scenario";
import { WEB_PACK_1 } from "./packs/web-1";
import { WEB_PACK_2 } from "./packs/web-2";
import { WEB_PACK_3 } from "./packs/web-3";
import { WEB_PACK_4 } from "./packs/web-4";
import { WEB_PACK_5 } from "./packs/web-5";

export const WEB_PACK_SCENARIOS: readonly ScenarioDefinition[] = [
  ...WEB_PACK_1,
  ...WEB_PACK_2,
  ...WEB_PACK_3,
  ...WEB_PACK_4,
  ...WEB_PACK_5,
];
