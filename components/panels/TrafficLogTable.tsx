"use client";

import { PLAYBACK_SPEEDS } from "@/engine/playback";
import type { ColorTone } from "@/types/inspector";
import type {
  PlaybackSpeed,
  ScenarioDefinition,
  TrafficEvent,
} from "@/types/scenario";

interface TrafficLogTableProps {
  scenario: ScenarioDefinition;
  visibleEvents: TrafficEvent[];
  totalEvents: number;
  playing: boolean;
  done: boolean;
  speed: PlaybackSpeed;
  inspectedEventId: string | null;
  onTogglePlay: () => void;
  onStepForward: () => void;
  onPrevStep: () => void;
  onReset: () => void;
  onChangeSpeed: (speed: PlaybackSpeed) => void;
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
  totalEvents,
  playing,
  done,
  speed,
  inspectedEventId,
  onTogglePlay,
  onStepForward,
  onPrevStep,
  onReset,
  onChangeSpeed,
  onInspectEvent,
}: TrafficLogTableProps) {
  return (
    <section className="flex h-full min-h-0 flex-col border border-[var(--line-mid)] bg-[var(--panel)]">
      {/* Header + Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line-soft)] px-4 py-2">
        <div className="flex flex-wrap items-center gap-4">
          <h2 className="text-xs font-extrabold tracking-[0.12em] text-[var(--ink-strong)] uppercase">
            Log Trafik &amp; Telemetri
          </h2>

          <div className="hidden sm:flex items-center gap-3 text-[11px] text-[var(--ink-soft)]">
            {scenario.legend.map((item) => (
              <span key={item.label} className="inline-flex items-center gap-1.5">
                <span className={`h-2 w-2 rounded-full ${DOT_BG[item.tone]}`} />
                {item.label}
              </span>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Speed selector */}
          <select
            aria-label="Kecepatan simulasi"
            value={speed}
            onChange={(e) => onChangeSpeed(Number(e.target.value) as PlaybackSpeed)}
            className="h-8 rounded-[2px] border border-[var(--line-mid)] bg-[var(--panel-alt)] px-2 text-xs font-bold text-[var(--ink-strong)]"
          >
            {PLAYBACK_SPEEDS.map((s) => (
              <option key={s} value={s}>
                {s}×
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onPrevStep}
            title="Langkah sebelumnya (←)"
            className="grid h-8 w-8 place-items-center rounded-[2px] border border-[var(--line-mid)] bg-[var(--panel)] text-xs font-bold text-[var(--ink-strong)] hover:border-[var(--active)]"
          >
            ‹
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            title="Mulai / Jeda (Spasi)"
            className="h-8 min-w-[92px] rounded-[2px] bg-[var(--active)] px-3 text-xs font-extrabold tracking-wider text-white transition-opacity hover:opacity-90"
          >
            {playing ? "❚❚ JEDA" : done ? "▶ ULANGI" : "▶ MULAI"}
          </button>

          <button
            type="button"
            onClick={onStepForward}
            disabled={visibleEvents.length >= totalEvents}
            title="Maju satu event (S)"
            className="h-8 rounded-[2px] border border-[var(--line-mid)] bg-[var(--panel)] px-2.5 text-xs font-bold text-[var(--ink-strong)] hover:border-[var(--active)] disabled:opacity-40"
          >
            LANGKAH
          </button>

          <button
            type="button"
            onClick={onReset}
            title="Ulang dari awal (Esc)"
            className="h-8 rounded-[2px] border border-[var(--line-mid)] bg-[var(--panel)] px-2.5 text-xs font-bold text-[var(--ink-soft)] hover:border-[var(--active)] hover:text-[var(--ink-strong)]"
          >
            ↻ RESET
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-auto">
        <table className="w-full border-collapse text-left text-[11px]">
          <thead className="sticky top-0 z-10 border-b border-[var(--line-soft)] bg-[var(--panel-alt)] text-[10px] font-extrabold tracking-wider text-[var(--ink-muted)] uppercase">
            <tr>
              <th className="px-3 py-1.5 w-12">NO.</th>
              <th className="px-3 py-1.5 w-20">WAKTU</th>
              <th className="px-3 py-1.5">SUMBER</th>
              <th className="px-3 py-1.5">TUJUAN</th>
              <th className="px-3 py-1.5 w-24">PROTO</th>
              <th className="px-3 py-1.5">INFO</th>
              <th className="px-3 py-1.5 w-20 text-right">UKURAN</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--line-soft)]">
            {visibleEvents.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="px-4 py-6 text-center text-xs text-[var(--ink-muted)]"
                >
                  Tekan <strong>MULAI</strong> atau <strong>LANGKAH</strong> untuk merekam trafik &amp; telemetri. Klik baris berlabel{" "}
                  <span className="underline">PERIKSA</span> untuk membuka inspektor mendalam.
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
                    <td className="px-3 py-1.5 font-bold">
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          className={`inline-grid h-4 w-4 place-items-center rounded-full text-[9px] text-white ${DOT_BG[ev.tone]}`}
                        >
                          {ev.row.no}
                        </span>
                      </span>
                    </td>
                    <td className="px-3 py-1.5 tabular-nums text-[var(--ink-soft)]">
                      {ev.row.timeSec.toFixed(3)}s
                    </td>
                    <td className="px-3 py-1.5 font-medium text-[var(--ink-strong)]">
                      {ev.row.source}
                    </td>
                    <td className="px-3 py-1.5 font-medium text-[var(--ink-strong)]">
                      {ev.row.destination}
                    </td>
                    <td className="px-3 py-1.5 font-bold text-[var(--ink)]">
                      {ev.row.protocol}
                    </td>
                    <td className="px-3 py-1.5 text-[var(--ink-strong)]">
                      <span className="inline-flex items-center gap-2">
                        <span>{ev.row.info}</span>
                        {hasInspector && (
                          <span className="rounded-[2px] border border-[var(--active)] px-1 text-[9px] font-bold text-[var(--active)]">
                            PERIKSA
                          </span>
                        )}
                      </span>
                    </td>
                    <td className="px-3 py-1.5 text-right tabular-nums text-[var(--ink-soft)]">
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
