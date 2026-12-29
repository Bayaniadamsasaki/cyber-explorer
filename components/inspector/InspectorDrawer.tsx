"use client";

import { useState } from "react";
import { UI_TEXT } from "@/engine/i18n";
import type { LocaleMode } from "@/engine/storage";
import type { ColorTone, HttpPayload, TelemetryPayload, WireHexPayload } from "@/types/inspector";
import type { TrafficEvent } from "@/types/scenario";

interface InspectorDrawerProps {
  event: TrafficEvent;
  hasPrev: boolean;
  hasNext: boolean;
  locale: LocaleMode;
  onPrev: () => void;
  onNext: () => void;
  onClose: () => void;
}

const TONE_HEX_BG: Record<ColorTone, string> = {
  blue: "text-(--blue)",
  green: "text-(--green)",
  amber: "text-(--amber)",
  red: "text-(--red)",
  violet: "text-(--violet)",
  grey: "text-(--grey)",
};

const TONE_BAR_BG: Record<ColorTone, string> = {
  blue: "bg-(--blue)",
  green: "bg-(--green)",
  amber: "bg-(--amber)",
  red: "bg-(--red)",
  violet: "bg-(--violet)",
  grey: "bg-(--grey)",
};

function WireHexView({ payload, locale }: { payload: WireHexPayload; locale: LocaleMode }) {
  const t = UI_TEXT[locale];
  const [hoverRange, setHoverRange] = useState<[number, number] | null>(null);

  const getLayerForByte = (idx: number) =>
    payload.layers.find((l) => idx >= l.from && idx < l.to);

  const rows: Array<{ offset: number; slice: Array<number | null> }> = [];
  for (let i = 0; i < payload.bytes.length; i += 16) {
    rows.push({ offset: i, slice: payload.bytes.slice(i, i + 16) });
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Proportional Layer Breakdown Bar */}
      <div className="border-b border-(--line-soft) px-4 py-2.5">
        <div className="flex h-2 w-full overflow-hidden rounded-full bg-(--line-soft)">
          {payload.layers.map((layer) => {
            const pct = ((layer.to - layer.from) / Math.max(payload.bytes.length, 1)) * 100;
            return (
              <div
                key={layer.id}
                className={TONE_BAR_BG[layer.tone]}
                style={{ width: `${pct}%` }}
                title={`${layer.name}: ${layer.to - layer.from} bytes`}
              />
            );
          })}
        </div>
        <div className="mt-1.5 flex flex-wrap gap-4 text-[10px]">
          {payload.layers.map((layer) => (
            <div key={layer.id}>
              <span className="font-bold text-(--ink-strong)">
                {layer.name}
              </span>{" "}
              <span className="text-(--ink-muted)">
                {layer.to - layer.from}B
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Split Tree + Hex/ASCII */}
      <div className="grid flex-1 min-h-0 grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-(--line-soft)">
        <div className="overflow-y-auto p-4 space-y-4">
          {payload.layers.map((layer) => {
            const fields = payload.fields.filter((f) => f.layerId === layer.id);
            return (
              <section key={layer.id} className="space-y-1.5">
                <h4 className="border-b border-(--line-soft) pb-1 text-xs font-extrabold text-(--ink-strong)">
                  <span>{layer.name}</span>{" "}
                  <span className="text-(--ink-muted) font-medium">
                    · {layer.to - layer.from} bytes
                  </span>
                </h4>
                <div className="space-y-1.5">
                  {fields.map((field, idx) => (
                    <div
                      key={`${field.name}-${idx}`}
                      onMouseEnter={() => setHoverRange([field.from, field.to])}
                      onMouseLeave={() => setHoverRange(null)}
                      className="rounded-lg px-2.5 py-1.5 text-[11px] transition-colors hover:bg-(--panel-alt)"
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-bold text-(--ink-soft)">
                          {field.name}
                        </span>
                        <span className="font-mono-tech font-semibold text-(--ink-strong)">
                          {field.value}
                          {field.isExample && (
                            <span className="ml-1.5 rounded-full bg-(--amber) px-1.5 py-0.2 text-[9px] font-extrabold text-black">
                              E.G.
                            </span>
                          )}
                        </span>
                      </div>
                      {field.note && (
                        <p className="mt-0.5 text-[10px] leading-snug text-(--ink-muted)">
                          {field.note}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>

        {/* Hex & ASCII Dump */}
        <div className="font-mono-tech overflow-y-auto bg-(--panel-alt) p-4 text-[11px]">
          <div className="mb-2 flex items-center justify-between text-[10px] font-extrabold tracking-wider text-(--ink-muted) uppercase">
            <span>BYTE</span>
            <span>{payload.bytes.length} {t.byteUnit}</span>
          </div>
          <div className="space-y-1">
            {rows.map(({ offset, slice }) => (
              <div key={offset} className="flex items-center gap-3">
                <span className="w-10 shrink-0 text-(--ink-muted)">
                  {offset.toString(16).padStart(4, "0")}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {slice.map((byteVal, idx) => {
                    const absIdx = offset + idx;
                    const layer = getLayerForByte(absIdx);
                    const isHighlighted =
                      hoverRange !== null &&
                      absIdx >= hoverRange[0] &&
                      absIdx < hoverRange[1];
                    return (
                      <span
                        key={absIdx}
                        className={`rounded-xs px-0.5 ${
                          layer ? TONE_HEX_BG[layer.tone] : "text-(--ink-muted)"
                        } ${
                          isHighlighted
                            ? "bg-(--active) text-white! font-extrabold"
                            : ""
                        }`}
                      >
                        {byteVal === null
                          ? "··"
                          : byteVal.toString(16).padStart(2, "0")}
                      </span>
                    );
                  })}
                </div>
                <div className="ml-auto hidden sm:flex text-(--ink-soft)">
                  {slice.map((b, idx) => (
                    <span key={offset + idx}>
                      {b === null
                        ? "·"
                        : b >= 32 && b < 127
                          ? String.fromCharCode(b)
                          : "."}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function HttpPayloadView({ payload, locale }: { payload: HttpPayload; locale: LocaleMode }) {
  const t = UI_TEXT[locale];
  const fullText = payload.rawBody
    ? `${payload.rawHead}\n\n${payload.rawBody}`
    : payload.rawHead;

  // Render raw HTTP with inline highlighted spans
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
          className="rounded bg-[color-mix(in_srgb,var(--red)_24%,transparent)] px-1 text-(--red) font-extrabold underline decoration-wavy"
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
    <div className="grid flex-1 min-h-0 grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-(--line-soft)">
      <div className="overflow-y-auto p-4 space-y-3">
        <div className="text-[10px] font-extrabold uppercase tracking-wider text-(--ink-muted)">
          {t.rawHttp} ({payload.direction === "request" ? t.reqDirection : t.resDirection})
        </div>
        <pre className="well-3d font-mono-tech whitespace-pre-wrap break-all rounded-xl p-3 text-[11px] leading-relaxed text-(--ink-strong)">
          {renderHighlighted()}
        </pre>

        {payload.highlights.map((h, i) => (
          <div
            key={i}
            className="rounded-xl border border-(--red) bg-[color-mix(in_srgb,var(--red)_8%,transparent)] p-3 text-[11px]"
          >
            <div className="font-extrabold text-(--red) uppercase">
              ⚑ {h.label}
            </div>
            <p className="mt-1 text-(--ink) leading-relaxed">
              {h.explanation}
            </p>
          </div>
        ))}
      </div>

      <div className="overflow-y-auto p-4 space-y-4">
        {payload.decodedSections?.map((sec) => (
          <section key={sec.title} className="space-y-2">
            <h4 className="border-b border-(--line-soft) pb-1 text-xs font-extrabold uppercase text-(--ink-strong)">
              {sec.title}
            </h4>
            <dl className="space-y-2">
              {sec.entries.map((entry) => (
                <div
                  key={entry.key}
                  className="well-3d rounded-xl p-2.5 text-[11px]"
                >
                  <dt className="text-[10px] font-bold uppercase text-(--ink-muted)">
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
                    <p className="mt-1 text-[10px] text-(--ink-soft)">
                      {entry.note}
                    </p>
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

function TelemetryView({ payload, locale }: { payload: TelemetryPayload; locale: LocaleMode }) {
  const t = UI_TEXT[locale];
  return (
    <div className="flex-1 overflow-y-auto p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-(--green) bg-[color-mix(in_srgb,var(--green)_10%,transparent)] p-3.5">
        <div>
          <div className="font-mono-tech text-[10px] font-bold uppercase tracking-wider text-(--green)">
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
        <div className="text-[10px] font-extrabold uppercase tracking-wider text-(--ink-muted)">
          {t.detectedPattern}
        </div>
        <pre className="well-3d font-mono-tech overflow-x-auto rounded-xl p-3 text-xs text-(--ink-strong)">
          {payload.matchedInput}
        </pre>
      </div>

      <p className="text-xs leading-relaxed text-(--ink)">
        {payload.explanation}
      </p>

      {payload.mitigationHint && (
        <div className="well-3d rounded-xl p-3.5 text-xs text-(--ink-soft)">
          <strong className="text-(--ink-strong)">{t.mitigationTips}</strong>{" "}
          {payload.mitigationHint}
        </div>
      )}
    </div>
  );
}

export function InspectorDrawer({
  event,
  hasPrev,
  hasNext,
  locale,
  onPrev,
  onNext,
  onClose,
}: InspectorDrawerProps) {
  if (!event.inspector) return null;
  const t = UI_TEXT[locale];

  return (
    <div
      className="fixed inset-0 z-40 flex flex-col bg-(--panel) md:absolute md:inset-0 md:z-20"
      role="region"
      aria-label={locale === "en" ? "Packet & Payload Inspector" : "Inspektor Paket & Payload"}
    >
      {/* Inspector Header */}
      <div className="flex items-center justify-between gap-3 border-b border-(--line-mid) px-4 py-2.5">
        <div className="flex items-center gap-3 min-w-0">
          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-(--active) text-xs font-extrabold text-white">
            {event.row.no}
          </span>
          <div className="min-w-0">
            <div className="truncate text-xs font-extrabold uppercase text-(--ink-strong)">
              {event.packetLabel}
            </div>
            <div className="font-mono-tech truncate text-[10px] text-(--ink-soft)">
              {event.row.timeSec.toFixed(3)}s · {event.row.source} →{" "}
              {event.row.destination} · {event.row.protocol} ·{" "}
              {event.inspector.kind === "telemetry"
                ? event.inspector.sensor
                : event.inspector.seenOn}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            disabled={!hasPrev}
            onClick={onPrev}
            className="btn-3d grid h-9 w-9 place-items-center rounded-lg text-xs font-bold disabled:opacity-35 md:h-7 md:w-7"
          >
            ‹
          </button>
          <button
            type="button"
            disabled={!hasNext}
            onClick={onNext}
            className="btn-3d grid h-9 w-9 place-items-center rounded-lg text-xs font-bold disabled:opacity-35 md:h-7 md:w-7"
          >
            ›
          </button>
          <button
            type="button"
            onClick={onClose}
            title={t.closeInspectorTitle}
            className="btn-3d grid h-9 w-9 place-items-center rounded-lg text-xs font-bold md:h-7 md:w-7"
          >
            ✕
          </button>
        </div>
      </div>

      {event.inspector.kind === "wire" && (
        <WireHexView payload={event.inspector} locale={locale} />
      )}
      {event.inspector.kind === "http" && (
        <HttpPayloadView payload={event.inspector} locale={locale} />
      )}
      {event.inspector.kind === "telemetry" && (
        <TelemetryView payload={event.inspector} locale={locale} />
      )}
    </div>
  );
}
