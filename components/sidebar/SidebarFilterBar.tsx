"use client";

import type { SeverityFilter } from "@/components/sidebar/SidebarMeta";
import { UI_TEXT } from "@/engine/i18n";
import type { LocaleMode } from "@/engine/storage";
import type { SecurityCategory } from "@/types/scenario";

export interface CategoryFilterItem {
  key: "all" | SecurityCategory;
  label: string;
  count: number;
}

export interface SeverityFilterItem {
  key: SeverityFilter;
  label: string;
  count: number;
  dotClass: string;
  activeClass: string;
}

interface SidebarFilterBarProps {
  totalCount: number;
  filteredCount: number;
  categoryFilter: "all" | SecurityCategory;
  severityFilter: SeverityFilter;
  filterItems: CategoryFilterItem[];
  severityItems: SeverityFilterItem[];
  hasActiveFilter: boolean;
  locale: LocaleMode;
  onCategoryChange: (cat: "all" | SecurityCategory) => void;
  onSeverityChange: (sev: SeverityFilter) => void;
  onResetFilters: () => void;
  onCloseDrawer?: () => void;
}

export function SidebarFilterBar({
  totalCount,
  filteredCount,
  categoryFilter,
  severityFilter,
  filterItems,
  severityItems,
  hasActiveFilter,
  locale,
  onCategoryChange,
  onSeverityChange,
  onResetFilters,
  onCloseDrawer,
}: SidebarFilterBarProps) {
  const t = UI_TEXT[locale];

  return (
    <div className="space-y-2.5 border-b border-(--line-mid) bg-linear-to-b from-(--panel-hi) to-(--panel-alt) px-3 pb-3 pt-3">
      <div className="flex items-center justify-between gap-2 px-0.5">
        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="btn-3d-accent grid h-6 w-6 shrink-0 place-items-center rounded-lg"
          >
            <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none">
              <path
                d="M10 2.5L16.5 6.2V13.8L10 17.5L3.5 13.8V6.2L10 2.5Z"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              <path
                d="M10 10L16.5 6.2M10 10L3.5 6.2M10 10V17.5"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <h2 className="text-xs font-bold tracking-tight text-(--ink-strong)">
            {t.sidebarTitle}
          </h2>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="well-3d font-mono-tech rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums text-(--ink-strong)">
            {filteredCount}
            <span className="text-(--ink-muted)">/{totalCount}</span>
          </span>

          {onCloseDrawer && (
            <button
              type="button"
              onClick={onCloseDrawer}
              aria-label={t.close}
              className="btn-3d flex h-7 items-center gap-1 rounded-xl px-2.5 text-[11px] font-bold text-(--ink-strong) xl:hidden"
            >
              <span>✕</span>
              <span>{t.close}</span>
            </button>
          )}
        </div>
      </div>

      <div
        className="well-3d grid grid-cols-3 gap-1.5 rounded-xl p-1.5"
        role="tablist"
        aria-label={t.categoryTablistLabel}
      >
        {filterItems.map((tab) => {
          const active = categoryFilter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onCategoryChange(tab.key)}
              className={`flex h-7.5 items-center justify-between gap-1 rounded-lg px-2 text-[10px] font-bold leading-none tracking-wide ${
                active
                  ? "btn-3d-accent text-white"
                  : "btn-3d text-(--ink-soft) hover:text-(--ink-strong)"
              } ${!active && tab.count === 0 ? "opacity-55" : ""}`}
            >
              <span className="truncate">{tab.label}</span>
              <span
                className={`font-mono-tech shrink-0 text-[10px] font-bold leading-none tabular-nums ${
                  active ? "text-white/95" : "text-(--ink-muted)"
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between px-0.5">
          <span className="text-[10px] font-bold tracking-wider text-(--ink-muted) uppercase">
            {t.severityHeading}
          </span>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={onResetFilters}
              className="btn-3d rounded-full px-2 py-0.5 text-[9.5px] font-bold text-(--active)"
            >
              {t.resetFilter}
            </button>
          )}
        </div>

        <div
          className="well-3d grid grid-cols-2 gap-1.5 rounded-xl p-1.5"
          role="group"
          aria-label={t.severityFilterLabel}
        >
          {severityItems.map((item) => {
            const active = severityFilter === item.key;
            return (
              <button
                key={item.key}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  onSeverityChange(
                    severityFilter === item.key && item.key !== "all" ? "all" : item.key
                  )
                }
                className={`flex h-7.5 items-center justify-between gap-1.5 rounded-lg px-2.5 text-[10.5px] font-bold leading-none ${
                  active
                    ? item.activeClass
                    : "btn-3d text-(--ink-soft) hover:text-(--ink-strong)"
                } ${!active && item.count === 0 ? "opacity-55" : ""}`}
              >
                <span className="flex min-w-0 items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className={`orb-3d h-2 w-2 shrink-0 rounded-full ${
                      active ? "bg-white/90" : item.dotClass
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                <span
                  className={`font-mono-tech shrink-0 text-[10px] font-bold leading-none tabular-nums ${
                    active ? "opacity-90" : "text-(--ink-muted)"
                  }`}
                >
                  {item.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
