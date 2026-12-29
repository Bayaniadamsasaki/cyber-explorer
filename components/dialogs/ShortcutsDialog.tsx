"use client";

import { UI_TEXT } from "@/engine/i18n";
import type { LocaleMode } from "@/engine/storage";

interface ShortcutsDialogProps {
  open: boolean;
  locale: LocaleMode;
  onClose: () => void;
}

export function ShortcutsDialog({ open, locale, onClose }: ShortcutsDialogProps) {
  if (!open) return null;
  const t = UI_TEXT[locale];

  const groups = [
    {
      title: t.playbackGroup,
      items: [
        { keys: [locale === "id" ? "Spasi" : "Space"], desc: t.shortcutPlayPause },
        { keys: ["→"], desc: t.shortcutNextStep },
        { keys: ["←"], desc: t.shortcutPrevStep },
        { keys: ["S"], desc: t.shortcutStepEvent },
        { keys: ["1–9"], desc: t.shortcutJumpStep },
        { keys: ["[", "]"], desc: t.shortcutSpeed },
        { keys: ["Esc"], desc: t.shortcutEsc },
      ],
    },
    {
      title: t.viewModeGroup,
      items: [
        { keys: ["M"], desc: t.shortcutMode },
        { keys: ["V"], desc: t.shortcutView },
        { keys: ["D"], desc: t.shortcutFocus },
        { keys: ["L"], desc: t.shortcutList },
        { keys: ["T"], desc: t.shortcutTheme },
        { keys: ["Ctrl K", "/"], desc: t.shortcutSearch },
        { keys: ["N", "P"], desc: t.shortcutScenario },
      ],
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/55 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t.shortcutsHeading}
    >
      <div
        className="surface-3d-floating w-full max-w-2xl overflow-hidden rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-(--line-mid) px-5 py-3.5">
          <h2 className="text-sm font-bold tracking-tight text-(--ink-strong)">
            {t.shortcutsHeading}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="btn-3d grid h-7 w-7 place-items-center rounded-lg text-xs font-bold"
          >
            ✕
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 p-5 sm:grid-cols-2">
          {groups.map((group) => (
            <div key={group.title}>
              <h3 className="mb-2 text-[11px] font-extrabold tracking-widest text-(--ink-muted)">
                {group.title}
              </h3>
              <dl className="divide-y divide-(--line-soft)">
                {group.items.map((item) => (
                  <div
                    key={item.desc}
                    className="flex items-center justify-between gap-3 py-2 text-xs"
                  >
                    <dt className="flex items-center gap-1">
                      {item.keys.map((k) => (
                        <kbd
                          key={k}
                          className="kbd-3d font-mono-tech rounded-md px-1.5 py-0.5 text-[10px] font-semibold text-(--ink-strong)"
                        >
                          {k}
                        </kbd>
                      ))}
                    </dt>
                    <dd className="text-right text-(--ink-soft)">
                      {item.desc}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
