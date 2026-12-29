"use client";

import { UI_TEXT } from "@/engine/i18n";
import { PLAYBACK_SPEEDS } from "@/engine/playback";
import type { LocaleMode } from "@/engine/storage";
import type { PlaybackSpeed } from "@/types/scenario";

interface PlaybackDockProps {
  speed: PlaybackSpeed;
  playing: boolean;
  done: boolean;
  activeStep: number;
  canStepForward: boolean;
  locale: LocaleMode;
  onSetSpeed: (speed: PlaybackSpeed) => void;
  onPrevStep: () => void;
  onTogglePlay: () => void;
  onStepForward: () => void;
  onReset: () => void;
}

export function PlaybackDock({
  speed,
  playing,
  done,
  activeStep,
  canStepForward,
  locale,
  onSetSpeed,
  onPrevStep,
  onTogglePlay,
  onStepForward,
  onReset,
}: PlaybackDockProps) {
  const t = UI_TEXT[locale];

  return (
    <div className="md:surface-3d-floating flex shrink-0 items-center justify-center gap-2 border-t border-(--line-soft) bg-(--panel-alt) px-2 py-2 md:absolute md:bottom-4 md:left-1/2 md:z-10 md:-translate-x-1/2 md:rounded-full md:px-3 md:py-1.5">
      <div className="relative inline-flex items-center">
        <select
          aria-label={t.speedLabel}
          value={speed}
          onChange={(e) => onSetSpeed(Number(e.target.value) as PlaybackSpeed)}
          className="btn-3d font-mono-tech h-9 cursor-pointer appearance-none rounded-full pl-3 pr-6.5 text-[11px] font-bold leading-none text-(--ink-strong) outline-none md:h-7 md:pl-2.5 md:pr-6"
        >
          {PLAYBACK_SPEEDS.map((s) => (
            <option key={s} value={s} className="bg-(--panel) text-(--ink-strong)">
              {s}×
            </option>
          ))}
        </select>
        <svg
          viewBox="0 0 12 12"
          fill="none"
          aria-hidden="true"
          className="pointer-events-none absolute right-2.5 top-1/2 h-2.5 w-2.5 -translate-y-1/2 text-(--ink-muted) md:right-2"
        >
          <path
            d="M2.5 4.25L6 7.75L9.5 4.25"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      <button
        type="button"
        onClick={onPrevStep}
        disabled={activeStep < 0}
        title={t.prevStepTitle}
        className="btn-3d grid h-9 w-9 place-items-center rounded-full text-xs font-bold text-(--ink-strong) md:h-7 md:w-7"
      >
        ‹
      </button>

      <button
        type="button"
        onClick={onTogglePlay}
        title={t.playPauseTitle}
        className="btn-3d-accent h-9 min-w-23 rounded-full px-4 text-xs font-bold text-white md:h-7 md:min-w-21.5 md:px-3.5 md:text-[11px]"
      >
        {playing ? t.pause : done ? t.replay : t.play}
      </button>

      <button
        type="button"
        onClick={onStepForward}
        disabled={!canStepForward}
        title={t.stepForwardTitle}
        className="btn-3d h-9 rounded-full px-3.5 text-xs font-bold text-(--ink-strong) disabled:opacity-40 md:h-7 md:px-3 md:text-[11px]"
      >
        {t.stepBtn}
      </button>

      <button
        type="button"
        onClick={onReset}
        title={t.resetTitle}
        className="btn-3d grid h-9 w-9 place-items-center rounded-full text-xs font-bold text-(--ink-soft) hover:text-(--ink-strong) md:h-7 md:w-7"
      >
        ↻
      </button>
    </div>
  );
}
