import type { CompactEnTranslation } from "./types";
import { DEFENSE_PACK_EN_1 } from "./packs/defense-1";
import { DEFENSE_PACK_EN_2 } from "./packs/defense-2";
import { DEFENSE_PACK_EN_3 } from "./packs/defense-3";

export const DEFENSE_PACK_EN: Record<string, CompactEnTranslation> = {
  ...DEFENSE_PACK_EN_1,
  ...DEFENSE_PACK_EN_2,
  ...DEFENSE_PACK_EN_3,
};
