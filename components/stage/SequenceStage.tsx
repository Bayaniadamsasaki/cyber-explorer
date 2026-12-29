"use client";

import { TOPOLOGY_NODES } from "@/data/topology/nodes";
import { TOPOLOGY_NODE_EN, UI_TEXT } from "@/engine/i18n";
import type { LocaleMode } from "@/engine/storage";
import type { ColorTone } from "@/types/inspector";
import type { ScenarioBranch, TrafficEvent } from "@/types/scenario";

interface SequenceStageProps {
  branch: ScenarioBranch;
  visibleEvents: TrafficEvent[];
  inspectedEventId: string | null;
  locale: LocaleMode;
  onInspectEvent: (eventId: string) => void;
}

const TONE_COLOR: Record<ColorTone, string> = {
  blue: "var(--blue)",
  green: "var(--green)",
  amber: "var(--amber)",
  red: "var(--red)",
  violet: "var(--violet)",
  grey: "var(--grey)",
};

export function SequenceStage({
  branch,
  visibleEvents,
  inspectedEventId,
  locale,
  onInspectEvent,
}: SequenceStageProps) {
  const t = UI_TEXT[locale];
  const colWidth = 100 / Math.max(branch.nodes.length, 1);

  return (
    <div className="studio-canvas h-full w-full overflow-auto px-3 pb-4 pt-3 sm:px-6 md:pb-20 md:pt-16">
      <div className="min-w-145 sm:min-w-160">
        {/* Actor Column Headers */}
        <div
          className="grid border-b border-(--line-mid) pb-3 text-center"
          style={{
            gridTemplateColumns: `repeat(${branch.nodes.length}, minmax(0, 1fr))`,
          }}
        >
          {branch.nodes.map((nodeId) => {
            const meta = TOPOLOGY_NODES[nodeId];
            const override = branch.nodeLabels?.[nodeId];
            const enFallback = locale === "en" ? TOPOLOGY_NODE_EN[nodeId] : undefined;
            return (
              <div key={nodeId} className="px-2">
                <div className="text-xs font-extrabold text-(--ink-strong)">
                  {override?.name ?? enFallback?.name ?? meta.defaultLabel}
                </div>
                <div className="font-mono-tech text-[11px] text-(--ink-soft)">
                  {override?.address ?? enFallback?.address ?? meta.defaultAddress}
                </div>
              </div>
            );
          })}
        </div>

        {/* Lifelines & Message Arrows */}
        <div className="relative mt-2 space-y-2 py-2">
          {/* Vertical dashed lifelines */}
          <div className="pointer-events-none absolute inset-0 flex">
            {branch.nodes.map((nodeId) => (
              <div
                key={nodeId}
                className="flex-1 flex justify-center"
              >
                <div className="h-full border-l border-dashed border-(--line-mid)" />
              </div>
            ))}
          </div>

          {branch.events.map((ev, idx) => {
            const isVisible = idx < visibleEvents.length;
            const prevStep = idx > 0 ? branch.events[idx - 1].stepIndex : -1;
            const showStepBand = ev.stepIndex !== prevStep;
            const stepMeta = branch.steps[ev.stepIndex];

            const fromCol = branch.nodes.indexOf(ev.from);
            const toCol = branch.nodes.indexOf(ev.to);
            const leftCol = Math.min(fromCol, toCol);
            const rightCol = Math.max(fromCol, toCol);
            const goingRight = toCol >= fromCol;

            const leftPct = (leftCol + 0.5) * colWidth;
            const spanPct = Math.max((rightCol - leftCol) * colWidth, 6);
            const color = TONE_COLOR[ev.tone];
            const isInspected = inspectedEventId === ev.id;

            return (
              <div key={ev.id} className="relative z-10">
                {showStepBand && stepMeta && (
                  <div className="well-3d my-2 flex items-center gap-2 rounded-xl px-3 py-1 text-[10px] font-bold tracking-widest text-(--ink-muted) uppercase">
                    <span>
                      {t.stepWord.toUpperCase()} {stepMeta.index + 1} · {stepMeta.title}
                    </span>
                  </div>
                )}

                <button
                  type="button"
                  disabled={!isVisible || !ev.inspector}
                  onClick={() => ev.inspector && onInspectEvent(ev.id)}
                  className={`relative block w-full rounded-lg py-2 text-left transition-opacity ${
                    isVisible ? "opacity-100" : "opacity-25"
                  } ${ev.inspector && isVisible ? "cursor-pointer hover:bg-[color-mix(in_srgb,var(--active)_8%,transparent)]" : "cursor-default"} ${
                    isInspected ? "bg-[color-mix(in_srgb,var(--active)_14%,transparent)]" : ""
                  }`}
                >
                  <div
                    className="relative flex flex-col items-center"
                    style={{
                      marginLeft: `${leftPct}%`,
                      width: `${spanPct}%`,
                    }}
                  >
                    <span
                      className="btn-3d font-mono-tech mb-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold text-(--ink-strong)"
                      style={{ borderColor: color }}
                    >
                      #{ev.row.no} {ev.packetLabel}
                    </span>
                    <div className="relative flex w-full items-center">
                      {!goingRight && (
                        <span
                          className="text-xs font-bold leading-none"
                          style={{ color }}
                        >
                          ◀
                        </span>
                      )}
                      <div
                        className="h-0.5 flex-1"
                        style={{ backgroundColor: color }}
                      />
                      {goingRight && (
                        <span
                          className="text-xs font-bold leading-none"
                          style={{ color }}
                        >
                          ▶
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
