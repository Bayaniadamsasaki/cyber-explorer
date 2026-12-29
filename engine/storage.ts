import type { PlaybackSpeed, ScenarioProgress } from "@/types/scenario";

const KEYS = {
  theme: "cyber-explorer:theme",
  locale: "cyber-explorer:locale",
  speed: "cyber-explorer:speed",
  progress: "cyber-explorer:progress:v1",
} as const;

export type ThemeMode = "light" | "dark";
export type LocaleMode = "id" | "en";

export function readStoredLocale(): LocaleMode | null {
  if (typeof window === "undefined") return null;
  try {
    const val = window.localStorage.getItem(KEYS.locale);
    return val === "id" || val === "en" ? val : null;
  } catch {
    return null;
  }
}

export function writeStoredLocale(locale: LocaleMode): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEYS.locale, locale);
  } catch {
    // Ignore
  }
}

export function readStoredTheme(): ThemeMode | null {
  if (typeof window === "undefined") return null;
  try {
    const val = window.localStorage.getItem(KEYS.theme);
    return val === "dark" || val === "light" ? val : null;
  } catch {
    return null;
  }
}

export function writeStoredTheme(theme: ThemeMode): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEYS.theme, theme);
  } catch {
    // Ignore storage quota / private mode failures
  }
}

export function readStoredSpeed(): PlaybackSpeed {
  if (typeof window === "undefined") return 1;
  try {
    const val = Number(window.localStorage.getItem(KEYS.speed));
    if (val === 0.5 || val === 1 || val === 1.5 || val === 2) return val;
    return 1;
  } catch {
    return 1;
  }
}

export function writeStoredSpeed(speed: PlaybackSpeed): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEYS.speed, String(speed));
  } catch {
    // Ignore
  }
}

export function readProgressMap(): Record<string, ScenarioProgress> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(KEYS.progress);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, ScenarioProgress>;
  } catch {
    return {};
  }
}

export function writeProgressMap(map: Record<string, ScenarioProgress>): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEYS.progress, JSON.stringify(map));
  } catch {
    // Ignore
  }
}
