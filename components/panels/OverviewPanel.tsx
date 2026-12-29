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
  const isAttack = mode === "attack";

  const modePillClass = isAttack
    ? "pill-3d border-[color-mix(in_srgb,var(--red)_42%,var(--line-mid))] bg-[color-mix(in_srgb,var(--red)_14%,var(--panel-hi))] text-(--red)"
    : "pill-3d border-[color-mix(in_srgb,var(--green)_42%,var(--line-mid))] bg-[color-mix(in_srgb,var(--green)_14%,var(--panel-hi))] text-(--green)";

  const modeDotClass = isAttack ? "bg-(--red)" : "bg-(--green)";

  return (
    <aside className="surface-3d flex h-full min-h-0 flex-col overflow-hidden rounded-2xl">
      <div className="flex items-center justify-between gap-2 border-b border-(--line-soft) px-4 py-3">
        <h2 className="text-xs font-bold tracking-tight text-(--ink-strong)">
          {started ? (done ? "Ringkasan Akhir" : "Detail Langkah") : "Ringkasan Skenario"}
        </h2>

        {started ? (
          <button
            type="button"
            onClick={onBackToOverview}
            className="btn-3d rounded-full px-2.5 py-0.5 text-[10px] font-bold text-(--ink-strong)"
          >
            ‹ Ringkasan
          </button>
        ) : (
          <span
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2 py-1 text-[9.5px] font-extrabold leading-none tracking-wider uppercase ${modePillClass}`}
          >
            <span aria-hidden="true" className={`orb-3d h-1.5 w-1.5 rounded-full ${modeDotClass}`} />
            {isAttack ? "Serangan" : "Pertahanan"}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-3.5">
        {!started ? (
          <>
            <div className="space-y-2">
              <div>
                <h3 className="text-base font-bold leading-snug text-(--ink-strong)">
                  {scenario.name}
                </h3>
                <p className="mt-0.5 text-xs font-medium text-(--ink-soft)">
                  {scenario.overview.fullName}
                </p>
              </div>

              <p className="text-xs leading-relaxed text-(--ink)">
                {scenario.overview.description}
              </p>

              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {scenario.tags.map((tag) => (
                  <span
                    key={tag}
                    className="btn-3d font-mono-tech rounded-full px-2.5 py-0.5 text-[10px] font-semibold text-(--ink-soft)"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <dl className="flex flex-1 flex-col justify-between gap-2 border-t border-(--line-soft) pt-3">
              {scenario.overview.facts.map((fact) => (
                <div
                  key={fact.label}
                  className="well-3d flex flex-1 flex-col justify-center rounded-xl px-3 py-2 text-[11px]"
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
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[9.5px] font-extrabold leading-none tracking-wider uppercase ${modePillClass}`}
              >
                <span aria-hidden="true" className={`orb-3d h-1.5 w-1.5 rounded-full ${modeDotClass}`} />
                {isAttack ? "Eksploitasi Berhasil" : "Ancaman Dicegah"}
              </span>
              <h3 className="mt-2 text-base font-bold text-(--ink-strong)">
                {branch.outro.title}
              </h3>
              <p className="text-xs font-medium text-(--ink-soft)">
                {branch.outro.subtitle}
              </p>
              <p className="mt-2.5 text-xs leading-relaxed text-(--ink)">
                {branch.outro.summary}
              </p>
            </div>

            <dl className="flex flex-1 flex-col justify-between gap-2 border-t border-(--line-soft) pt-3">
              {branch.outro.facts.map((fact) => (
                <div
                  key={fact.label}
                  className="well-3d flex flex-1 flex-col justify-center rounded-xl px-3 py-2 text-[11px]"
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

            {isAttack && (
              <button
                type="button"
                onClick={() => onSwitchMode("defend")}
                className="btn-3d-green w-full shrink-0 rounded-xl px-3 py-2 text-xs font-bold"
              >
                Lihat Mode Pertahanan ›
              </button>
            )}

            {scenario.mitigation && (
              <div className="well-3d shrink-0 rounded-xl p-3 space-y-2">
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
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-tech text-[10px] font-bold tracking-wider text-(--active) uppercase">
                    Langkah {step.index + 1} dari {branch.steps.length}
                  </span>
                  <span
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2 py-0.5 text-[9px] font-extrabold leading-none tracking-wider uppercase ${modePillClass}`}
                  >
                    <span aria-hidden="true" className={`orb-3d h-1.5 w-1.5 rounded-full ${modeDotClass}`} />
                    {isAttack ? "Serangan" : "Pertahanan"}
                  </span>
                </div>
                <h3 className="mt-1 text-base font-bold text-(--ink-strong)">
                  {step.title}
                </h3>
                <p className="mt-0.5 text-xs font-medium text-(--ink-soft)">
                  {step.summary}
                </p>
                <p className="mt-2.5 text-xs leading-relaxed text-(--ink)">
                  {step.detail}
                </p>
              </div>

              <dl className="flex flex-1 flex-col justify-between gap-2 border-t border-(--line-soft) pt-3">
                {step.facts.map((fact) => (
                  <div
                    key={fact.label}
                    className="well-3d flex flex-1 flex-col justify-center rounded-xl px-3 py-2 text-[11px]"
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

      {/* Compact Mode Footer Bar */}
      <div className="flex shrink-0 items-center justify-between border-t border-(--line-soft) bg-(--panel-alt) px-3.5 py-2 text-[10px] text-(--ink-muted)">
        <span className="font-mono-tech font-semibold">
          {branch.steps.length} langkah · {branch.events.length} event
        </span>
        <button
          type="button"
          onClick={() => onSwitchMode(isAttack ? "defend" : "attack")}
          className="font-bold text-(--active) hover:underline"
        >
          {isAttack ? "Mode Pertahanan ›" : "Mode Serangan ›"}
        </button>
      </div>
    </aside>
  );
}
