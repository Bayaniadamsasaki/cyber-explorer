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
    <aside className="flex h-full min-h-0 flex-col overflow-hidden rounded-xl border border-[var(--line-mid)] bg-[var(--panel)] shadow-[var(--shadow-card)]">
      <div className="flex items-center justify-between gap-2 border-b border-[var(--line-soft)] px-4 py-3">
        <h2 className="text-xs font-bold tracking-tight text-[var(--ink-strong)]">
          {started ? (done ? "Ringkasan Akhir" : "Detail Langkah") : "Ringkasan Skenario"}
        </h2>

        {started && (
          <button
            type="button"
            onClick={onBackToOverview}
            className="rounded-full border border-[var(--line-mid)] bg-[var(--panel-alt)] px-2.5 py-0.5 text-[10px] font-bold text-[var(--ink-strong)] transition-colors hover:border-[var(--active)]"
          >
            ‹ Ringkasan
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {!started ? (
          <>
            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold text-[var(--ink-strong)]">
                  {scenario.name}
                </h3>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase text-white ${
                    mode === "attack" ? "bg-[var(--red)]" : "bg-[var(--green)]"
                  }`}
                >
                  {mode === "attack" ? "Serangan" : "Pertahanan"}
                </span>
              </div>
              <p className="mt-0.5 text-xs font-medium text-[var(--ink-soft)]">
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
                  className="font-mono-tech rounded-full border border-[var(--line-soft)] bg-[var(--panel-alt)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--ink-soft)]"
                >
                  {tag}
                </span>
              ))}
            </div>

            <dl className="space-y-2 border-t border-[var(--line-soft)] pt-3">
              {scenario.overview.facts.map((fact) => (
                <div
                  key={fact.label}
                  className="rounded-lg border border-[var(--line-soft)] bg-[var(--panel-alt)] px-3 py-2 text-[11px]"
                >
                  <dt className="text-[10px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                    {fact.label}
                  </dt>
                  <dd className="mt-0.5 font-medium text-[var(--ink-strong)]">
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
                className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase text-white ${
                  mode === "attack" ? "bg-[var(--red)]" : "bg-[var(--green)]"
                }`}
              >
                {mode === "attack" ? "Eksploitasi Berhasil" : "Ancaman Dicegah"}
              </span>
              <h3 className="mt-2 text-base font-bold text-[var(--ink-strong)]">
                {branch.outro.title}
              </h3>
              <p className="text-xs font-medium text-[var(--ink-soft)]">
                {branch.outro.subtitle}
              </p>
              <p className="mt-3 text-xs leading-relaxed text-[var(--ink)]">
                {branch.outro.summary}
              </p>
            </div>

            <dl className="space-y-2 border-t border-[var(--line-soft)] pt-3">
              {branch.outro.facts.map((fact) => (
                <div
                  key={fact.label}
                  className="rounded-lg border border-[var(--line-soft)] bg-[var(--panel-alt)] px-3 py-2 text-[11px]"
                >
                  <dt className="text-[10px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                    {fact.label}
                  </dt>
                  <dd className="mt-0.5 font-medium text-[var(--ink-strong)]">
                    {fact.value}
                  </dd>
                </div>
              ))}
            </dl>

            {mode === "attack" && (
              <button
                type="button"
                onClick={() => onSwitchMode("defend")}
                className="w-full rounded-lg border border-[var(--green)] bg-[color-mix(in_srgb,var(--green)_15%,transparent)] px-3 py-2 text-xs font-bold text-[var(--green)] transition-colors hover:bg-[var(--green)] hover:text-white"
              >
                Lihat Mode Pertahanan ›
              </button>
            )}

            {scenario.mitigation && (
              <div className="rounded-lg border border-[var(--line-mid)] bg-[var(--panel-alt)] p-3 space-y-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--green)]">
                  Perbaikan Aman · {scenario.mitigation.title}
                </div>
                <pre className="font-mono-tech overflow-x-auto rounded-md border border-[var(--line-soft)] bg-[var(--bg)] p-2.5 text-[10px] leading-relaxed text-[var(--ink-strong)]">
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
                <div className="font-mono-tech text-[10px] font-bold tracking-wider text-[var(--active)] uppercase">
                  Langkah {step.index + 1} dari {branch.steps.length}
                </div>
                <h3 className="mt-1 text-base font-bold text-[var(--ink-strong)]">
                  {step.title}
                </h3>
                <p className="mt-0.5 text-xs font-medium text-[var(--ink-soft)]">
                  {step.summary}
                </p>
                <p className="mt-3 text-xs leading-relaxed text-[var(--ink)]">
                  {step.detail}
                </p>
              </div>

              <dl className="space-y-2 border-t border-[var(--line-soft)] pt-3">
                {step.facts.map((fact) => (
                  <div
                    key={fact.label}
                    className="rounded-lg border border-[var(--line-soft)] bg-[var(--panel-alt)] px-3 py-2 text-[11px]"
                  >
                    <dt className="text-[10px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                      {fact.label}
                    </dt>
                    <dd className="font-mono-tech mt-0.5 font-medium text-[var(--ink-strong)]">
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
