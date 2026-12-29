"use client";

import { ScenarioSidebar } from "@/components/sidebar/ScenarioSidebar";
import { UI_TEXT } from "@/engine/i18n";
import type { LocaleMode } from "@/engine/storage";
import type {
  ScenarioBranch,
  ScenarioDefinition,
  ScenarioMode,
  ScenarioProgress,
} from "@/types/scenario";

interface MobileScenarioDrawerProps {
  open: boolean;
  scenarios: readonly ScenarioDefinition[];
  activeScenarioId: string;
  activeMode: ScenarioMode;
  activeStep: number;
  started: boolean;
  done: boolean;
  activeBranch: ScenarioBranch;
  progressMap: Record<string, ScenarioProgress>;
  locale: LocaleMode;
  onSelectScenario: (id: string, stepIndex?: number) => void;
  onClose: () => void;
}

export function MobileScenarioDrawer({
  open,
  scenarios,
  activeScenarioId,
  activeMode,
  activeStep,
  started,
  done,
  activeBranch,
  progressMap,
  locale,
  onSelectScenario,
  onClose,
}: MobileScenarioDrawerProps) {
  if (!open) return null;
  const t = UI_TEXT[locale];

  return (
    <div
      className="fixed inset-0 z-40 flex justify-center bg-black/55 backdrop-blur-xs md:justify-start xl:hidden"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t.sidebarTitle}
    >
      <div
        className="h-dvh w-full max-w-105 p-2.5 pb-4 sm:p-3 sm:pb-4 md:w-90 md:max-w-none"
        onClick={(e) => e.stopPropagation()}
      >
        <ScenarioSidebar
          scenarios={scenarios}
          activeScenarioId={activeScenarioId}
          activeMode={activeMode}
          activeStep={activeStep}
          started={started}
          done={done}
          activeBranch={activeBranch}
          progressMap={progressMap}
          locale={locale}
          onSelectScenario={(id, stepIndex) => {
            onSelectScenario(id, stepIndex);
            onClose();
          }}
          onCloseDrawer={onClose}
        />
      </div>
    </div>
  );
}
