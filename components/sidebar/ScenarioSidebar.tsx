"use client";

import { useMemo, useState } from "react";
import { CATEGORY_LABELS } from "@/data/topology/nodes";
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
  onSelectScenario: (id: string, stepIndex?: number) => void;
}

const SEVERITY_BADGE: Record<ScenarioDefinition["severity"], string> = {
  low: "text-[var(--blue)] border-[var(--blue)]",
  medium: "text-[var(--amber)] border-[var(--amber)]",
  high: "text-[var(--amber)] border-[var(--amber)]",
  critical: "text-[var(--red)] border-[var(--red)]",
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
  onSelectScenario,
}: ScenarioSidebarProps) {
  const [filter, setFilter] = useState<"all" | SecurityCategory>("all");

  const categories = useMemo(() => {
    const counts: Partial<Record<SecurityCategory, number>> = {};
    for (const s of scenarios) {
      counts[s.category] = (counts[s.category] ?? 0) + 1;
    }
    return Object.entries(counts) as Array<[SecurityCategory, number]>;
  }, [scenarios]);

  const filtered = useMemo(
    () =>
      filter === "all"
        ? scenarios
        : scenarios.filter((s) => s.category === filter),
    [scenarios, filter]
  );

  return (
    <aside className="flex h-full min-h-0 flex-col border border-[var(--line-mid)] bg-[var(--panel)]">
      <div className="border-b border-[var(--line-soft)] px-4 py-3">
        <h2 className="text-xs font-extrabold tracking-[0.12em] text-[var(--ink-strong)] uppercase">
          Security Scenarios
        </h2>

        <div className="mt-2.5 flex flex-wrap gap-1.5" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={filter === "all"}
            onClick={() => setFilter("all")}
            className={`rounded-[2px] border px-2 py-1 text-[10px] font-bold tracking-wider transition-colors ${
              filter === "all"
                ? "border-[var(--active)] bg-[var(--active)] text-white"
                : "border-[var(--line-mid)] bg-[var(--panel-alt)] text-[var(--ink-soft)] hover:text-[var(--ink-strong)]"
            }`}
          >
            ALL {scenarios.length}
          </button>

          {categories.map(([cat, count]) => (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={filter === cat}
              onClick={() => setFilter(cat)}
              className={`rounded-[2px] border px-2 py-1 text-[10px] font-bold tracking-wider transition-colors ${
                filter === cat
                  ? "border-[var(--active)] bg-[var(--active)] text-white"
                  : "border-[var(--line-mid)] bg-[var(--panel-alt)] text-[var(--ink-soft)] hover:text-[var(--ink-strong)]"
              }`}
            >
              {CATEGORY_LABELS[cat]} {count}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2.5 space-y-2">
        {filtered.map((item) => {
          const isOpen = item.id === activeScenarioId;
          const prog = progressMap[item.id];
          const isCompleted = prog?.completedAttack || prog?.completedDefend;

          return (
            <div
              key={item.id}
              className={`rounded-[2px] border transition-colors ${
                isOpen
                  ? activeMode === "attack"
                    ? "border-[var(--red)] bg-[var(--panel-alt)]"
                    : "border-[var(--green)] bg-[var(--panel-alt)]"
                  : "border-[var(--line-soft)] bg-[var(--panel)] hover:border-[var(--line-mid)]"
              }`}
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => onSelectScenario(item.id)}
                className="flex w-full items-start justify-between gap-2 px-3 py-2.5 text-left"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <span
                    className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full border-2 ${
                      isCompleted
                        ? "border-[var(--green)] bg-[var(--green)]"
                        : isOpen
                          ? activeMode === "attack"
                            ? "border-[var(--red)] bg-[var(--red)]"
                            : "border-[var(--green)] bg-[var(--green)]"
                          : "border-[var(--line)]"
                    }`}
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-extrabold text-[var(--ink-strong)]">
                        {item.name}
                      </span>
                      <span
                        className={`rounded-[2px] border px-1 py-0.2 text-[9px] font-bold uppercase ${SEVERITY_BADGE[item.severity]}`}
                      >
                        {item.severity}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-[var(--ink-soft)]">
                      {item.subtitle}
                    </p>
                  </div>
                </div>

                <span
                  className={`mt-0.5 text-xs text-[var(--ink-muted)] transition-transform ${
                    isOpen ? "rotate-90" : ""
                  }`}
                >
                  ›
                </span>
              </button>

              {isOpen && (
                <div className="border-t border-[var(--line-soft)] px-3 py-2">
                  <ol className="space-y-1.5">
                    {activeBranch.steps.map((step) => {
                      const isStepActive = started && !done && activeStep === step.index;
                      const isStepDone =
                        started && (done || step.index < activeStep);

                      return (
                        <li key={step.index}>
                          <button
                            type="button"
                            onClick={() => onSelectScenario(item.id, step.index)}
                            className={`flex w-full items-start gap-2.5 rounded-[2px] px-1.5 py-1 text-left transition-colors ${
                              isStepActive
                                ? "bg-[color-mix(in_srgb,var(--active)_12%,transparent)]"
                                : "hover:bg-[var(--panel)]"
                            }`}
                          >
                            <span
                              className={`relative mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-[10px] font-extrabold ${
                                isStepDone
                                  ? "bg-[var(--green)] text-white"
                                  : isStepActive
                                    ? "bg-[var(--active)] text-white"
                                    : "border border-[var(--line-mid)] bg-[var(--panel)] text-[var(--ink-muted)]"
                              }`}
                            >
                              {isStepActive && (
                                <span className="animate-step-spin absolute -inset-1 rounded-full border-2 border-transparent border-r-[var(--active)] border-t-[var(--active)]" />
                              )}
                              {isStepDone ? "✓" : step.index + 1}
                            </span>

                            <div className="min-w-0">
                              <div className="text-[11px] font-bold uppercase tracking-wide text-[var(--ink-strong)]">
                                {step.title}
                              </div>
                              <div className="text-[10px] leading-snug text-[var(--ink-soft)]">
                                {step.summary}
                              </div>
                            </div>
                          </button>
                        </li>
                      );
                    })}
                  </ol>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </aside>
  );
}
