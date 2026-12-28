"use client";

import type { ColorTone } from "@/types/inspector";
import type { ScenarioDefinition, TrafficEvent } from "@/types/scenario";

interface TrafficLogTableProps {
  scenario: ScenarioDefinition;
  visibleEvents: TrafficEvent[];
  inspectedEventId: string | null;
  onInspectEvent: (eventId: string) => void;
}

const DOT_BG: Record<ColorTone, string> = {
  blue: "bg-[var(--blue)]",
  green: "bg-[var(--green)]",
  amber: "bg-[var(--amber)]",
  red: "bg-[var(--red)]",
  violet: "bg-[var(--violet)]",
  grey: "bg-[var(--grey)]",
};

export function TrafficLogTable({
  scenario,
  visibleEvents,
  inspectedEventId,
  onInspectEvent,
}: TrafficLogTableProps) {
  return (
    <section className="flex h-full min-h-0 flex-col overflow-hidden rounded-xl border border-[var(--line-mid)] bg-[var(--panel)] shadow-[var(--shadow-card)]">
      {/* Header + Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line-soft)] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-[var(--active)]" />
          <h2 className="text-xs font-bold tracking-tight text-[var(--ink-strong)]">
            Aliran Trafik &amp; Telemetri
          </h2>
        </div>

        <div className="hidden sm:flex flex-wrap items-center gap-3 text-[11px] text-[var(--ink-soft)]">
          {scenario.legend.map((item) => (
            <span key={item.label} className="inline-flex items-center gap-1.5">
              <span className={`h-2 w-2 rounded-full ${DOT_BG[item.tone]}`} />
              {item.label}
            </span>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-auto">
        <table className="font-mono-tech w-full border-collapse text-left text-[11px]">
          <thead className="sticky top-0 z-10 border-b border-[var(--line-soft)] bg-[var(--panel-alt)] text-[10px] font-bold tracking-wider text-[var(--ink-muted)] uppercase">
            <tr>
              <th className="px-3.5 py-2 w-12">No.</th>
              <th className="px-3 py-2 w-20">Waktu</th>
              <th className="px-3 py-2">Sumber</th>
              <th className="px-3 py-2">Tujuan</th>
              <th className="px-3 py-2 w-24">Proto</th>
              <th className="px-3 py-2">Info</th>
              <th className="px-3.5 py-2 w-20 text-right">Ukuran</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--line-soft)]">
            {visibleEvents.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="font-sans px-4 py-6 text-center text-xs text-[var(--ink-muted)]"
                >
                  Tekan <strong>Mulai</strong> atau <strong>Langkah</strong> pada kontrol kanvas di atas untuk merekam trafik &amp; telemetri.
                </td>
              </tr>
            ) : (
              visibleEvents.map((ev) => {
                const hasInspector = Boolean(ev.inspector);
                const isSelected = inspectedEventId === ev.id;
                return (
                  <tr
                    key={ev.id}
                    tabIndex={hasInspector ? 0 : -1}
                    onClick={() => hasInspector && onInspectEvent(ev.id)}
                    onKeyDown={(e) => {
                      if (hasInspector && (e.key === "Enter" || e.key === " ")) {
                        e.preventDefault();
                        onInspectEvent(ev.id);
                      }
                    }}
                    className={`transition-colors ${
                      hasInspector
                        ? "cursor-pointer hover:bg-[color-mix(in_srgb,var(--active)_10%,transparent)]"
                        : ""
                    } ${
                      isSelected
                        ? "bg-[color-mix(in_srgb,var(--active)_16%,transparent)]"
                        : ""
                    }`}
                  >
                    <td className="px-3.5 py-2 font-bold">
                      <span
                        className={`inline-grid h-4 w-4 place-items-center rounded-full text-[9px] text-white ${DOT_BG[ev.tone]}`}
                      >
                        {ev.row.no}
                      </span>
                    </td>
                    <td className="px-3 py-2 tabular-nums text-[var(--ink-soft)]">
                      {ev.row.timeSec.toFixed(3)}s
                    </td>
                    <td className="px-3 py-2 font-semibold text-[var(--ink-strong)]">
                      {ev.row.source}
                    </td>
                    <td className="px-3 py-2 font-semibold text-[var(--ink-strong)]">
                      {ev.row.destination}
                    </td>
                    <td className="px-3 py-2 font-bold text-[var(--active)]">
                      {ev.row.protocol}
                    </td>
                    <td className="px-3 py-2 text-[var(--ink-strong)]">
                      <span className="inline-flex items-center gap-2">
                        <span>{ev.row.info}</span>
                        {hasInspector && (
                          <span className="rounded-full border border-[var(--active)] px-2 py-0.2 text-[9px] font-bold text-[var(--active)]">
                            Periksa
                          </span>
                        )}
                      </span>
                    </td>
                    <td className="px-3.5 py-2 text-right tabular-nums text-[var(--ink-soft)]">
                      {ev.row.sizeLabel}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
