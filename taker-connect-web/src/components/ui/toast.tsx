"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

type ToastVariant = "default" | "success" | "error" | "info" | "warning";

interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  toast: (toast: Omit<ToastItem, "id">) => void;
  dismiss: (id: string) => void;
}

const ToastContext = React.createContext<ToastContextValue | null>(null);

export function useToast() {
  const ctx = React.useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within <ToastProvider>");
  return ctx;
}

const variantStyles: Record<ToastVariant, string> = {
  default: "border-outline-variant dark:border-dark-surface-200",
  success: "border-available/40",
  error: "border-booked/40",
  info: "border-brand-navy/20 dark:border-dark-surface-300",
  warning: "border-pending/40",
};

const iconStyles: Record<ToastVariant, string> = {
  default: "bg-surface-400",
  success: "bg-available",
  error: "bg-booked",
  info: "bg-brand-orange",
  warning: "bg-pending",
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<ToastItem[]>([]);

  const dismiss = React.useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = React.useCallback<ToastContextValue["toast"]>(
    (toastInput) => {
      const id = crypto.randomUUID();
      setToasts((prev) => [...prev, { id, ...toastInput }]);
      setTimeout(() => dismiss(id), 5000);
    },
    [dismiss],
  );

  return (
    <ToastContext.Provider value={{ toast, dismiss }}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 top-4 z-[100] flex flex-col items-center gap-2 px-4 sm:items-end sm:pr-6"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className={cn(
              "pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl border bg-surface-0 p-4 shadow-card-hover animate-slide-up dark:bg-dark-surface-0",
              variantStyles[t.variant],
            )}
          >
            <span aria-hidden className={cn("mt-1.5 size-2 shrink-0 rounded-full", iconStyles[t.variant])} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-foreground">{t.title}</p>
              {t.description && (
                <p className="mt-0.5 text-sm text-surface-500 dark:text-dark-surface-600">{t.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              className="shrink-0 rounded p-1 text-surface-400 hover:text-foreground hover:bg-surface-100 dark:hover:bg-dark-surface-100"
              aria-label="Dismiss notification"
            >
              <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 6 6 18M6 6l12 12" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
