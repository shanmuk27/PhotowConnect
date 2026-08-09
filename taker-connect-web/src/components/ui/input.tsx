import * as React from "react";
import { cn } from "@/lib/utils";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, hint, id, ...props }, ref) => {
    const inputId = id ?? props.name;
    return (
      <div className="flex w-full flex-col gap-1.5">
        {label && (
          <label htmlFor={inputId} className="text-sm font-medium text-foreground">
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={inputId}
          aria-invalid={error ? true : undefined}
          className={cn(
            "h-10 w-full rounded-xl border border-outline-variant bg-surface-0 px-3 text-sm text-foreground transition-colors placeholder:text-surface-400",
            "focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/25 focus:outline-none",
            "dark:border-dark-surface-300 dark:bg-dark-surface-0",
            error && "border-booked focus:border-booked focus:ring-booked/25",
            className,
          )}
          {...props}
        />
        {error ? (
          <p role="alert" className="text-xs text-booked">
            {error}
          </p>
        ) : hint ? (
          <p className="text-xs text-surface-500 dark:text-dark-surface-600">{hint}</p>
        ) : null}
      </div>
    );
  },
);
Input.displayName = "Input";
