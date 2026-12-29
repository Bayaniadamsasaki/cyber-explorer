"use client";

import { HttpPayloadView } from "@/components/inspector/HttpPayloadView";
import { TelemetryView } from "@/components/inspector/TelemetryView";
import { WireHexView } from "@/components/inspector/WireHexView";
import { UI_TEXT } from "@/engine/i18n";
import type { LocaleMode } from "@/engine/storage";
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
      <div className="flex items-center justify-between gap-3 border-b border-(--line-mid) px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-(--active) text-xs font-extrabold text-white">
            {event.row.no}
          </span>
          <div className="min-w-0">
            <div className="truncate text-xs font-extrabold text-(--ink-strong) uppercase">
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
