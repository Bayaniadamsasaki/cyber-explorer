"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CATEGORY_LABELS } from "@/data/topology/nodes";
import type { ScenarioDefinition } from "@/types/scenario";

interface SearchPaletteProps {
  open: boolean;
  scenarios: readonly ScenarioDefinition[];
  onSelect: (scenarioId: string) => void;
  onClose: () => void;
}

function SearchPaletteBody({
  scenarios,
  onSelect,
  onClose,
}: Omit<SearchPaletteProps, "open">) {
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const id = window.setTimeout(() => inputRef.current?.focus(), 20);
    return () => window.clearTimeout(id);
  }, []);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return scenarios;
    return scenarios.filter((s) =>
      [s.name, s.subtitle, s.category, ...s.tags]
        .join(" ")
        .toLowerCase()
        .includes(q)
    );
  }, [query, scenarios]);

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/55 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Cari skenario"
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--panel)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 border-b border-[var(--line-mid)] px-4 py-3">
          <span className="text-sm text-[var(--ink-muted)]">⌕</span>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setCursor(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                onClose();
              } else if (e.key === "ArrowDown") {
                e.preventDefault();
                setCursor((c) => Math.min(matches.length - 1, c + 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setCursor((c) => Math.max(0, c - 1));
              } else if (e.key === "Enter" && matches[cursor]) {
                onSelect(matches[cursor].id);
                onClose();
              }
            }}
            placeholder="Cari serangan, CWE, OWASP, atau MITRE ATT&CK..."
            className="flex-1 bg-transparent text-sm text-[var(--ink-strong)] outline-none placeholder:text-[var(--ink-muted)]"
          />
          <button
            type="button"
            onClick={onClose}
            className="font-mono-tech rounded-full border border-[var(--line-mid)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--ink-muted)] hover:border-[var(--active)]"
          >
            Esc
          </button>
        </div>

        <div className="max-h-72 overflow-y-auto divide-y divide-[var(--line-soft)]">
          {matches.length === 0 ? (
            <div className="p-6 text-center text-xs text-[var(--ink-muted)]">
              Tidak ada skenario yang cocok.
            </div>
          ) : (
            matches.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelect(item.id);
                  onClose();
                }}
                className={`grid w-full grid-cols-[150px_1fr_auto] items-center gap-3 px-4 py-2.5 text-left text-xs transition-colors ${
                  idx === cursor
                    ? "border-l-4 border-l-[var(--active)] bg-[var(--panel-alt)]"
                    : "hover:bg-[var(--panel-alt)]"
                }`}
              >
                <span className="font-extrabold text-[var(--ink-strong)]">
                  {item.name}
                </span>
                <span className="truncate text-[var(--ink-soft)]">
                  {item.subtitle}
                </span>
                <span className="font-mono-tech rounded-full border border-[var(--line-soft)] bg-[var(--panel-alt)] px-2 py-0.5 text-[9px] font-semibold tracking-wider text-[var(--ink-muted)]">
                  {CATEGORY_LABELS[item.category]}
                </span>
              </button>
            ))
          )}
        </div>

        <div className="font-mono-tech flex items-center gap-4 border-t border-[var(--line-soft)] bg-[var(--panel-alt)] px-4 py-2 text-[10px] text-[var(--ink-muted)]">
          <span>↑ ↓ navigasi</span>
          <span>Enter buka</span>
          <span>Esc tutup</span>
        </div>
      </div>
    </div>
  );
}

export function SearchPalette({
  open,
  scenarios,
  onSelect,
  onClose,
}: SearchPaletteProps) {
  if (!open) return null;
  return (
    <SearchPaletteBody
      scenarios={scenarios}
      onSelect={onSelect}
      onClose={onClose}
    />
  );
}
