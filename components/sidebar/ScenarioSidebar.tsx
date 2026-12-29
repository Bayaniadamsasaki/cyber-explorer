"use client";

import { useMemo, useState } from "react";
import { ScenarioCardItem } from "@/components/sidebar/ScenarioCardItem";
import {
  SidebarFilterBar,
  type CategoryFilterItem,
  type SeverityFilterItem,
} from "@/components/sidebar/SidebarFilterBar";
import {
  SEVERITY_META,
  type SeverityFilter,
  type SeverityLevel,
} from "@/components/sidebar/SidebarMeta";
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
    for (const s of base) counts[s.severity] += 1;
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

  const filterItems: CategoryFilterItem[] = [
    { key: "all", label: t.allCaps, count: categoryCounts.total },
    ...categoryOrder.map((cat) => ({
      key: cat,
      label: catLabels[cat],
      count: categoryCounts.byCategory[cat] ?? 0,
    })),
  ];

  const severityItems: SeverityFilterItem[] = [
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
      <SidebarFilterBar
        totalCount={scenarios.length}
        filteredCount={filtered.length}
        categoryFilter={categoryFilter}
        severityFilter={severityFilter}
        filterItems={filterItems}
        severityItems={severityItems}
        hasActiveFilter={hasActiveFilter}
        locale={locale}
        onCategoryChange={setCategoryFilter}
        onSeverityChange={setSeverityFilter}
        onResetFilters={resetFilters}
        onCloseDrawer={onCloseDrawer}
      />

      <div className="flex-1 space-y-2.5 overflow-y-auto p-2.5">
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
              <p className="text-[11px] text-(--ink-muted)">{t.emptyScenarioDesc}</p>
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
          filtered.map((item) => (
            <ScenarioCardItem
              key={item.id}
              item={item}
              isOpen={item.id === activeScenarioId}
              activeMode={activeMode}
              activeStep={activeStep}
              started={started}
              done={done}
              activeBranch={activeBranch}
              progress={progressMap[item.id]}
              locale={locale}
              onSelectScenario={onSelectScenario}
            />
          ))
        )}
      </div>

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
