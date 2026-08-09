import * as React from "react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "tonal" | "outline" | "ghost" | "danger" | "link" | "gradient";
type Size = "sm" | "md" | "lg" | "icon";

const base =
  "inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-all duration-150 ease-out select-none whitespace-nowrap disabled:opacity-50 disabled:pointer-events-none active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-brand-orange focus-visible:outline-offset-2";

const variants: Record<Variant, string> = {
  primary: "bg-brand-navy text-white shadow-sm hover:bg-brand-navy-light hover:shadow-md",
  tonal: "bg-brand-orange-light text-brand-orange-dark hover:bg-[#ffdfc7]",
  outline: "border border-outline-variant bg-transparent text-foreground hover:bg-surface-100 dark:border-dark-surface-300 dark:hover:bg-dark-surface-100",
  ghost: "bg-transparent text-foreground hover:bg-surface-100 dark:hover:bg-dark-surface-100",
  danger: "bg-booked text-white hover:bg-red-600",
  link: "bg-transparent text-brand-orange hover:underline underline-offset-4 p-0 h-auto",
  gradient: "gradient-hero text-white shadow-md hover:brightness-110 hover:shadow-lg",
};

const sizes: Record<Size, string> = {
  sm: "h-8 px-3 text-sm",
  md: "h-10 px-4 text-sm",
  lg: "h-12 px-6 text-base",
  icon: "h-10 w-10",
};

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  /** Render as the child element (e.g. next/link) merging classes and props. */
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", loading = false, disabled, asChild = false, children, ...props }, ref) => {
    const classes = cn(
      base,
      variants[variant],
      variant !== "link" && sizes[size],
      loading && "cursor-wait opacity-70",
      className,
    );

    if (asChild && React.isValidElement(children)) {
      const child = children as React.ReactElement<Record<string, unknown>>;
      return React.cloneElement(child, {
        className: cn(classes, child.props.className as string | undefined),
        ...(loading ? { "aria-busy": true } : {}),
        ...props,
      });
    }

    return (
      <button
        ref={ref}
        className={classes}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        {...props}
      >
        {loading && (
          <span
            aria-hidden
            className="size-4 shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent"
          />
        )}
        {children}
      </button>
    );
  },
);
Button.displayName = "Button";
