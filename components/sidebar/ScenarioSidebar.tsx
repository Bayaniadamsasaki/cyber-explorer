"use client";

import { useMemo, useState } from "react";
import { COMPACT_CATEGORY_LABELS, UI_TEXT } from "@/engine/i18n";
import type { LocaleMode } from "@/engine/storage";
import type {
  ScenarioBranch,
  ScenarioDefinition,
  ScenarioMode,
  ScenarioProgress,
  SecurityCategory,
} from "@/types/scenario";

interface ScenarioSidebarProps {
  scenarios: readonly ScenarioDefinition[];
  activeScenarioId: string;
  activeMode: ScenarioMode;
  activeStep: number;
  started: boolean;
  done: boolean;
  activeBranch: ScenarioBranch;
  progressMap: Record<string, ScenarioProgress>;
  locale: LocaleMode;
  onSelectScenario: (id: string, stepIndex?: number) => void;
  onCloseDrawer?: () => void;
}

type SeverityLevel = ScenarioDefinition["severity"];
type SeverityFilter = "all" | SeverityLevel;

const SEVERITY_META: Record<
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

export function ScenarioSidebar({
  scenarios,
  activeScenarioId,
  activeMode,
  activeStep,
  started,
  done,
  activeBranch,
  progressMap,
  locale,
  onSelectScenario,
  onCloseDrawer,
}: ScenarioSidebarProps) {
  const t = UI_TEXT[locale];
  const catLabels = COMPACT_CATEGORY_LABELS[locale];
  const [categoryFilter, setCategoryFilter] = useState<"all" | SecurityCategory>("all");
  const [severityFilter, setSeverityFilter] = useState<SeverityFilter>("all");

  const categoryOrder = useMemo(() => {
    const seen = new Set<SecurityCategory>();
    const list: SecurityCategory[] = [];
    for (const s of scenarios) {
      if (!seen.has(s.category)) {
        seen.add(s.category);
        list.push(s.category);
      }
    }
    return list;
  }, [scenarios]);

  const categoryCounts = useMemo(() => {
    const base =
      severityFilter === "all"
        ? scenarios
        : scenarios.filter((s) => s.severity === severityFilter);
    const counts: Partial<Record<SecurityCategory, number>> = {};
    for (const s of base) {
      counts[s.category] = (counts[s.category] ?? 0) + 1;
    }
    return { total: base.length, byCategory: counts };
  }, [scenarios, severityFilter]);

  const severityCounts = useMemo(() => {
    const base =
      categoryFilter === "all"
        ? scenarios
        : scenarios.filter((s) => s.category === categoryFilter);
    const counts: Record<SeverityLevel, number> = {
      critical: 0,
      high: 0,
      medium: 0,
      low: 0,
    };
    for (const s of base) {
      counts[s.severity] += 1;
    }
    return { total: base.length, bySeverity: counts };
  }, [scenarios, categoryFilter]);

  const hasLowSeverity = useMemo(
    () => scenarios.some((s) => s.severity === "low"),
    [scenarios]
  );

  const filtered = useMemo(
    () =>
      scenarios.filter((s) => {
        const matchCat = categoryFilter === "all" || s.category === categoryFilter;
        const matchSev = severityFilter === "all" || s.severity === severityFilter;
        return matchCat && matchSev;
      }),
    [scenarios, categoryFilter, severityFilter]
  );

  const filterItems: Array<{
    key: "all" | SecurityCategory;
    label: string;
    count: number;
  }> = [
    { key: "all", label: t.allCaps, count: categoryCounts.total },
    ...categoryOrder.map((cat) => ({
      key: cat,
      label: catLabels[cat],
      count: categoryCounts.byCategory[cat] ?? 0,
    })),
  ];

  const severityItems: Array<{
    key: SeverityFilter;
    label: string;
    count: number;
    dotClass: string;
    activeClass: string;
  }> = [
    {
      key: "all",
      label: t.allTitle,
      count: severityCounts.total,
      dotClass: "bg-(--active)",
      activeClass: "btn-3d-accent",
    },
    {
      key: "critical",
      label: SEVERITY_META.critical.label,
      count: severityCounts.bySeverity.critical,
      dotClass: SEVERITY_META.critical.dot,
      activeClass: SEVERITY_META.critical.activeBtn,
    },
    {
      key: "high",
      label: SEVERITY_META.high.label,
      count: severityCounts.bySeverity.high,
      dotClass: SEVERITY_META.high.dot,
      activeClass: SEVERITY_META.high.activeBtn,
    },
    {
      key: "medium",
      label: SEVERITY_META.medium.label,
      count: severityCounts.bySeverity.medium,
      dotClass: SEVERITY_META.medium.dot,
      activeClass: SEVERITY_META.medium.activeBtn,
    },
    ...(hasLowSeverity
      ? [
          {
            key: "low" as const,
            label: SEVERITY_META.low.label,
            count: severityCounts.bySeverity.low,
            dotClass: SEVERITY_META.low.dot,
            activeClass: SEVERITY_META.low.activeBtn,
          },
        ]
      : []),
  ];

  const hasActiveFilter = categoryFilter !== "all" || severityFilter !== "all";

  const resetFilters = () => {
    setCategoryFilter("all");
    setSeverityFilter("all");
  };

  return (
    <aside className="surface-3d flex h-full min-h-0 flex-col overflow-hidden rounded-2xl">
      {/* 3D Console Header */}
      <div className="border-b border-(--line-mid) bg-linear-to-b from-(--panel-hi) to-(--panel-alt) px-3 pb-3 pt-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2 px-0.5">
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="btn-3d-accent grid h-6 w-6 shrink-0 place-items-center rounded-lg"
            >
              <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none">
                <path
                  d="M10 2.5L16.5 6.2V13.8L10 17.5L3.5 13.8V6.2L10 2.5Z"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                />
                <path
                  d="M10 10L16.5 6.2M10 10L3.5 6.2M10 10V17.5"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
            </span>
            <h2 className="text-xs font-bold tracking-tight text-(--ink-strong)">
              {t.sidebarTitle}
            </h2>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="well-3d font-mono-tech rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums text-(--ink-strong)">
              {filtered.length}
              <span className="text-(--ink-muted)">/{scenarios.length}</span>
            </span>

            {onCloseDrawer && (
              <button
                type="button"
                onClick={onCloseDrawer}
                aria-label={t.close}
                className="btn-3d flex h-7 items-center gap-1 rounded-xl px-2.5 text-[11px] font-bold text-(--ink-strong) xl:hidden"
              >
                <span>✕</span>
                <span>{t.close}</span>
              </button>
            )}
          </div>
        </div>

        {/* 3x2 Symmetrical 3D Category Bay */}
        <div
          className="well-3d grid grid-cols-3 gap-1.5 rounded-xl p-1.5"
          role="tablist"
          aria-label={t.categoryTablistLabel}
        >
          {filterItems.map((tab) => {
            const active = categoryFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCategoryFilter(tab.key)}
                className={`flex h-7.5 items-center justify-between gap-1 rounded-lg px-2 text-[10px] font-bold leading-none tracking-wide ${
                  active
                    ? "btn-3d-accent text-white"
                    : "btn-3d text-(--ink-soft) hover:text-(--ink-strong)"
                } ${!active && tab.count === 0 ? "opacity-55" : ""}`}
              >
                <span className="truncate">{tab.label}</span>
                <span
                  className={`font-mono-tech shrink-0 text-[10px] font-bold leading-none tabular-nums ${
                    active ? "text-white/95" : "text-(--ink-muted)"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Severity Filter Bay (Critical / High / Medium) */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between px-0.5">
            <span className="text-[10px] font-bold tracking-wider text-(--ink-muted) uppercase">
              {t.severityHeading}
            </span>
            {hasActiveFilter && (
              <button
                type="button"
                onClick={resetFilters}
                className="btn-3d rounded-full px-2 py-0.5 text-[9.5px] font-bold text-(--active)"
              >
                {t.resetFilter}
              </button>
            )}
          </div>

          <div
            className="well-3d grid grid-cols-2 gap-1.5 rounded-xl p-1.5"
            role="group"
            aria-label={t.severityFilterLabel}
          >
            {severityItems.map((item) => {
              const active = severityFilter === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    setSeverityFilter((prev) =>
                      prev === item.key && item.key !== "all" ? "all" : item.key
                    )
                  }
                  className={`flex h-7.5 items-center justify-between gap-1.5 rounded-lg px-2.5 text-[10.5px] font-bold leading-none ${
                    active
                      ? item.activeClass
                      : "btn-3d text-(--ink-soft) hover:text-(--ink-strong)"
                  } ${!active && item.count === 0 ? "opacity-55" : ""}`}
                >
                  <span className="flex min-w-0 items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className={`orb-3d h-2 w-2 shrink-0 rounded-full ${
                        active ? "bg-white/90" : item.dotClass
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  <span
                    className={`font-mono-tech shrink-0 text-[10px] font-bold leading-none tabular-nums ${
                      active ? "opacity-90" : "text-(--ink-muted)"
                    }`}
                  >
                    {item.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 3D Tactile Scenario Card List */}
      <div className="flex-1 overflow-y-auto p-2.5 space-y-2.5">
        {filtered.length === 0 ? (
          <div className="well-3d flex flex-col items-center justify-center gap-2.5 rounded-xl px-4 py-8 text-center">
            <span
              aria-hidden="true"
              className="btn-3d grid h-9 w-9 place-items-center rounded-xl text-sm text-(--ink-muted)"
            >
              ◈
            </span>
            <div className="space-y-1">
              <p className="text-xs font-bold text-(--ink-strong)">
                {t.emptyScenarioTitle}
              </p>
              <p className="text-[11px] text-(--ink-muted)">
                {t.emptyScenarioDesc}
              </p>
            </div>
            <button
              type="button"
              onClick={resetFilters}
              className="btn-3d-accent rounded-full px-3.5 py-1.5 text-[11px] font-bold"
            >
              {t.showAll}
            </button>
          </div>
        ) : (
          filtered.map((item) => {
            const isOpen = item.id === activeScenarioId;
            const prog = progressMap[item.id];
            const atkDone = Boolean(prog?.completedAttack);
            const defDone = Boolean(prog?.completedDefend);
            const sev = SEVERITY_META[item.severity];
            const modeAccent =
              activeMode === "attack" ? "var(--red)" : "var(--green)";

            return (
              <div
                key={item.id}
                className={`relative overflow-hidden rounded-xl ${
                  isOpen ? "card-3d-active" : "card-3d"
                }`}
                style={
                  isOpen
                    ? {
                        borderColor: `color-mix(in srgb, ${modeAccent} 52%, var(--line-mid))`,
                      }
                    : undefined
                }
              >
                {/* Top 3D Accent Rail when active */}
                {isOpen && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-0.5"
                    style={{
                      background: `linear-gradient(90deg, transparent, ${modeAccent}, transparent)`,
                    }}
                  />
                )}

                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => onSelectScenario(item.id)}
                  className="group flex w-full items-start justify-between gap-2 px-3 py-2.5 text-left"
                >
                  <div className="flex min-w-0 items-start gap-2.5">
                    <span
                      aria-hidden="true"
                      className={`orb-3d mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full transition-transform group-hover:scale-110 ${
                        atkDone && defDone
                          ? "bg-(--green)"
                          : isOpen
                            ? activeMode === "attack"
                              ? "bg-(--red)"
                              : "bg-(--green)"
                            : sev.dot
                      }`}
                    />

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="truncate text-[12.5px] font-bold text-(--ink-strong)">
                          {item.name}
                        </span>
                        <span
                          className={`pill-3d font-mono-tech inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[8.5px] font-bold uppercase leading-none ${sev.bg} ${sev.border} ${sev.text}`}
                        >
                          {sev.label}
                        </span>
                      </div>

                      <p className="mt-1 truncate text-[11px] text-(--ink-soft)">
                        {item.subtitle}
                      </p>

                      <div className="font-mono-tech mt-2 flex items-center gap-1.5 text-[9px] font-semibold text-(--ink-muted)">
                        <span className="pill-3d rounded-md border border-(--line-mid) bg-(--panel-alt) px-1.5 py-0.5 text-(--ink-soft)">
                          {item.tags[0]}
                        </span>
                        <span
                          title={atkDone ? t.attackDoneTitle : t.attackPendingTitle}
                          className={`rounded-md border px-1.5 py-0.5 ${
                            atkDone
                              ? "pill-3d border-[color-mix(in_srgb,var(--red)_42%,var(--line-mid))] bg-[color-mix(in_srgb,var(--red)_14%,var(--panel-hi))] text-(--red)"
                              : "border-(--line-soft) bg-(--panel-alt) opacity-55"
                          }`}
                        >
                          ⚔ {atkDone ? "✓" : "·"}
                        </span>
                        <span
                          title={defDone ? t.defendDoneTitle : t.defendPendingTitle}
                          className={`rounded-md border px-1.5 py-0.5 ${
                            defDone
                              ? "pill-3d border-[color-mix(in_srgb,var(--green)_42%,var(--line-mid))] bg-[color-mix(in_srgb,var(--green)_14%,var(--panel-hi))] text-(--green)"
                              : "border-(--line-soft) bg-(--panel-alt) opacity-55"
                          }`}
                        >
                          🛡 {defDone ? "✓" : "·"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <span
                    aria-hidden="true"
                    className={`btn-3d mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-lg text-(--ink-muted) transition-colors ${
                      isOpen
                        ? "text-(--ink-strong)"
                        : "group-hover:text-(--ink-strong)"
                    }`}
                  >
                    <svg
                      viewBox="0 0 10 16"
                      className={`h-2.5 w-2 transition-transform duration-300 ${
                        isOpen ? "rotate-90" : ""
                      }`}
                      fill="none"
                    >
                      <path
                        d="M2 2l6 6-6 6"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                </button>

                {/* Recessed 3D Steps Accordion */}
                <div
                  className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
                    isOpen
                      ? "grid-rows-[1fr] opacity-100"
                      : "grid-rows-[0fr] opacity-0 pointer-events-none"
                  }`}
                >
                  <div className="overflow-hidden">
                    <ol className="well-3d mx-2 mb-2 rounded-xl px-2.5 py-2">
                      {activeBranch.steps.map((step, sIdx) => {
                        const isStepActive =
                          started && !done && activeStep === step.index;
                        const isStepDone =
                          started && (done || step.index < activeStep);
                        const isLast = sIdx === activeBranch.steps.length - 1;

                        return (
                          <li key={step.index} className="relative">
                            {!isLast && (
                              <span
                                aria-hidden="true"
                                className={`absolute left-4 top-6.5 -bottom-2 w-[1.5px] -translate-x-1/2 transition-colors ${
                                  isStepDone
                                    ? "bg-(--green)"
                                    : "bg-(--line-mid)"
                                }`}
                              />
                            )}

                            <button
                              type="button"
                              onClick={() => onSelectScenario(item.id, step.index)}
                              className={`relative flex w-full items-start gap-2.5 rounded-lg px-1.5 py-1.5 text-left transition-all ${
                                isStepActive
                                  ? "pill-3d border border-[color-mix(in_srgb,var(--active)_45%,var(--line-mid))] bg-[color-mix(in_srgb,var(--active)_14%,var(--panel-hi))]"
                                  : "hover:bg-[color-mix(in_srgb,var(--panel-hi)_75%,transparent)]"
                              }`}
                            >
                              <span
                                className={`font-mono-tech relative z-10 mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-[10px] font-bold transition-colors ${
                                  isStepDone
                                    ? "btn-3d-green text-white"
                                    : isStepActive
                                      ? "btn-3d-accent text-white"
                                      : "btn-3d text-(--ink-muted)"
                                }`}
                              >
                                {isStepActive && (
                                  <span className="animate-step-spin absolute -inset-1 rounded-full border-2 border-transparent border-r-(--active) border-t-(--active)" />
                                )}
                                {isStepDone ? "✓" : step.index + 1}
                              </span>

                              <div className="min-w-0">
                                <div
                                  className={`text-[11px] font-bold ${
                                    isStepActive
                                      ? "text-(--active)"
                                      : "text-(--ink-strong)"
                                  }`}
                                >
                                  {step.title}
                                </div>
                                <div className="mt-0.5 text-[10px] leading-snug text-(--ink-soft)">
                                  {step.summary}
                                </div>
                              </div>
                            </button>
                          </li>
                        );
                      })}
                    </ol>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Compact 3D Footer */}
      <div className="flex items-center justify-between border-t border-(--line-mid) bg-(--panel-alt) px-3.5 py-2 text-[10px] text-(--ink-muted)">
        <span>{t.sidebarHint}</span>
        <span className="font-mono-tech hidden xl:inline">
          <kbd className="kbd-3d rounded px-1.5 py-0.2 font-bold text-(--ink-soft)">
            N
          </kbd>{" "}
          /{" "}
          <kbd className="kbd-3d rounded px-1.5 py-0.2 font-bold text-(--ink-soft)">
            P
          </kbd>{" "}
          {t.switchVerb}
        </span>
      </div>
    </aside>
  );
}
