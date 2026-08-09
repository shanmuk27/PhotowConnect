"use client";

import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-4 text-center">
      <div className="flex size-14 items-center justify-center rounded-full bg-booked/15 text-booked">
        <svg className="size-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
          <path
            d="M12 9v4m0 4h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      <h2 className="text-2xl font-bold text-foreground">Something went wrong</h2>
      <p className="max-w-md text-surface-500 dark:text-dark-surface-600">
        An unexpected error occurred. You can try again, and we&apos;ll keep working behind the scenes.
      </p>
      {process.env.NODE_ENV === "development" && (
        <pre className="max-w-full overflow-auto rounded-xl bg-surface-100 p-4 text-left text-xs text-booked dark:bg-dark-surface-100 dark:text-brand-orange">
          {error.message}
        </pre>
      )}
      <Button onClick={reset}>Try again</Button>
    </div>
  );
}
