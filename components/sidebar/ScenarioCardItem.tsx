"use client";

import { SEVERITY_META } from "@/components/sidebar/SidebarMeta";
import { UI_TEXT } from "@/engine/i18n";
import type { LocaleMode } from "@/engine/storage";
import type {
  ScenarioBranch,
  ScenarioDefinition,
  ScenarioMode,
  ScenarioProgress,
} from "@/types/scenario";

interface ScenarioCardItemProps {
  item: ScenarioDefinition;
  isOpen: boolean;
  activeMode: ScenarioMode;
  activeStep: number;
  started: boolean;
  done: boolean;
  activeBranch: ScenarioBranch;
  progress: ScenarioProgress | undefined;
  locale: LocaleMode;
  onSelectScenario: (id: string, stepIndex?: number) => void;
}

export function ScenarioCardItem({
  item,
  isOpen,
  activeMode,
  activeStep,
  started,
  done,
  activeBranch,
  progress,
  locale,
  onSelectScenario,
}: ScenarioCardItemProps) {
  const t = UI_TEXT[locale];
  const atkDone = Boolean(progress?.completedAttack);
  const defDone = Boolean(progress?.completedDefend);
  const sev = SEVERITY_META[item.severity];
  const modeAccent = activeMode === "attack" ? "var(--red)" : "var(--green)";

  return (
    <div
      className={`relative overflow-hidden rounded-xl ${
        isOpen ? "card-3d-active" : "card-3d"
      }`}
      style={
        isOpen
          ? { borderColor: `color-mix(in srgb, ${modeAccent} 52%, var(--line-mid))` }
          : undefined
      }
    >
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
                className={`pill-3d font-mono-tech inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[8.5px] font-bold leading-none uppercase ${sev.bg} ${sev.border} ${sev.text}`}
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
            isOpen ? "text-(--ink-strong)" : "group-hover:text-(--ink-strong)"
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

      <div
        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
          isOpen ? "grid-rows-[1fr] opacity-100" : "pointer-events-none grid-rows-[0fr] opacity-0"
        }`}
      >
        <div className="overflow-hidden">
          <ol className="well-3d mx-2 mb-2 rounded-xl px-2.5 py-2">
            {activeBranch.steps.map((step, sIdx) => {
              const isStepActive = started && !done && activeStep === step.index;
              const isStepDone = started && (done || step.index < activeStep);
              const isLast = sIdx === activeBranch.steps.length - 1;

              return (
                <li key={step.index} className="relative">
                  {!isLast && (
                    <span
                      aria-hidden="true"
                      className={`absolute left-4 top-6.5 -bottom-2 w-[1.5px] -translate-x-1/2 transition-colors ${
                        isStepDone ? "bg-(--green)" : "bg-(--line-mid)"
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
                          isStepActive ? "text-(--active)" : "text-(--ink-strong)"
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
}
