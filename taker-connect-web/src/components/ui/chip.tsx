import * as React from "react";
import { cn } from "@/lib/utils";

type Variant = "tonal" | "outline" | "soft" | "filled";

const variants: Record<Variant, string> = {
  tonal: "bg-brand-orange-light text-brand-orange-dark hover:bg-[#ffdfc7]",
  outline:
    "border border-outline-variant bg-transparent text-foreground hover:bg-surface-100 dark:border-dark-surface-300 dark:hover:bg-dark-surface-100",
  soft: "bg-surface-100 text-surface-500 dark:bg-dark-surface-100 dark:text-dark-surface-600",
  filled: "bg-brand-navy text-white dark:bg-dark-surface-800 dark:text-dark-surface-800",
};

export interface ChipProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  selected?: boolean;
}

export function Chip({ className, variant = "outline", selected = false, children, ...props }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cn(
        "inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-semibold transition-all active:scale-[0.97]",
        variants[selected ? "filled" : variant],
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}
