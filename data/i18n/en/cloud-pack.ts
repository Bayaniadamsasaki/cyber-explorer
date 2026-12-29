import type { CompactEnTranslation } from "./types";
import { CLOUD_PACK_EN_1 } from "./packs/cloud-1";
import { CLOUD_PACK_EN_2 } from "./packs/cloud-2";
import { CLOUD_PACK_EN_3 } from "./packs/cloud-3";

export const CLOUD_PACK_EN: Record<string, CompactEnTranslation> = {
  ...CLOUD_PACK_EN_1,
  ...CLOUD_PACK_EN_2,
  ...CLOUD_PACK_EN_3,
};
