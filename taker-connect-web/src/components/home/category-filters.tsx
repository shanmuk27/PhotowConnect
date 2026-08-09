"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface Category {
  label: string;
  icon?: string;
}

interface CategoryFiltersContextValue {
  selected: string | null;
  setSelected: (label: string | null) => void;
}

const CategoryFiltersContext = React.createContext<CategoryFiltersContextValue | null>(null);

export function useCategoryFilters() {
  const ctx = React.useContext(CategoryFiltersContext);
  if (!ctx) throw new Error("useCategoryFilters must be used within <CategoryFiltersProvider>");
  return ctx;
}

export function CategoryFiltersProvider({ children }: { children: React.ReactNode }) {
  const [selected, setSelected] = React.useState<string | null>(null);

  const value = React.useMemo(
    () => ({
      selected,
      setSelected: (label: string | null) => setSelected(label),
    }),
    [selected],
  );

  return <CategoryFiltersContext.Provider value={value}>{children}</CategoryFiltersContext.Provider>;
}

export function CategoryChips({ categories }: { categories: Category[] }) {
  const { selected, setSelected } = useCategoryFilters();

  return (
    <div data-tour-id="tour-categories" className="scrollbar-none mt-12 flex gap-2.5 overflow-x-auto pb-1">
      {categories.map((category) => {
        const active = selected === category.label;
        return (
          <button
            key={category.label}
            type="button"
            aria-pressed={active}
            onClick={() => setSelected(active ? null : category.label)}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-5 py-2.5 text-sm font-medium shadow-sm transition-all active:scale-[0.97]",
              active
                ? "border-brand-orange bg-brand-orange text-white"
                : "border-outline-variant bg-surface-0 text-surface-600 hover:border-brand-orange hover:text-brand-orange dark:border-dark-surface-200 dark:bg-dark-surface-0 dark:text-dark-surface-600 dark:hover:border-brand-orange dark:hover:text-brand-orange",
            )}
          >
            {category.icon && <span aria-hidden>{category.icon}</span>}
            {category.label}
          </button>
        );
      })}
    </div>
  );
}
