import * as React from "react";
import { cn } from "@/lib/utils";

type Tone = "neutral" | "orange" | "navy" | "success" | "warning" | "danger" | "info";

const tones: Record<Tone, string> = {
  neutral: "bg-surface-100 text-surface-500 dark:bg-dark-surface-100 dark:text-dark-surface-600",
  orange: "bg-brand-orange-light text-brand-orange-dark dark:bg-brand-orange-dark/20 dark:text-brand-orange",
  navy: "bg-brand-navy text-white dark:bg-dark-surface-800 dark:text-dark-surface-800",
  success: "bg-available/15 text-available dark:text-available",
  warning: "bg-pending/15 text-pending",
  danger: "bg-booked/15 text-booked",
  info: "bg-soft-blue text-brand-navy dark:bg-dark-surface-100 dark:text-dark-surface-800",
};

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: Tone;
  dot?: boolean;
}

export function Badge({ className, tone = "neutral", dot = false, children, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold",
        tones[tone],
        className,
      )}
      {...props}
    >
      {dot && <span aria-hidden className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}
