"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import { formatDate } from "@/components/taker/booking-dialog";
import * as C from "@/lib/dashboard/copy";
import {
  availabilityForDate,
  dayPartShort,
  dayPartLabel,
  isoOf,
  loadAvailabilityOverrides,
  saveAvailabilityOverrides,
  todayIso,
  type AvailabilityEntry,
  type DashboardBooking,
  type DayPart,
} from "@/lib/dashboard/demo-dashboard";

const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];

const DAY_PART_OPTIONS: DayPart[] = ["Full Day", "First Half", "Second Half"];

type BulkAction = "available" | "busy";

interface AvailabilityCalendarProps {
  userId: number;
  bookings: DashboardBooking[];
}

interface CalendarCell {
  iso: string;
  day: number;
  entry: AvailabilityEntry | null;
  isPast: boolean;
}

function bookedOnDate(bookings: DashboardBooking[], iso: string): DashboardBooking[] {
  return bookings.filter(
    (b) => b.eventDate === iso && (b.status === "Confirmed" || b.status === "Completed"),
  );
}

export function AvailabilityCalendar({ userId, bookings }: AvailabilityCalendarProps) {
  const { toast } = useToast();
  const [overrides, setOverrides] = React.useState<Record<string, AvailabilityEntry>>(() =>
    loadAvailabilityOverrides(userId),
  );
  const [month, setMonth] = React.useState(() => {
    const now = new Date();
    return { y: now.getFullYear(), m: now.getMonth() };
  });
  const [selected, setSelected] = React.useState<Set<string>>(new Set());
  const [bookedDate, setBookedDate] = React.useState<string | null>(null);
  const [dayPartOpen, setDayPartOpen] = React.useState(false);
  const [pending, setPending] = React.useState<{ dates: string[]; action: BulkAction } | null>(null);
  const [monthAction, setMonthAction] = React.useState<BulkAction | null>(null);

  const today = todayIso();

  const persist = (next: Record<string, AvailabilityEntry>) => {
    setOverrides(next);
    saveAvailabilityOverrides(userId, next);
  };

  const cellStatus = (iso: string): AvailabilityEntry | null => {
    if (iso < today) return null;
    const booked = bookedOnDate(bookings, iso);
    if (booked.length > 0) {
      const dayPart = booked[0].dayPart;
      return { status: "Booked", dayPart };
    }
    return overrides[iso] ?? availabilityForDate(userId, iso);
  };

  const monthTitle = new Date(month.y, month.m).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });
  const firstWeekday = new Date(month.y, month.m, 1).getDay();
  const daysInMonth = new Date(month.y, month.m + 1, 0).getDate();
  const cells: (CalendarCell | null)[] = [];
  for (let i = 0; i < firstWeekday; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    const iso = isoOf(month.y, month.m, d);
    cells.push({ iso, day: d, entry: cellStatus(iso), isPast: iso < today });
  }
  while (cells.length % 7 !== 0) cells.push(null);

  const canPrevMonth =
    month.y > new Date().getFullYear() ||
    (month.y === new Date().getFullYear() && month.m > new Date().getMonth());

  const shiftMonth = (delta: number) => {
    setMonth(({ y, m }) => {
      const date = new Date(y, m + delta, 1);
      return { y: date.getFullYear(), m: date.getMonth() };
    });
    setBookedDate(null);
    setSelected(new Set());
  };

  const editableDatesInMonth = () =>
    cells
      .filter((c): c is CalendarCell => !!c && !c.isPast && c.entry?.status !== "Booked")
      .map((c) => c.iso);

  const openDayPartPicker = (dates: string[], action: BulkAction) => {
    if (dates.length === 0) {
      toast({ title: C.TAP_DATES_FIRST, variant: "default" });
      return;
    }
    setPending({ dates, action });
    setDayPartOpen(true);
  };

  const openMonthPicker = (action: BulkAction) => {
    const dates = editableDatesInMonth();
    if (dates.length === 0) {
      toast({ title: C.NO_EDITABLE_MONTH_DATES, variant: "default" });
      return;
    }
    setMonthAction(action);
    setDayPartOpen(true);
  };

  const commitAvailability = (dayPart: DayPart) => {
    setDayPartOpen(false);
    const pendingDates = pending?.dates ?? [];
    const target: Record<string, AvailabilityEntry> = {};
    let skipped = 0;
    for (const iso of pendingDates) {
      const hasBooking = bookedOnDate(bookings, iso).length > 0;
      if (hasBooking) {
        skipped += 1;
        continue;
      }
      target[iso] = {
        status: pending?.action === "available" ? "Available" : "Not Available",
        dayPart,
      };
    }
    if (Object.keys(target).length === 0) {
      toast({ title: C.AVAILABILITY_UPDATED_BOOKED_KEPT, variant: "success" });
    } else {
      persist({ ...overrides, ...target });
      toast({
        title: skipped > 0 ? C.AVAILABILITY_UPDATED_BOOKED_KEPT : C.AVAILABILITY_UPDATED,
        variant: "success",
      });
    }
    setPending(null);
    setSelected(new Set());
  };

  const commitMonth = (dayPart: DayPart) => {
    setDayPartOpen(false);
    const target: Record<string, AvailabilityEntry> = {};
    let skipped = 0;
    for (const iso of editableDatesInMonth()) {
      if (bookedOnDate(bookings, iso).length > 0) {
        skipped += 1;
        continue;
      }
      target[iso] = {
        status: monthAction === "available" ? "Available" : "Not Available",
        dayPart,
      };
    }
    if (Object.keys(target).length === 0) {
      toast({ title: C.AVAILABILITY_UPDATED_BOOKED_KEPT, variant: "success" });
    } else {
      persist({ ...overrides, ...target });
      toast({
        title: skipped > 0 ? C.AVAILABILITY_UPDATED_BOOKED_KEPT : C.AVAILABILITY_UPDATED,
        variant: "success",
      });
    }
    setMonthAction(null);
    setSelected(new Set());
  };

  const onDayClick = (cell: CalendarCell) => {
    if (cell.isPast || !cell.entry) return;
    if (cell.entry.status === "Booked") {
      setBookedDate(cell.iso === bookedDate ? null : cell.iso);
      return;
    }
    setBookedDate(null);
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(cell.iso)) next.delete(cell.iso);
      else next.add(cell.iso);
      return next;
    });
  };

  const bookedDetails = bookedDate ? bookedOnDate(bookings, bookedDate) : [];

  return (
    <Card data-tour-id="tour-availability" className="p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-foreground">Availability calendar</h2>
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Previous month"
            disabled={!canPrevMonth}
            onClick={() => shiftMonth(-1)}
            className="flex size-9 items-center justify-center rounded-full bg-brand-orange-light text-brand-orange-dark transition-colors hover:bg-[#ffdfc7] disabled:pointer-events-none disabled:opacity-40"
          >
            <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <path d="M15 19l-7-7 7-7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <p className="w-36 text-center text-sm font-bold text-foreground">{monthTitle}</p>
          <button
            type="button"
            aria-label="Next month"
            onClick={() => shiftMonth(1)}
            className="flex size-9 items-center justify-center rounded-full bg-brand-orange-light text-brand-orange-dark transition-colors hover:bg-[#ffdfc7]"
          >
            <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <path d="M9 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
      </div>

      <div className="mt-3 rounded-2xl border border-outline-variant p-3 dark:border-dark-surface-300">
        <div className="grid grid-cols-7 text-center">
          {WEEKDAYS.map((w, i) => (
            <span key={i} className="py-1 text-xs font-bold text-surface-400">
              {w}
            </span>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {cells.map((cell, i) => {
            if (!cell) return <div key={i} />;
            const isSelected = selected.has(cell.iso);
            return (
              <button
                key={cell.iso}
                type="button"
                onClick={() => onDayClick(cell)}
                disabled={cell.isPast}
                className={cn(
                  "relative flex aspect-square flex-col items-center justify-center rounded-lg text-sm font-semibold transition-all",
                  cell.entry?.status === "Available" && "bg-available text-white hover:brightness-105",
                  cell.entry?.status === "Booked" && "bg-booked text-white hover:brightness-105",
                  cell.entry?.status === "Not Available" &&
                    "bg-surface-100 text-surface-400 dark:bg-dark-surface-100 dark:text-dark-surface-600",
                  !cell.entry && !cell.isPast &&
                    "bg-surface-100 text-surface-400 dark:bg-dark-surface-100 dark:text-dark-surface-600",
                  cell.isPast && "text-surface-300 dark:text-dark-surface-600",
                  isSelected && "ring-2 ring-brand-orange ring-offset-1",
                  bookedDate === cell.iso && "ring-2 ring-brand-navy ring-offset-1",
                )}
              >
                {cell.day}
                {cell.entry?.status === "Available" && cell.entry.dayPart !== "Full Day" && (
                  <span className="absolute right-0.5 top-0.5 rounded bg-white/25 px-1 text-[9px] font-bold leading-tight">
                    {dayPartShort(cell.entry.dayPart).slice(0, 1)}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-surface-500 dark:text-dark-surface-600">
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-available" /> Available
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-booked" /> Booked
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-surface-300 dark:bg-dark-surface-500" /> Not available
          </span>
        </div>
      </div>

      {/* Bulk selection actions */}
      {selected.size > 0 ? (
        <div className="mt-3 rounded-xl bg-brand-orange-light/70 p-3 dark:bg-brand-orange-dark/10">
          <p className="text-xs font-bold text-brand-orange-dark dark:text-brand-orange">
            Bulk Selection Actions · {selected.size} selected
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Button type="button" size="sm" onClick={() => openDayPartPicker([...selected], "available")}>
              {C.MARK_AVAILABLE}
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => openDayPartPicker([...selected], "busy")}>
              {C.MARK_BUSY}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => {
                setSelected(new Set());
              }}
            >
              Clear
            </Button>
          </div>
        </div>
      ) : (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button type="button" size="sm" variant="tonal" onClick={() => openMonthPicker("available")}>
            {C.MAKE_MONTH_AVAILABLE}
          </Button>
          <Button type="button" size="sm" variant="outline" onClick={() => openMonthPicker("busy")}>
            {C.MAKE_MONTH_BUSY}
          </Button>
        </div>
      )}

      {/* Booked date details */}
      {bookedDate && (
        <div className="mt-4 rounded-xl border border-outline-variant p-4 dark:border-dark-surface-300">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-bold text-foreground">
              {C.BOOKED_DATE_DETAILS_TITLE} · {formatDate(bookedDate)}
            </p>
            <button
              type="button"
              onClick={() => setBookedDate(null)}
              className="text-sm font-semibold text-foreground hover:text-booked"
            >
              Close
            </button>
          </div>
          {bookedDetails.length === 0 ? (
            <p className="mt-2 text-sm text-surface-500 dark:text-dark-surface-600">{C.BOOKED_DATE_DETAILS_EMPTY}</p>
          ) : (
            <ul className="mt-2 flex flex-col gap-3">
              {bookedDetails.map((b) => (
                <li key={b.id} className="rounded-xl bg-surface-100/70 p-3 text-sm dark:bg-dark-surface-100/70">
                  <p className="font-bold text-foreground">
                    {b.title} · {b.serviceType}
                  </p>
                  <p className="mt-0.5 text-xs text-surface-500 dark:text-dark-surface-600">
                    {dayPartLabel(b.dayPart)} · {b.clientName} · {b.status}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Day-part chooser */}
      <Dialog
        open={dayPartOpen}
        onOpenChange={(next) => {
          setDayPartOpen(next);
          if (!next) {
            setPending(null);
            setMonthAction(null);
          }
        }}
        title={C.AVAILABILITY_DAY_PART_TITLE}
        description={C.AVAILABILITY_DAY_PART_MESSAGE}
        className="max-w-sm"
      >
        <div className="flex flex-col gap-2">
          {DAY_PART_OPTIONS.map((part) => (
            <button
              key={part}
              type="button"
              onClick={() => (pending ? commitAvailability(part) : commitMonth(part))}
              className="flex h-11 items-center justify-between rounded-xl border border-outline-variant bg-surface-0 px-4 text-sm font-semibold text-foreground transition-colors hover:border-brand-orange hover:text-brand-orange dark:border-dark-surface-300 dark:bg-dark-surface-0"
            >
              {dayPartLabel(part)}
              <span className="text-xs font-medium text-surface-400">{dayPartShort(part)}</span>
            </button>
          ))}
        </div>
      </Dialog>
    </Card>
  );
}
