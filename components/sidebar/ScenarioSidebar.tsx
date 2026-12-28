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
    text: "text-[var(--blue)]",
    bg: "bg-[color-mix(in_srgb,var(--blue)_12%,transparent)]",
  },
  medium: {
    text: "text-[var(--amber)]",
    bg: "bg-[color-mix(in_srgb,var(--amber)_14%,transparent)]",
  },
  high: {
    text: "text-[var(--amber)]",
    bg: "bg-[color-mix(in_srgb,var(--amber)_16%,transparent)]",
  },
  critical: {
    text: "text-[var(--red)]",
    bg: "bg-[color-mix(in_srgb,var(--red)_14%,transparent)]",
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
}: ScenarioSidebarProps) {
  const [filter, setFilter] = useState<"all" | SecurityCategory>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const categories = useMemo(() => {
    const counts: Partial<Record<SecurityCategory, number>> = {};
    for (const s of scenarios) {
      counts[s.category] = (counts[s.category] ?? 0) + 1;
    }
    return Object.entries(counts) as Array<[SecurityCategory, number]>;
  }, [scenarios]);

  const filtered = useMemo(() => {
    const byCat =
      filter === "all"
        ? scenarios
        : scenarios.filter((s) => s.category === filter);
    const q = searchQuery.trim().toLowerCase();
    if (!q) return byCat;
    return byCat.filter((s) =>
      [s.name, s.subtitle, ...s.tags].join(" ").toLowerCase().includes(q)
    );
  }, [scenarios, filter, searchQuery]);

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
    <aside className="flex h-full min-h-0 flex-col border border-[var(--line-mid)] bg-[var(--panel)]">
      {/* Sidebar Header */}
      <div className="border-b border-[var(--line-soft)] px-3.5 pb-3 pt-3 space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="text-[11px] font-extrabold tracking-[0.14em] text-[var(--ink-strong)] uppercase">
            Skenario Keamanan
          </h2>
          <span className="text-[10px] font-bold text-[var(--ink-muted)]">
            {filtered.length}/{scenarios.length}
          </span>
        </div>

        {/* 3x2 Symmetrical Segmented Filter Grid */}
        <div
          className="grid grid-cols-3 gap-1 rounded-[3px] border border-[var(--line-soft)] bg-[var(--panel-alt)] p-1"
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
                className={`flex items-center justify-between gap-1 rounded-[2px] px-2 py-1.5 text-[10px] font-extrabold tracking-wider transition-all ${
                  active
                    ? "bg-[var(--active)] text-white shadow-sm"
                    : "text-[var(--ink-soft)] hover:bg-[var(--panel)] hover:text-[var(--ink-strong)]"
                }`}
              >
                <span className="truncate">{tab.label}</span>
                <span
                  className={`rounded-[2px] px-1 py-0.2 text-[9px] font-extrabold tabular-nums ${
                    active
                      ? "bg-white/20 text-white"
                      : "bg-[var(--panel)] text-[var(--ink-muted)]"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Quick Inline Filter Input */}
        <div className="flex items-center gap-2 rounded-[2px] border border-[var(--line-mid)] bg-[var(--bg)] px-2.5 py-1.5 focus-within:border-[var(--active)]">
          <span className="text-[11px] text-[var(--ink-muted)]">⌕</span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter nama, CWE, OWASP..."
            aria-label="Filter daftar skenario"
            className="w-full bg-transparent text-[11px] text-[var(--ink-strong)] outline-none placeholder:text-[var(--ink-muted)]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Bersihkan filter"
              className="text-[10px] font-bold text-[var(--ink-muted)] hover:text-[var(--ink-strong)]"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Scenario Accordion List */}
      <div className="flex-1 overflow-y-auto divide-y divide-[var(--line-soft)]">
        {filtered.length === 0 ? (
          <div className="p-6 text-center text-xs text-[var(--ink-muted)]">
            Tidak ada skenario yang cocok dengan &ldquo;{searchQuery}&rdquo;.
          </div>
        ) : (
          filtered.map((item) => {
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
              className="relative transition-colors"
              style={
                isOpen
                  ? {
                      backgroundColor:
                        "color-mix(in srgb, var(--panel-alt) 85%, var(--panel))",
                      boxShadow: `inset 3px 0 0 ${modeAccent}`,
                    }
                  : undefined
              }
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => onSelectScenario(item.id)}
                className="group flex w-full items-start justify-between gap-2 px-4 py-3 text-left transition-colors hover:bg-[color-mix(in_srgb,var(--panel-alt)_60%,transparent)]"
              >
                <div className="flex items-start gap-3 min-w-0">
                  {/* Status Dot */}
                  <span
                    className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full border-2 transition-transform group-hover:scale-110 ${
                      atkDone && defDone
                        ? "border-[var(--green)] bg-[var(--green)]"
                        : isOpen
                          ? activeMode === "attack"
                            ? "border-[var(--red)] bg-[var(--red)]"
                            : "border-[var(--green)] bg-[var(--green)]"
                          : atkDone || defDone
                            ? "border-[var(--green)] bg-[color-mix(in_srgb,var(--green)_35%,transparent)]"
                            : "border-[var(--line)] bg-transparent"
                    }`}
                  />

                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-[13px] font-extrabold tracking-tight text-[var(--ink-strong)]">
                        {item.name}
                      </span>
                      <span
                        className={`rounded-[2px] px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider ${sev.bg} ${sev.text}`}
                      >
                        {item.severity}
                      </span>
                    </div>

                    <p className="mt-0.5 truncate text-[11px] text-[var(--ink-soft)]">
                      {item.subtitle}
                    </p>

                    <div className="mt-1.5 flex items-center gap-2 text-[9px] font-bold text-[var(--ink-muted)]">
                      <span className="rounded-[2px] border border-[var(--line-soft)] bg-[var(--panel)] px-1.5 py-0.5">
                        {item.tags[0]}
                      </span>
                      <span
                        className={atkDone ? "text-[var(--red)]" : "opacity-45"}
                        title="Simulasi serangan selesai"
                      >
                        ⚔ {atkDone ? "✓" : "·"}
                      </span>
                      <span
                        className={defDone ? "text-[var(--green)]" : "opacity-45"}
                        title="Simulasi pertahanan selesai"
                      >
                        🛡 {defDone ? "✓" : "·"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Chevron */}
                <svg
                  viewBox="0 0 10 16"
                  className={`mt-1 h-3.5 w-2.5 shrink-0 text-[var(--ink-muted)] transition-transform duration-300 ${
                    isOpen ? "rotate-90 text-[var(--ink-strong)]" : ""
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

              {/* Smooth Accordion Steps with Vertical Timeline Connector */}
              <div
                className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
                  isOpen
                    ? "grid-rows-[1fr] opacity-100"
                    : "grid-rows-[0fr] opacity-0 pointer-events-none"
                }`}
              >
                <div className="overflow-hidden">
                  <ol className="border-t border-[var(--line-soft)] px-4 py-2.5">
                    {activeBranch.steps.map((step, sIdx) => {
                      const isStepActive =
                        started && !done && activeStep === step.index;
                      const isStepDone =
                        started && (done || step.index < activeStep);
                      const isLast = sIdx === activeBranch.steps.length - 1;

                      return (
                        <li key={step.index} className="relative">
                          {/* Vertical timeline connector */}
                          {!isLast && (
                            <span
                              aria-hidden="true"
                              className={`absolute left-[15px] top-7 bottom-0 w-[1.5px] transition-colors ${
                                isStepDone
                                  ? "bg-[var(--green)]"
                                  : "bg-[var(--line-mid)]"
                              }`}
                            />
                          )}

                          <button
                            type="button"
                            onClick={() => onSelectScenario(item.id, step.index)}
                            className={`relative flex w-full items-start gap-3 rounded-[2px] px-1.5 py-2 text-left transition-colors ${
                              isStepActive
                                ? "bg-[color-mix(in_srgb,var(--active)_12%,transparent)]"
                                : "hover:bg-[color-mix(in_srgb,var(--panel)_75%,transparent)]"
                            }`}
                          >
                            <span
                              className={`relative z-10 mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-[10px] font-extrabold transition-colors ${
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
                              <div
                                className={`text-[11px] font-extrabold uppercase tracking-wide ${
                                  isStepActive
                                    ? "text-[var(--active)]"
                                    : "text-[var(--ink-strong)]"
                                }`}
                              >
                                {step.title}
                              </div>
                              <div className="mt-0.5 text-[10px] leading-snug text-[var(--ink-soft)]">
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

      {/* Compact Sidebar Footer */}
      <div className="flex items-center justify-between border-t border-[var(--line-soft)] bg-[var(--panel-alt)] px-4 py-2 text-[10px] text-[var(--ink-muted)]">
        <span>Klik langkah untuk lompat</span>
        <span>
          <kbd className="rounded-[2px] border border-[var(--line-mid)] bg-[var(--panel)] px-1 font-bold text-[var(--ink-soft)]">
            N
          </kbd>{" "}
          /{" "}
          <kbd className="rounded-[2px] border border-[var(--line-mid)] bg-[var(--panel)] px-1 font-bold text-[var(--ink-soft)]">
            P
          </kbd>{" "}
          ganti
        </span>
      </div>
    </aside>
  );
}
