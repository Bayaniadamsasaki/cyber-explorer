"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { FULL_CATEGORY_LABELS, UI_TEXT } from "@/engine/i18n";
import type { LocaleMode } from "@/engine/storage";
import type { ScenarioDefinition } from "@/types/scenario";

interface SearchPaletteProps {
  open: boolean;
  scenarios: readonly ScenarioDefinition[];
  locale: LocaleMode;
  onSelect: (scenarioId: string) => void;
  onClose: () => void;
}

function SearchPaletteBody({
  scenarios,
  locale,
  onSelect,
  onClose,
}: Omit<SearchPaletteProps, "open">) {
  const t = UI_TEXT[locale];
  const catLabels = FULL_CATEGORY_LABELS[locale];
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
      aria-label={t.searchPaletteLabel}
    >
      <div
        className="surface-3d-floating w-full max-w-xl overflow-hidden rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 border-b border-(--line-mid) px-4 py-3">
          <span className="text-sm text-(--ink-muted)">⌕</span>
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
            placeholder={t.searchPalettePlaceholder}
            className="flex-1 bg-transparent text-sm text-(--ink-strong) outline-none placeholder:text-(--ink-muted)"
          />
          <button
            type="button"
            onClick={onClose}
            className="btn-3d font-mono-tech rounded-full px-2.5 py-0.5 text-[10px] font-semibold text-(--ink-muted)"
          >
            Esc
          </button>
        </div>

        <div className="max-h-72 overflow-y-auto divide-y divide-(--line-soft)">
          {matches.length === 0 ? (
            <div className="p-6 text-center text-xs text-(--ink-muted)">
              {t.searchEmpty}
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
                    ? "border-l-4 border-l-(--active) bg-(--panel-alt)"
                    : "hover:bg-(--panel-alt)"
                }`}
              >
                <span className="font-extrabold text-(--ink-strong)">
                  {item.name}
                </span>
                <span className="truncate text-(--ink-soft)">
                  {item.subtitle}
                </span>
                <span className="font-mono-tech rounded-full border border-(--line-soft) bg-(--panel-alt) px-2 py-0.5 text-[9px] font-semibold tracking-wider text-(--ink-muted)">
                  {catLabels[item.category]}
                </span>
              </button>
            ))
          )}
        </div>

        <div className="font-mono-tech flex items-center gap-4 border-t border-(--line-soft) bg-(--panel-alt) px-4 py-2 text-[10px] text-(--ink-muted)">
          <span>{t.searchNav}</span>
          <span>{t.searchOpen}</span>
          <span>{t.searchClose}</span>
        </div>
      </div>
    </div>
  );
}

export function SearchPalette({
  open,
  scenarios,
  locale,
  onSelect,
  onClose,
}: SearchPaletteProps) {
  if (!open) return null;
  return (
    <SearchPaletteBody
      scenarios={scenarios}
      locale={locale}
      onSelect={onSelect}
      onClose={onClose}
    />
  );
}
