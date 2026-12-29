"use client";

import { UI_TEXT } from "@/engine/i18n";
import type { LocaleMode } from "@/engine/storage";
import type { TelemetryPayload } from "@/types/inspector";

export function TelemetryView({
  payload,
  locale,
}: {
  payload: TelemetryPayload;
  locale: LocaleMode;
}) {
  const t = UI_TEXT[locale];
  return (
    <div className="flex-1 space-y-4 overflow-y-auto p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-(--green) bg-[color-mix(in_srgb,var(--green)_10%,transparent)] p-3.5">
        <div>
          <div className="font-mono-tech text-[10px] font-bold tracking-wider text-(--green) uppercase">
            {payload.sensor} · {payload.ruleId}
          </div>
          <h4 className="mt-0.5 text-sm font-extrabold text-(--ink-strong)">
            {payload.ruleName}
          </h4>
        </div>
        <span className="font-mono-tech rounded-full bg-(--green) px-3 py-1 text-[11px] font-bold text-white">
          {t.telemetryAction}: {payload.action}
        </span>
      </div>

      <div className="space-y-2">
        <div className="text-[10px] font-extrabold tracking-wider text-(--ink-muted) uppercase">
          {t.detectedPattern}
        </div>
        <pre className="well-3d font-mono-tech overflow-x-auto rounded-xl p-3 text-xs text-(--ink-strong)">
          {payload.matchedInput}
        </pre>
      </div>

      <p className="text-xs leading-relaxed text-(--ink)">{payload.explanation}</p>

      {payload.mitigationHint && (
        <div className="well-3d rounded-xl p-3.5 text-xs text-(--ink-soft)">
          <strong className="text-(--ink-strong)">{t.mitigationTips}</strong>{" "}
          {payload.mitigationHint}
        </div>
      )}
    </div>
  );
}
