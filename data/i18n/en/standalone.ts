import { STANDALONE_INFRA_EN } from "./standalone-infra";
import { STANDALONE_WEB_EN } from "./standalone-web";
import type { FullEnTranslation } from "./types";

export const STANDALONE_EN: Record<string, FullEnTranslation> = {
  ...STANDALONE_WEB_EN,
  ...STANDALONE_INFRA_EN,
};
