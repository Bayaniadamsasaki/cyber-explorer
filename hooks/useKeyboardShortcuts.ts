"use client";

import { useEffect } from "react";
import { PLAYBACK_SPEEDS } from "@/engine/playback";
import type { PlaybackSpeed } from "@/types/scenario";

interface ShortcutHandlers {
  disabled: boolean;
  hasInspector: boolean;
  currentSpeed: PlaybackSpeed;
  onTogglePlay: () => void;
  onStepForward: () => void;
  onPrevStep: () => void;
  onNextStep: () => void;
  onJumpStep: (stepIndex: number) => void;
  onReset: () => void;
  onCloseInspector: () => void;
  onToggleView: () => void;
  onToggleMode: () => void;
  onToggleFocus: () => void;
  onToggleList: () => void;
  onToggleTheme: () => void;
  onPrevScenario: () => void;
  onNextScenario: () => void;
  onOpenSearch: () => void;
  onOpenShortcuts: () => void;
  onChangeSpeed: (speed: PlaybackSpeed) => void;
}

export function useKeyboardShortcuts(handlers: ShortcutHandlers) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (handlers.disabled) return;

      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);

      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === "k") {
        e.preventDefault();
        handlers.onOpenSearch();
        return;
      }

      if (isInput || e.ctrlKey || e.metaKey || e.altKey) return;

      const key = e.key.length === 1 && e.key !== " " ? e.key.toLowerCase() : e.key;

      switch (key) {
        case " ":
          e.preventDefault();
          if (!e.repeat) handlers.onTogglePlay();
          break;
        case "s":
          e.preventDefault();
          if (!e.repeat) handlers.onStepForward();
          break;
        case "ArrowRight":
          e.preventDefault();
          handlers.onNextStep();
          break;
        case "ArrowLeft":
          e.preventDefault();
          handlers.onPrevStep();
          break;
        case "Escape":
          e.preventDefault();
          if (handlers.hasInspector) {
            handlers.onCloseInspector();
          } else {
            handlers.onReset();
          }
          break;
        case "v":
          e.preventDefault();
          handlers.onToggleView();
          break;
        case "m":
          e.preventDefault();
          handlers.onToggleMode();
          break;
        case "d":
          e.preventDefault();
          handlers.onToggleFocus();
          break;
        case "l":
          e.preventDefault();
          handlers.onToggleList();
          break;
        case "t":
          e.preventDefault();
          handlers.onToggleTheme();
          break;
        case "n":
          e.preventDefault();
          handlers.onNextScenario();
          break;
        case "p":
          e.preventDefault();
          handlers.onPrevScenario();
          break;
        case "/":
          e.preventDefault();
          handlers.onOpenSearch();
          break;
        case "?":
          e.preventDefault();
          handlers.onOpenShortcuts();
          break;
        case "[": {
          e.preventDefault();
          const idx = PLAYBACK_SPEEDS.indexOf(handlers.currentSpeed);
          if (idx > 0) handlers.onChangeSpeed(PLAYBACK_SPEEDS[idx - 1]);
          break;
        }
        case "]": {
          e.preventDefault();
          const idx = PLAYBACK_SPEEDS.indexOf(handlers.currentSpeed);
          if (idx < PLAYBACK_SPEEDS.length - 1) handlers.onChangeSpeed(PLAYBACK_SPEEDS[idx + 1]);
          break;
        }
        default:
          if (/^[1-9]$/.test(key)) {
            e.preventDefault();
            handlers.onJumpStep(Number(key) - 1);
          }
          break;
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handlers]);
}
