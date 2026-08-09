"use client";

import * as React from "react";

interface PasswordFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export function PasswordField({ label, error, hint, id, className, ...props }: PasswordFieldProps) {
  const [show, setShow] = React.useState(false);
  const inputId = id ?? props.name;
  return (
    <div className="flex w-full flex-col gap-1.5">
      {label && (
        <label htmlFor={inputId} className="text-sm font-medium text-foreground">
          {label}
        </label>
      )}
      <div className="relative">
        <input
          {...props}
          id={inputId}
          type={show ? "text" : "password"}
          aria-invalid={error ? true : undefined}
          className={
            "h-10 w-full rounded-xl border border-outline-variant bg-surface-0 pr-11 pl-3 text-sm text-foreground transition-colors placeholder:text-surface-400 focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/25 focus:outline-none dark:border-dark-surface-300 dark:bg-dark-surface-0 " +
            (error ? "border-booked focus:border-booked focus:ring-booked/25 " : "") +
            (className ?? "")
          }
        />
        <button
          type="button"
          onClick={() => setShow((v) => !v)}
          className="absolute top-1/2 right-2 grid size-7 -translate-y-1/2 place-items-center rounded-full text-surface-400 hover:text-foreground"
          aria-label={show ? "Hide password" : "Show password"}
          tabIndex={-1}
        >
          {show ? (
            <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" strokeLinecap="round" strokeLinejoin="round" />
              <path d="m1 1 22 22" strokeLinecap="round" />
            </svg>
          ) : (
            <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8Z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          )}
        </button>
      </div>
      {error ? (
        <p role="alert" className="text-xs text-booked">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-surface-500 dark:text-dark-surface-600">{hint}</p>
      ) : null}
    </div>
  );
}
