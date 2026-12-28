"use client";

import type { ScenarioBranch, ScenarioDefinition, ScenarioMode } from "@/types/scenario";

interface OverviewPanelProps {
  scenario: ScenarioDefinition;
  branch: ScenarioBranch;
  mode: ScenarioMode;
  started: boolean;
  done: boolean;
  activeStep: number;
  onBackToOverview: () => void;
  onSwitchMode: (mode: ScenarioMode) => void;
}

export function OverviewPanel({
  scenario,
  branch,
  mode,
  started,
  done,
  activeStep,
  onBackToOverview,
  onSwitchMode,
}: OverviewPanelProps) {
  const step = branch.steps[activeStep];

  return (
    <aside className="flex h-full min-h-0 flex-col border border-[var(--line-mid)] bg-[var(--panel)]">
      <div className="flex items-center justify-between gap-2 border-b border-[var(--line-soft)] px-4 py-3">
        <h2 className="text-xs font-extrabold tracking-[0.12em] text-[var(--ink-strong)] uppercase">
          {started ? (done ? "Ringkasan Akhir" : "Detail Langkah") : "Ringkasan Skenario"}
        </h2>

        {started && (
          <button
            type="button"
            onClick={onBackToOverview}
            className="rounded-[2px] border border-[var(--line-mid)] bg-[var(--panel-alt)] px-2 py-1 text-[10px] font-bold tracking-wider text-[var(--ink-strong)] transition-colors hover:border-[var(--active)]"
          >
            ‹ RINGKASAN
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {!started ? (
          <>
            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-lg font-extrabold text-[var(--ink-strong)]">
                  {scenario.name}
                </h3>
                <span
                  className={`rounded-[2px] px-2 py-0.5 text-[10px] font-extrabold uppercase text-white ${
                    mode === "attack" ? "bg-[var(--red)]" : "bg-[var(--green)]"
                  }`}
                >
                  {mode === "attack" ? "SERANGAN" : "PERTAHANAN"}
                </span>
              </div>
              <p className="mt-0.5 text-xs font-semibold text-[var(--ink-soft)]">
                {scenario.overview.fullName}
              </p>
              <p className="mt-3 text-xs leading-relaxed text-[var(--ink)]">
                {scenario.overview.description}
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {scenario.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-[2px] border border-[var(--line-mid)] bg-[var(--panel-alt)] px-2 py-0.5 text-[10px] font-bold text-[var(--ink-soft)]"
                >
                  {tag}
                </span>
              ))}
            </div>

            <dl className="divide-y divide-[var(--line-soft)] border-t border-[var(--line-soft)]">
              {scenario.overview.facts.map((fact) => (
                <div
                  key={fact.label}
                  className="grid grid-cols-[105px_1fr] gap-2 py-2 text-[11px]"
                >
                  <dt className="font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                    {fact.label}
                  </dt>
                  <dd className="font-medium text-[var(--ink-strong)]">
                    {fact.value}
                  </dd>
                </div>
              ))}
            </dl>
          </>
        ) : done ? (
          <>
            <div>
              <span
                className={`inline-block rounded-[2px] px-2 py-0.5 text-[10px] font-extrabold uppercase text-white ${
                  mode === "attack" ? "bg-[var(--red)]" : "bg-[var(--green)]"
                }`}
              >
                {mode === "attack" ? "EKSPLOITASI BERHASIL" : "ANCAMAN DICEGAH"}
              </span>
              <h3 className="mt-2 text-base font-extrabold text-[var(--ink-strong)]">
                {branch.outro.title}
              </h3>
              <p className="text-xs font-semibold text-[var(--ink-soft)]">
                {branch.outro.subtitle}
              </p>
              <p className="mt-3 text-xs leading-relaxed text-[var(--ink)]">
                {branch.outro.summary}
              </p>
            </div>

            <dl className="divide-y divide-[var(--line-soft)] border-t border-[var(--line-soft)]">
              {branch.outro.facts.map((fact) => (
                <div
                  key={fact.label}
                  className="grid grid-cols-[105px_1fr] gap-2 py-2 text-[11px]"
                >
                  <dt className="font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                    {fact.label}
                  </dt>
                  <dd className="font-medium text-[var(--ink-strong)]">
                    {fact.value}
                  </dd>
                </div>
              ))}
            </dl>

            {mode === "attack" && (
              <button
                type="button"
                onClick={() => onSwitchMode("defend")}
                className="w-full rounded-[2px] border border-[var(--green)] bg-[color-mix(in_srgb,var(--green)_15%,transparent)] px-3 py-2 text-xs font-extrabold text-[var(--green)] transition-colors hover:bg-[var(--green)] hover:text-white"
              >
                PINDAH KE MODE PERTAHANAN ›
              </button>
            )}

            {scenario.mitigation && (
              <div className="rounded-[2px] border border-[var(--line-mid)] bg-[var(--panel-alt)] p-3 space-y-2">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--green)]">
                  PERBAIKAN AMAN · {scenario.mitigation.title}
                </div>
                <pre className="overflow-x-auto rounded-[2px] border border-[var(--line-soft)] bg-[var(--bg)] p-2 text-[10px] leading-relaxed text-[var(--ink-strong)]">
                  <code>{scenario.mitigation.secureSnippet}</code>
                </pre>
                <p className="text-[11px] leading-relaxed text-[var(--ink-soft)]">
                  {scenario.mitigation.explanation}
                </p>
              </div>
            )}
          </>
        ) : (
          step && (
            <>
              <div>
                <div className="text-[10px] font-extrabold tracking-[0.12em] text-[var(--active)] uppercase">
                  LANGKAH {step.index + 1} DARI {branch.steps.length}
                </div>
                <h3 className="mt-1 text-base font-extrabold uppercase text-[var(--ink-strong)]">
                  {step.title}
                </h3>
                <p className="mt-0.5 text-xs font-semibold text-[var(--ink-soft)]">
                  {step.summary}
                </p>
                <p className="mt-3 text-xs leading-relaxed text-[var(--ink)]">
                  {step.detail}
                </p>
              </div>

              <dl className="divide-y divide-[var(--line-soft)] border-t border-[var(--line-soft)]">
                {step.facts.map((fact) => (
                  <div
                    key={fact.label}
                    className="grid grid-cols-[105px_1fr] gap-2 py-2 text-[11px]"
                  >
                    <dt className="font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                      {fact.label}
                    </dt>
                    <dd className="font-medium text-[var(--ink-strong)]">
                      {fact.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </>
          )
        )}
      </div>
    </aside>
  );
}
