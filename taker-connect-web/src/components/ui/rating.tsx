"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface RatingProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "onChange"> {
  value: number;
  onChange?: (value: number) => void;
  readOnly?: boolean;
  size?: "sm" | "md" | "lg";
  showValue?: boolean;
  max?: number;
}

const sizes = { sm: "size-4", md: "size-5", lg: "size-7" };

export function Rating({
  value,
  onChange,
  readOnly = false,
  size = "md",
  showValue = false,
  max = 5,
  className,
  ...props
}: RatingProps) {
  const [hovered, setHovered] = React.useState<number | null>(null);
  const active = hovered ?? value;

  return (
    <div
      className={cn("inline-flex items-center gap-1", className)}
      role={readOnly ? "img" : "radiogroup"}
      aria-label={`Rated ${value} out of ${max}`}
      {...props}
    >
      {Array.from({ length: max }, (_, i) => {
        const star = i + 1;
        const filled = star <= Math.round(active);
        return (
          <button
            key={star}
            type="button"
            disabled={readOnly}
            aria-label={`${star} star${star > 1 ? "s" : ""}`}
            aria-checked={readOnly ? undefined : value === star}
            role={readOnly ? undefined : "radio"}
            onMouseEnter={() => !readOnly && setHovered(star)}
            onMouseLeave={() => !readOnly && setHovered(null)}
            onClick={() => onChange?.(star)}
            className={cn(
              "shrink-0 transition-transform",
              !readOnly && "cursor-pointer hover:scale-110 active:scale-95",
            )}
          >
            <svg
              className={cn(sizes[size], filled ? "text-brand-orange" : "text-star-empty dark:text-dark-surface-300")}
              viewBox="0 0 24 24"
              fill={filled ? "currentColor" : "none"}
              stroke="currentColor"
              strokeWidth="1.5"
              aria-hidden
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M11.48 3.5a.56.56 0 0 1 1.04 0l2.1 4.6a.6.6 0 0 0 .45.35l5.05.5c.5.05.7.68.33 1.03l-3.8 3.6a.6.6 0 0 0-.17.53l.9 5.1a.56.56 0 0 1-.82.6l-4.4-2.5a.6.6 0 0 0-.58 0l-4.4 2.5a.56.56 0 0 1-.82-.6l.9-5.1a.6.6 0 0 0-.17-.53l-3.8-3.6a.56.56 0 0 1 .33-1.03l5.05-.5a.6.6 0 0 0 .45-.35l2.1-4.6Z"
              />
            </svg>
          </button>
        );
      })}
      {showValue && (
        <span className="ml-1 text-sm font-medium tabular-nums text-foreground">{value.toFixed(1)}</span>
      )}
    </div>
  );
}
