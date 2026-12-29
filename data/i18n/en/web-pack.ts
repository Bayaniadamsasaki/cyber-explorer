import type { CompactEnTranslation } from "./types";
import { WEB_PACK_EN_1 } from "./packs/web-1";
import { WEB_PACK_EN_2 } from "./packs/web-2";
import { WEB_PACK_EN_3 } from "./packs/web-3";
import { WEB_PACK_EN_4 } from "./packs/web-4";

export const WEB_PACK_EN: Record<string, CompactEnTranslation> = {
  ...WEB_PACK_EN_1,
  ...WEB_PACK_EN_2,
  ...WEB_PACK_EN_3,
  ...WEB_PACK_EN_4,
};
