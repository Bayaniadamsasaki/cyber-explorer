"use client";

interface ShortcutsDialogProps {
  open: boolean;
  onClose: () => void;
}

const GROUPS = [
  {
    title: "PEMUTARAN",
    items: [
      { keys: ["Spasi"], desc: "Mulai atau jeda" },
      { keys: ["→"], desc: "Langkah berikutnya" },
      { keys: ["←"], desc: "Langkah sebelumnya" },
      { keys: ["S"], desc: "Maju satu event" },
      { keys: ["1–9"], desc: "Lompat ke langkah 1..9" },
      { keys: ["[", "]"], desc: "Perlambat / percepat" },
      { keys: ["Esc"], desc: "Tutup inspektor atau reset" },
    ],
  },
  {
    title: "TAMPILAN & MODE",
    items: [
      { keys: ["M"], desc: "Ganti mode Serangan / Pertahanan" },
      { keys: ["V"], desc: "Tampilan Jaringan atau Urutan" },
      { keys: ["D"], desc: "Mode diagram saja" },
      { keys: ["L"], desc: "Tampilkan / sembunyikan sidebar" },
      { keys: ["T"], desc: "Tema terang atau gelap" },
      { keys: ["Ctrl K", "/"], desc: "Cari skenario" },
      { keys: ["N", "P"], desc: "Skenario berikutnya / sebelumnya" },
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
      aria-label="Pintasan keyboard"
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--panel)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--line-mid)] px-5 py-3.5">
          <h2 className="text-sm font-bold tracking-tight text-[var(--ink-strong)]">
            Pintasan Keyboard
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="grid h-7 w-7 place-items-center rounded-lg border border-[var(--line-mid)] text-xs font-bold hover:border-[var(--active)]"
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
                          className="font-mono-tech rounded-md border border-[var(--line-mid)] bg-[var(--panel-alt)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--ink-strong)]"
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
