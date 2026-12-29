import type { ScenarioDefinition } from "@/types/scenario";
import { AUTH_PACK_1 } from "./packs/auth-1";
import { AUTH_PACK_2 } from "./packs/auth-2";
import { AUTH_PACK_3 } from "./packs/auth-3";
import { AUTH_PACK_4 } from "./packs/auth-4";

export const AUTH_PACK_SCENARIOS: readonly ScenarioDefinition[] = [
  ...AUTH_PACK_1,
  ...AUTH_PACK_2,
  ...AUTH_PACK_3,
  ...AUTH_PACK_4,
];
