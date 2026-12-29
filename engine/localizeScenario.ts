import { AUTH_PACK_EN } from "@/data/i18n/en/auth-pack";
import { CLOUD_PACK_EN } from "@/data/i18n/en/cloud-pack";
import { DEFENSE_PACK_EN } from "@/data/i18n/en/defense-pack";
import { NETWORK_PACK_EN } from "@/data/i18n/en/network-pack";
import { STANDALONE_EN } from "@/data/i18n/en/standalone";
import type { CompactEnTranslation } from "@/data/i18n/en/types";
import { WEB_PACK_EN } from "@/data/i18n/en/web-pack";
import { applyCompactTranslation } from "@/engine/localize/compact";
import { applyFullTranslation } from "@/engine/localize/patches";
import type { LocaleMode } from "@/engine/storage";
import type { ScenarioDefinition } from "@/types/scenario";

const COMPACT_EN_MAP: Record<string, CompactEnTranslation> = {
  ...WEB_PACK_EN,
  ...AUTH_PACK_EN,
  ...NETWORK_PACK_EN,
  ...CLOUD_PACK_EN,
  ...DEFENSE_PACK_EN,
};

export function localizeScenario(
  scenario: ScenarioDefinition,
  locale: LocaleMode
): ScenarioDefinition {
  if (locale === "id") return scenario;
  const fullEn = STANDALONE_EN[scenario.id];
  if (fullEn) return applyFullTranslation(scenario, fullEn);
  const compactEn = COMPACT_EN_MAP[scenario.id];
  if (compactEn) return applyCompactTranslation(scenario, compactEn);
  return scenario;
}

export function localizeScenarios(
  scenarios: readonly ScenarioDefinition[],
  locale: LocaleMode
): readonly ScenarioDefinition[] {
  if (locale === "id") return scenarios;
  return scenarios.map((scenario) => localizeScenario(scenario, locale));
}
