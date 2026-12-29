"use client";

import { useState } from "react";
import { UI_TEXT } from "@/engine/i18n";
import type { LocaleMode } from "@/engine/storage";
import type { ColorTone, WireHexPayload } from "@/types/inspector";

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

export function WireHexView({
  payload,
  locale,
}: {
  payload: WireHexPayload;
  locale: LocaleMode;
}) {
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
      <div className="border-b border-(--line-soft) px-4 py-2.5">
        <div className="flex h-2 w-full overflow-hidden rounded-full bg-(--line-soft)">
          {payload.layers.map((layer) => {
            const pct =
              ((layer.to - layer.from) / Math.max(payload.bytes.length, 1)) * 100;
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
              <span className="font-bold text-(--ink-strong)">{layer.name}</span>{" "}
              <span className="text-(--ink-muted)">{layer.to - layer.from}B</span>
            </div>
          ))}
        </div>
      </div>

      <div className="grid flex-1 min-h-0 grid-cols-1 divide-y divide-(--line-soft) lg:grid-cols-2 lg:divide-x lg:divide-y-0">
        <div className="space-y-4 overflow-y-auto p-4">
          {payload.layers.map((layer) => {
            const fields = payload.fields.filter((f) => f.layerId === layer.id);
            return (
              <section key={layer.id} className="space-y-1.5">
                <h4 className="border-b border-(--line-soft) pb-1 text-xs font-extrabold text-(--ink-strong)">
                  <span>{layer.name}</span>{" "}
                  <span className="font-medium text-(--ink-muted)">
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
                        <span className="font-bold text-(--ink-soft)">{field.name}</span>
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

        <div className="font-mono-tech overflow-y-auto bg-(--panel-alt) p-4 text-[11px]">
          <div className="mb-2 flex items-center justify-between text-[10px] font-extrabold tracking-wider text-(--ink-muted) uppercase">
            <span>BYTE</span>
            <span>
              {payload.bytes.length} {t.byteUnit}
            </span>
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
                        } ${isHighlighted ? "bg-(--active) font-extrabold text-white!" : ""}`}
                      >
                        {byteVal === null ? "··" : byteVal.toString(16).padStart(2, "0")}
                      </span>
                    );
                  })}
                </div>
                <div className="ml-auto hidden text-(--ink-soft) sm:flex">
                  {slice.map((b, idx) => (
                    <span key={offset + idx}>
                      {b === null ? "·" : b >= 32 && b < 127 ? String.fromCharCode(b) : "."}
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
