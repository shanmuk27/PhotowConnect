"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import * as C from "@/lib/booking/copy";

interface BookingConfirmationScreenProps {
  bookingRef: string;
  creatorName: string;
  eventDate: string;
  service: string;
}

/** ISO "yyyy-MM-dd" -> "dd MMM yyyy" (mirrors Extensions.kt toDisplayDate). */
function formatEventDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export function BookingConfirmationScreen({
  bookingRef,
  creatorName,
  eventDate,
  service,
}: BookingConfirmationScreenProps) {
  const router = useRouter();

  const rows: Array<[string, string]> = [
    [C.BOOKING_ID_LABEL, bookingRef],
    [C.BOOKING_CREATOR_LABEL, creatorName],
    [C.BOOKING_EVENT_DATE_LABEL, formatEventDate(eventDate)],
    [C.BOOKING_SERVICE_LABEL, service],
  ];

  return (
    <div className="animate-fade-in mx-auto w-full max-w-xl px-4 pt-14 pb-16 sm:px-0 sm:pt-20">
      <div className="flex flex-col items-center text-center">
        <span className="flex size-28 items-center justify-center rounded-full bg-available/15 text-available">
          <svg className="size-14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <path d="M20 6 9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <h1 className="mt-6 text-3xl font-bold tracking-tight text-foreground">{C.BOOKING_CONFIRMED_TITLE}</h1>
        <p className="mt-2 text-base text-surface-500 dark:text-dark-surface-600">{C.BOOKING_CONFIRMED_SUBTITLE}</p>
      </div>

      <div className="mt-10 overflow-hidden rounded-3xl border border-outline-variant bg-surface-0 shadow-card dark:border-dark-surface-200 dark:bg-dark-surface-0">
        <p className="px-6 pt-5 text-xs font-bold tracking-[0.1em] text-brand-orange">{C.BOOKING_SUMMARY_LABEL}</p>
        <dl className="mt-2 divide-y divide-outline-variant/60 dark:divide-dark-surface-200">
          {rows.map(([label, value]) => (
            <div key={label} className="flex items-center justify-between gap-4 px-6 py-3.5">
              <dt className="text-sm text-surface-500 dark:text-dark-surface-600">{label}</dt>
              <dd className="text-sm font-semibold text-foreground">{value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="mt-10 flex flex-col gap-2">
        <Button size="lg" onClick={() => router.push("/events")}>
          {C.GO_TO_MY_BOOKINGS}
        </Button>
        <Button size="lg" variant="ghost" onClick={() => router.push("/")}>
          {C.BROWSE_MORE_PHOTOGRAPHERS}
        </Button>
      </div>
    </div>
  );
}
