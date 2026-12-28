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
    <aside className="surface-3d flex h-full min-h-0 flex-col overflow-hidden rounded-2xl">
      <div className="flex items-center justify-between gap-2 border-b border-(--line-soft) px-4 py-3">
        <h2 className="text-xs font-bold tracking-tight text-(--ink-strong)">
          {started ? (done ? "Ringkasan Akhir" : "Detail Langkah") : "Ringkasan Skenario"}
        </h2>

        {started && (
          <button
            type="button"
            onClick={onBackToOverview}
            className="btn-3d rounded-full px-2.5 py-0.5 text-[10px] font-bold text-(--ink-strong)"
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
                <h3 className="text-base font-bold text-(--ink-strong)">
                  {scenario.name}
                </h3>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase text-white ${
                    mode === "attack" ? "btn-3d-red" : "btn-3d-green"
                  }`}
                >
                  {mode === "attack" ? "Serangan" : "Pertahanan"}
                </span>
              </div>
              <p className="mt-0.5 text-xs font-medium text-(--ink-soft)">
                {scenario.overview.fullName}
              </p>
              <p className="mt-3 text-xs leading-relaxed text-(--ink)">
                {scenario.overview.description}
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {scenario.tags.map((tag) => (
                <span
                  key={tag}
                  className="btn-3d font-mono-tech rounded-full px-2.5 py-0.5 text-[10px] font-semibold text-(--ink-soft)"
                >
                  {tag}
                </span>
              ))}
            </div>

            <dl className="space-y-2 border-t border-(--line-soft) pt-3">
              {scenario.overview.facts.map((fact) => (
                <div
                  key={fact.label}
                  className="well-3d rounded-xl px-3 py-2 text-[11px]"
                >
                  <dt className="text-[10px] font-bold uppercase tracking-wider text-(--ink-muted)">
                    {fact.label}
                  </dt>
                  <dd className="mt-0.5 font-medium text-(--ink-strong)">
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
                  mode === "attack" ? "btn-3d-red" : "btn-3d-green"
                }`}
              >
                {mode === "attack" ? "Eksploitasi Berhasil" : "Ancaman Dicegah"}
              </span>
              <h3 className="mt-2 text-base font-bold text-(--ink-strong)">
                {branch.outro.title}
              </h3>
              <p className="text-xs font-medium text-(--ink-soft)">
                {branch.outro.subtitle}
              </p>
              <p className="mt-3 text-xs leading-relaxed text-(--ink)">
                {branch.outro.summary}
              </p>
            </div>

            <dl className="space-y-2 border-t border-(--line-soft) pt-3">
              {branch.outro.facts.map((fact) => (
                <div
                  key={fact.label}
                  className="well-3d rounded-xl px-3 py-2 text-[11px]"
                >
                  <dt className="text-[10px] font-bold uppercase tracking-wider text-(--ink-muted)">
                    {fact.label}
                  </dt>
                  <dd className="mt-0.5 font-medium text-(--ink-strong)">
                    {fact.value}
                  </dd>
                </div>
              ))}
            </dl>

            {mode === "attack" && (
              <button
                type="button"
                onClick={() => onSwitchMode("defend")}
                className="btn-3d-green w-full rounded-xl px-3 py-2 text-xs font-bold"
              >
                Lihat Mode Pertahanan ›
              </button>
            )}

            {scenario.mitigation && (
              <div className="well-3d rounded-xl p-3 space-y-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-(--green)">
                  Perbaikan Aman · {scenario.mitigation.title}
                </div>
                <pre className="font-mono-tech overflow-x-auto rounded-lg border border-(--line-soft) bg-(--bg) p-2.5 text-[10px] leading-relaxed text-(--ink-strong)">
                  <code>{scenario.mitigation.secureSnippet}</code>
                </pre>
                <p className="text-[11px] leading-relaxed text-(--ink-soft)">
                  {scenario.mitigation.explanation}
                </p>
              </div>
            )}
          </>
        ) : (
          step && (
            <>
              <div>
                <div className="font-mono-tech text-[10px] font-bold tracking-wider text-(--active) uppercase">
                  Langkah {step.index + 1} dari {branch.steps.length}
                </div>
                <h3 className="mt-1 text-base font-bold text-(--ink-strong)">
                  {step.title}
                </h3>
                <p className="mt-0.5 text-xs font-medium text-(--ink-soft)">
                  {step.summary}
                </p>
                <p className="mt-3 text-xs leading-relaxed text-(--ink)">
                  {step.detail}
                </p>
              </div>

              <dl className="space-y-2 border-t border-(--line-soft) pt-3">
                {step.facts.map((fact) => (
                  <div
                    key={fact.label}
                    className="well-3d rounded-xl px-3 py-2 text-[11px]"
                  >
                    <dt className="text-[10px] font-bold uppercase tracking-wider text-(--ink-muted)">
                      {fact.label}
                    </dt>
                    <dd className="font-mono-tech mt-0.5 font-medium text-(--ink-strong)">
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
