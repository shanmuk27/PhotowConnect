import * as React from "react";
import { cn } from "@/lib/utils";

interface EmptyStateProps extends React.HTMLAttributes<HTMLDivElement> {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export function EmptyState({ icon, title, description, action, className, ...props }: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-2 rounded-3xl border border-dashed border-outline-variant p-8 text-center dark:border-dark-surface-300",
        className,
      )}
      {...props}
    >
      {icon && <div className="mb-1 text-surface-300 dark:text-dark-surface-300">{icon}</div>}
      <h3 className="text-base font-bold text-foreground">{title}</h3>
      {description && <p className="max-w-sm text-sm text-surface-500 dark:text-dark-surface-600">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
