import type { CompactEnTranslation } from "./types";
import { AUTH_PACK_EN_1 } from "./packs/auth-1";
import { AUTH_PACK_EN_2 } from "./packs/auth-2";
import { AUTH_PACK_EN_3 } from "./packs/auth-3";
import { AUTH_PACK_EN_4 } from "./packs/auth-4";

export const AUTH_PACK_EN: Record<string, CompactEnTranslation> = {
  ...AUTH_PACK_EN_1,
  ...AUTH_PACK_EN_2,
  ...AUTH_PACK_EN_3,
  ...AUTH_PACK_EN_4,
};
