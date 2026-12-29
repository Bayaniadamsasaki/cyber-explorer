import type { ScenarioDefinition } from "@/types/scenario";

export type SeverityLevel = ScenarioDefinition["severity"];
export type SeverityFilter = "all" | SeverityLevel;

export const SEVERITY_META: Record<
  SeverityLevel,
  {
    label: string;
    text: string;
    bg: string;
    border: string;
    dot: string;
    activeBtn: string;
  }
> = {
  critical: {
    label: "Critical",
    text: "text-(--red)",
    bg: "bg-[color-mix(in_srgb,var(--red)_15%,var(--panel-hi))]",
    border: "border-[color-mix(in_srgb,var(--red)_42%,var(--line-mid))]",
    dot: "bg-(--red)",
    activeBtn: "btn-3d-red",
  },
  high: {
    label: "High",
    text: "text-(--amber)",
    bg: "bg-[color-mix(in_srgb,var(--amber)_16%,var(--panel-hi))]",
    border: "border-[color-mix(in_srgb,var(--amber)_45%,var(--line-mid))]",
    dot: "bg-(--amber)",
    activeBtn: "btn-3d-amber",
  },
  medium: {
    label: "Medium",
    text: "text-(--blue)",
    bg: "bg-[color-mix(in_srgb,var(--blue)_15%,var(--panel-hi))]",
    border: "border-[color-mix(in_srgb,var(--blue)_42%,var(--line-mid))]",
    dot: "bg-(--blue)",
    activeBtn: "btn-3d-blue",
  },
  low: {
    label: "Low",
    text: "text-(--grey)",
    bg: "bg-[color-mix(in_srgb,var(--grey)_14%,var(--panel-hi))]",
    border: "border-[color-mix(in_srgb,var(--grey)_38%,var(--line-mid))]",
    dot: "bg-(--grey)",
    activeBtn: "btn-3d-accent",
  },
};
