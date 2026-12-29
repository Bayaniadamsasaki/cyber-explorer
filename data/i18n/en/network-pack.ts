import type { CompactEnTranslation } from "./types";
import { NETWORK_PACK_EN_1 } from "./packs/network-1";
import { NETWORK_PACK_EN_2 } from "./packs/network-2";
import { NETWORK_PACK_EN_3 } from "./packs/network-3";

export const NETWORK_PACK_EN: Record<string, CompactEnTranslation> = {
  ...NETWORK_PACK_EN_1,
  ...NETWORK_PACK_EN_2,
  ...NETWORK_PACK_EN_3,
};
