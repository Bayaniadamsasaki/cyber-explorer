"use client";

interface ShortcutsDialogProps {
  open: boolean;
  onClose: () => void;
}

const GROUPS = [
  {
    title: "PLAYBACK",
    items: [
      { keys: ["Space"], desc: "Play or pause" },
      { keys: ["→"], desc: "Next step" },
      { keys: ["←"], desc: "Previous step" },
      { keys: ["S"], desc: "One event at a time" },
      { keys: ["1–9"], desc: "Jump to step 1..9" },
      { keys: ["[", "]"], desc: "Slower / faster" },
      { keys: ["Esc"], desc: "Close inspector or reset" },
    ],
  },
  {
    title: "VIEW & MODES",
    items: [
      { keys: ["M"], desc: "Toggle Attack / Defend mode" },
      { keys: ["V"], desc: "Network or Sequence view" },
      { keys: ["D"], desc: "Diagram-only mode" },
      { keys: ["L"], desc: "Show / hide scenario list" },
      { keys: ["T"], desc: "Light or dark theme" },
      { keys: ["Ctrl K", "/"], desc: "Search scenarios" },
      { keys: ["N", "P"], desc: "Next / previous scenario" },
    ],
  },
];

export function ShortcutsDialog({ open, onClose }: ShortcutsDialogProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/55 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Keyboard shortcuts"
    >
      <div
        className="w-full max-w-2xl border border-[var(--line)] bg-[var(--panel)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--line-mid)] px-5 py-3.5">
          <h2 className="text-sm font-extrabold tracking-widest text-[var(--ink-strong)] uppercase">
            Keyboard Shortcuts
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="grid h-7 w-7 place-items-center rounded-[2px] border border-[var(--line-mid)] text-xs font-bold hover:border-[var(--active)]"
          >
            ✕
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 p-5 sm:grid-cols-2">
          {GROUPS.map((group) => (
            <div key={group.title}>
              <h3 className="mb-2 text-[11px] font-extrabold tracking-widest text-[var(--ink-muted)]">
                {group.title}
              </h3>
              <dl className="divide-y divide-[var(--line-soft)]">
                {group.items.map((item) => (
                  <div
                    key={item.desc}
                    className="flex items-center justify-between gap-3 py-2 text-xs"
                  >
                    <dt className="flex items-center gap-1">
                      {item.keys.map((k) => (
                        <kbd
                          key={k}
                          className="rounded-[2px] border border-[var(--line-mid)] bg-[var(--panel-alt)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--ink-strong)]"
                        >
                          {k}
                        </kbd>
                      ))}
                    </dt>
                    <dd className="text-right text-[var(--ink-soft)]">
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
