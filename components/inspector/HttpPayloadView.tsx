"use client";

import { UI_TEXT } from "@/engine/i18n";
import type { LocaleMode } from "@/engine/storage";
import type { ColorTone, HttpPayload } from "@/types/inspector";

const TONE_HEX_BG: Record<ColorTone, string> = {
  blue: "text-(--blue)",
  green: "text-(--green)",
  amber: "text-(--amber)",
  red: "text-(--red)",
  violet: "text-(--violet)",
  grey: "text-(--grey)",
};

export function HttpPayloadView({
  payload,
  locale,
}: {
  payload: HttpPayload;
  locale: LocaleMode;
}) {
  const t = UI_TEXT[locale];
  const fullText = payload.rawBody
    ? `${payload.rawHead}\n\n${payload.rawBody}`
    : payload.rawHead;

  const renderHighlighted = () => {
    if (payload.highlights.length === 0) return fullText;
    const sorted = [...payload.highlights].sort((a, b) => a.start - b.start);
    const parts: React.ReactNode[] = [];
    let cursor = 0;

    sorted.forEach((span, idx) => {
      if (span.start > cursor) {
        parts.push(fullText.slice(cursor, span.start));
      }
      parts.push(
        <mark
          key={idx}
          className="rounded bg-[color-mix(in_srgb,var(--red)_24%,transparent)] px-1 font-extrabold text-(--red) underline decoration-wavy"
          title={span.explanation}
        >
          {fullText.slice(span.start, span.end)}
        </mark>
      );
      cursor = span.end;
    });
    if (cursor < fullText.length) {
      parts.push(fullText.slice(cursor));
    }
    return parts;
  };

  return (
    <div className="grid flex-1 min-h-0 grid-cols-1 divide-y divide-(--line-soft) lg:grid-cols-2 lg:divide-x lg:divide-y-0">
      <div className="space-y-3 overflow-y-auto p-4">
        <div className="text-[10px] font-extrabold tracking-wider text-(--ink-muted) uppercase">
          {t.rawHttp} (
          {payload.direction === "request" ? t.reqDirection : t.resDirection})
        </div>
        <pre className="well-3d font-mono-tech whitespace-pre-wrap break-all rounded-xl p-3 text-[11px] leading-relaxed text-(--ink-strong)">
          {renderHighlighted()}
        </pre>

        {payload.highlights.map((h, i) => (
          <div
            key={i}
            className="rounded-xl border border-(--red) bg-[color-mix(in_srgb,var(--red)_8%,transparent)] p-3 text-[11px]"
          >
            <div className="font-extrabold text-(--red) uppercase">⚑ {h.label}</div>
            <p className="mt-1 leading-relaxed text-(--ink)">{h.explanation}</p>
          </div>
        ))}
      </div>

      <div className="space-y-4 overflow-y-auto p-4">
        {payload.decodedSections?.map((sec) => (
          <section key={sec.title} className="space-y-2">
            <h4 className="border-b border-(--line-soft) pb-1 text-xs font-extrabold text-(--ink-strong) uppercase">
              {sec.title}
            </h4>
            <dl className="space-y-2">
              {sec.entries.map((entry) => (
                <div key={entry.key} className="well-3d rounded-xl p-2.5 text-[11px]">
                  <dt className="text-[10px] font-bold text-(--ink-muted) uppercase">
                    {entry.key}
                  </dt>
                  <dd
                    className={`font-mono-tech mt-0.5 break-all font-semibold ${
                      entry.tone ? TONE_HEX_BG[entry.tone] : "text-(--ink-strong)"
                    }`}
                  >
                    {entry.value}
                  </dd>
                  {entry.note && (
                    <p className="mt-1 text-[10px] text-(--ink-soft)">{entry.note}</p>
                  )}
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </div>
  );
}
