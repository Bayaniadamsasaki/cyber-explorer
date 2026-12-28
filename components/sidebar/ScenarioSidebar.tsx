"use client";

import { useMemo, useState } from "react";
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
  onCloseDrawer?: () => void;
}

const COMPACT_CAT_LABELS: Record<SecurityCategory, string> = {
  web: "WEB",
  network: "JAR",
  auth: "AUTH",
  cloud: "CLOUD",
  defense: "DEF",
};

const SEVERITY_STYLE: Record<
  ScenarioDefinition["severity"],
  { text: string; bg: string }
> = {
  low: {
    text: "text-(--blue)",
    bg: "bg-[color-mix(in_srgb,var(--blue)_14%,transparent)]",
  },
  medium: {
    text: "text-(--amber)",
    bg: "bg-[color-mix(in_srgb,var(--amber)_15%,transparent)]",
  },
  high: {
    text: "text-(--amber)",
    bg: "bg-[color-mix(in_srgb,var(--amber)_18%,transparent)]",
  },
  critical: {
    text: "text-(--red)",
    bg: "bg-[color-mix(in_srgb,var(--red)_16%,transparent)]",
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
  onSelectScenario,
  onCloseDrawer,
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

  const filterItems: Array<{
    key: "all" | SecurityCategory;
    label: string;
    count: number;
  }> = [
    { key: "all", label: "SEMUA", count: scenarios.length },
    ...categories.map(([cat, count]) => ({
      key: cat,
      label: COMPACT_CAT_LABELS[cat],
      count,
    })),
  ];

  return (
    <aside className="flex h-full min-h-0 flex-col overflow-hidden rounded-xl border border-(--line-mid) bg-(--panel) shadow-(--shadow-card)">
      {/* Sidebar Header */}
      <div className="border-b border-(--line-soft) px-3.5 pb-3 pt-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2 px-0.5">
          <div className="flex items-center gap-2">
            <h2 className="text-xs font-bold tracking-tight text-(--ink-strong)">
              Skenario Keamanan
            </h2>
            <span className="font-mono-tech text-[10px] font-bold text-(--ink-muted)">
              {filtered.length}/{scenarios.length}
            </span>
          </div>

          {onCloseDrawer && (
            <button
              type="button"
              onClick={onCloseDrawer}
              aria-label="Tutup daftar skenario"
              className="flex h-8 items-center gap-1 rounded-lg border border-(--line-mid) bg-(--panel-alt) px-2.5 text-[11px] font-bold text-(--ink-strong) xl:hidden"
            >
              <span>✕</span>
              <span>Tutup</span>
            </button>
          )}
        </div>

        {/* 3x2 Symmetrical Badge Filter Grid */}
        <div
          className="grid grid-cols-3 gap-1.5"
          role="tablist"
          aria-label="Kategori skenario"
        >
          {filterItems.map((tab) => {
            const active = filter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(tab.key)}
                className={`flex min-h-8 items-center justify-between gap-1 rounded-full border px-2.5 py-1 text-[10px] font-bold tracking-wide transition-colors xl:min-h-0 ${
                  active
                    ? "border-(--active) bg-(--active) text-white"
                    : "border-(--line-mid) bg-transparent text-(--ink-soft) hover:border-(--active) hover:text-(--ink-strong)"
                }`}
              >
                <span className="truncate">{tab.label}</span>
                <span
                  className={`font-mono-tech text-[9px] font-bold tabular-nums ${
                    active ? "text-white/90" : "text-(--ink-muted)"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Scenario List */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
        {filtered.map((item) => {
          const isOpen = item.id === activeScenarioId;
          const prog = progressMap[item.id];
          const atkDone = Boolean(prog?.completedAttack);
          const defDone = Boolean(prog?.completedDefend);
          const sev = SEVERITY_STYLE[item.severity];
          const modeAccent =
            activeMode === "attack" ? "var(--red)" : "var(--green)";

          return (
            <div
              key={item.id}
              className={`rounded-lg border transition-all ${
                isOpen
                  ? "border-(--line-mid) bg-(--panel-alt)"
                  : "border-transparent bg-transparent hover:border-(--line-soft) hover:bg-[color-mix(in_srgb,var(--panel-alt)_55%,transparent)]"
              }`}
              style={
                isOpen
                  ? {
                      borderColor: `color-mix(in srgb, ${modeAccent} 45%, var(--line-mid))`,
                    }
                  : undefined
              }
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => onSelectScenario(item.id)}
                className="group flex w-full items-start justify-between gap-2 px-3 py-2.5 text-left"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <span
                    className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                      atkDone && defDone
                        ? "bg-(--green)"
                        : isOpen
                          ? activeMode === "attack"
                            ? "bg-(--red)"
                            : "bg-(--green)"
                          : "bg-(--line) opacity-50"
                    }`}
                  />

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-[13px] font-bold text-(--ink-strong)">
                        {item.name}
                      </span>
                      <span
                        className={`font-mono-tech rounded-full px-1.5 py-0.2 text-[9px] font-bold uppercase ${sev.bg} ${sev.text}`}
                      >
                        {item.severity}
                      </span>
                    </div>

                    <p className="mt-0.5 truncate text-[11px] text-(--ink-soft)">
                      {item.subtitle}
                    </p>

                    <div className="font-mono-tech mt-1.5 flex items-center gap-2 text-[9px] font-semibold text-(--ink-muted)">
                      <span className="rounded bg-(--panel) px-1.5 py-0.5 border border-(--line-soft)">
                        {item.tags[0]}
                      </span>
                      <span className={atkDone ? "text-(--red)" : "opacity-40"}>
                        ⚔ {atkDone ? "✓" : "·"}
                      </span>
                      <span className={defDone ? "text-(--green)" : "opacity-40"}>
                        🛡 {defDone ? "✓" : "·"}
                      </span>
                    </div>
                  </div>
                </div>

                <svg
                  viewBox="0 0 10 16"
                  className={`mt-1.5 h-3 w-2 shrink-0 text-(--ink-muted) transition-transform duration-300 ${
                    isOpen ? "rotate-90 text-(--ink-strong)" : ""
                  }`}
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M2 2l6 6-6 6"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>

              {/* Smooth Accordion Steps */}
              <div
                className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
                  isOpen
                    ? "grid-rows-[1fr] opacity-100"
                    : "grid-rows-[0fr] opacity-0 pointer-events-none"
                }`}
              >
                <div className="overflow-hidden">
                  <ol className="border-t border-(--line-soft) px-3 py-2">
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
                              className={`absolute left-3.25 top-7 bottom-0 w-[1.5px] transition-colors ${
                                isStepDone
                                  ? "bg-(--green)"
                                  : "bg-(--line-mid)"
                              }`}
                            />
                          )}

                          <button
                            type="button"
                            onClick={() => onSelectScenario(item.id, step.index)}
                            className={`relative flex w-full items-start gap-2.5 rounded-md px-1 py-1.5 text-left transition-colors ${
                              isStepActive
                                ? "bg-[color-mix(in_srgb,var(--active)_12%,transparent)]"
                                : "hover:bg-[color-mix(in_srgb,var(--panel)_75%,transparent)]"
                            }`}
                          >
                            <span
                              className={`font-mono-tech relative z-10 mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-[10px] font-bold transition-colors ${
                                isStepDone
                                  ? "bg-(--green) text-white"
                                  : isStepActive
                                    ? "bg-(--active) text-white"
                                    : "border border-(--line-mid) bg-(--panel) text-(--ink-muted)"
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
        })}
      </div>

      {/* Compact Footer */}
      <div className="flex items-center justify-between border-t border-(--line-soft) bg-(--panel-alt) px-3.5 py-2 text-[10px] text-(--ink-muted)">
        <span>Ketuk langkah untuk lompat</span>
        <span className="font-mono-tech hidden xl:inline">
          <kbd className="rounded border border-(--line-mid) bg-(--panel) px-1 font-bold text-(--ink-soft)">
            N
          </kbd>{" "}
          /{" "}
          <kbd className="rounded border border-(--line-mid) bg-(--panel) px-1 font-bold text-(--ink-soft)">
            P
          </kbd>{" "}
          ganti
        </span>
      </div>
    </aside>
  );
}
