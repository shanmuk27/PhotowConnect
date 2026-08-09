"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { formatDate } from "@/components/taker/booking-dialog";
import * as C from "@/lib/dashboard/copy";
import {
  dayPartLabel,
  formatMoney,
  formatMoneyCompact,
  monthKeyOf,
  monthTitle,
  todayIso,
  type BookingStatus,
  type DashboardBooking,
} from "@/lib/dashboard/demo-dashboard";

type Scope = "received" | "placed";
type Filter = "all" | "upcoming" | "pending" | "completed" | "cancelled";

const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: C.EVENTS_ALL },
  { key: "upcoming", label: C.EVENTS_UPCOMING },
  { key: "pending", label: C.EVENTS_PENDING },
  { key: "completed", label: C.EVENTS_COMPLETED },
  { key: "cancelled", label: C.EVENTS_CANCELLED },
];

const statusTone = (status: BookingStatus): "warning" | "info" | "success" | "navy" | "danger" => {
  switch (status) {
    case "Pending":
      return "warning";
    case "Upcoming":
      return "info";
    case "Confirmed":
      return "success";
    case "Completed":
      return "navy";
    case "Cancelled":
      return "danger";
  }
};

function simulate(delayMs: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, delayMs));
}

/** Mirrors the mobile auto-complete rule for past events. */
function effectiveStatus(b: DashboardBooking, today: string): BookingStatus {
  if (b.eventDate < today && (b.status === "Pending" || b.status === "Upcoming" || b.status === "Confirmed")) {
    return "Completed";
  }
  return b.status;
}

interface BookingsSectionProps {
  bookings: DashboardBooking[];
  onStatusChange: (id: number, status: BookingStatus) => void;
}

export function BookingsSection({ bookings, onStatusChange }: BookingsSectionProps) {
  const { toast } = useToast();
  const [scope, setScope] = React.useState<Scope>("received");
  const [filter, setFilter] = React.useState<Filter>("all");
  const [selectedMonth, setSelectedMonth] = React.useState<string | null>(null);
  const [search, setSearch] = React.useState("");
  const [monthFilterOpen, setMonthFilterOpen] = React.useState(false);
  const [confirmAction, setConfirmAction] = React.useState<{ target: DashboardBooking; status: BookingStatus } | null>(null);
  const [processingId, setProcessingId] = React.useState<number | null>(null);

  const today = todayIso();

  const scopeList = React.useMemo(() => {
    if (scope === "placed") return [];
    return bookings.map((b) => ({ ...b, status: effectiveStatus(b, today) }));
  }, [bookings, scope, today]);

  const months = React.useMemo(() => {
    const keys = scopeList
      .map((b) => monthKeyOf(b.eventDate))
      .filter((k) => k.length === 7)
      .filter((k, i, arr) => arr.indexOf(k) === i);
    return keys.sort().reverse();
  }, [scopeList]);

  const scoped = React.useMemo(() => {
    let list = scopeList;
    if (selectedMonth) list = list.filter((b) => monthKeyOf(b.eventDate) === selectedMonth);
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter((b) =>
        [
          b.title,
          b.clientName,
          b.clientPhone,
          b.serviceType,
          b.status,
          b.eventDate,
          b.location,
          b.notes,
          String(b.totalAmount),
        ]
          .join(" ")
          .toLowerCase()
          .includes(q),
      );
    }
    return list;
  }, [scopeList, selectedMonth, search]);

  const visible = React.useMemo(() => {
    return scoped.filter((b) => {
      switch (filter) {
        case "upcoming":
          return b.status === "Upcoming" || b.status === "Confirmed";
        case "pending":
          return b.status === "Pending";
        case "completed":
          return b.status === "Completed";
        case "cancelled":
          return b.status === "Cancelled";
        default:
          return true;
      }
    });
  }, [scoped, filter]);

  const total = scoped.reduce((sum, b) => sum + b.totalAmount, 0);
  const paid = scoped.reduce((sum, b) => sum + b.paidAmount, 0);
  const balance = scoped.reduce((sum, b) => sum + Math.max(0, b.totalAmount - b.paidAmount), 0);
  const avg = scoped.length > 0 ? total / scoped.length : 0;
  const paidPercentage = total > 0 ? Math.round((paid / total) * 100) : 0;

  const runAction = async (target: DashboardBooking, status: BookingStatus, conflicts: DashboardBooking[]) => {
    setConfirmAction(null);
    setProcessingId(target.id);
    await simulate(650);
    setProcessingId(null);
    for (const conflict of conflicts) onStatusChange(conflict.id, "Cancelled");
    onStatusChange(target.id, status);
    toast({ title: C.BOOKING_UPDATED_TO.replace("{status}", status), variant: "success" });
  };

  const openConfirm = (target: DashboardBooking, status: BookingStatus) => {
    if (processingId !== null) return;
    setConfirmAction({ target, status });
  };

  const conflictsFor = (target: DashboardBooking): DashboardBooking[] =>
    bookings.filter(
      (b) =>
        b.id !== target.id &&
        b.eventDate === target.eventDate &&
        (b.status === "Pending" || b.status === "Upcoming"),
    );

  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-foreground">{C.BOOKINGS_HEADING_TAKER}</h2>
          <p className="mt-0.5 text-sm text-surface-500 dark:text-dark-surface-600">{C.BOOKINGS_SUBHEADING_TAKER}</p>
        </div>
        <a href="#analytics" className="text-sm font-bold text-brand-orange hover:underline">
          {C.EVENTS_VIEW_ADVANCED_ANALYTICS}
        </a>
      </div>

      {/* Scope toggle */}
      <div className="mt-4 grid grid-cols-2 gap-1 rounded-full border border-outline-variant bg-surface-100 p-1 dark:border-dark-surface-300 dark:bg-dark-surface-100">
        {(
          [
            { key: "received", label: C.BOOKINGS_SCOPE_RECEIVED },
            { key: "placed", label: C.BOOKINGS_SCOPE_PLACED },
          ] as { key: Scope; label: string }[]
        ).map((opt) => (
          <button
            key={opt.key}
            type="button"
            onClick={() => setScope(opt.key)}
            className={cn(
              "h-9 rounded-full text-sm font-bold transition-colors",
              scope === opt.key
                ? "bg-brand-navy text-white shadow-sm dark:bg-dark-surface-800 dark:text-dark-surface-800"
                : "text-surface-500 hover:text-foreground dark:text-dark-surface-600",
            )}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Search + month filter */}
      <div className="mt-4 flex items-center gap-2">
        <div className="flex-1">
          <Input
            name="event-search"
            placeholder={C.EVENTS_SEARCH_HINT}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={() => setMonthFilterOpen(true)}
          className="shrink-0"
          aria-label="Filter by month"
        >
          <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <rect x="3" y="5" width="18" height="16" rx="2" />
            <path d="M16 3v4M8 3v4M3 10h18" strokeLinecap="round" />
          </svg>
          {selectedMonth ? monthTitle(selectedMonth) : C.EVENTS_ALL_TIME}
        </Button>
      </div>

      {/* Filter chips */}
      <div className="mt-3 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setFilter(f.key)}
            className={cn(
              "rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors",
              filter === f.key
                ? "bg-brand-navy text-white dark:bg-dark-surface-800 dark:text-dark-surface-800"
                : "border border-outline-variant text-surface-500 hover:text-foreground dark:border-dark-surface-300 dark:text-dark-surface-600",
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Budget summary */}
      <div className="mt-4 grid grid-cols-3 gap-2">
        <div className="rounded-xl bg-surface-100/80 p-3 dark:bg-dark-surface-100/80">
          <p className="text-xs font-semibold text-surface-500 dark:text-dark-surface-600">{C.EVENTS_TOTAL_BUDGET}</p>
          <p className="mt-1 text-base font-bold text-foreground">{formatMoneyCompact(total)}</p>
        </div>
        <div className="rounded-xl bg-available/10 p-3">
          <p className="text-xs font-semibold text-available">{C.EVENTS_PAID_BUDGET}</p>
          <p className="mt-1 text-base font-bold text-available">{formatMoneyCompact(paid)}</p>
        </div>
        <div className="rounded-xl bg-booked/10 p-3">
          <p className="text-xs font-semibold text-booked">{C.EVENTS_BALANCE_BUDGET}</p>
          <p className="mt-1 text-base font-bold text-booked">{formatMoneyCompact(balance)}</p>
        </div>
      </div>
      <div className="mt-3">
        <div className="flex items-center justify-between text-xs text-surface-500 dark:text-dark-surface-600">
          <span>{C.EVENTS_AVG_INCOME_PER_EVENT.replace("{amount}", formatMoneyCompact(avg))}</span>
          <span>
            {paidPercentage}% paid · {scoped.length} {C.BOOKINGS_COUNT_LABEL.toLowerCase()}
          </span>
        </div>
        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-surface-100 dark:bg-dark-surface-100">
          <div className="h-full rounded-full bg-available transition-all duration-300" style={{ width: `${paidPercentage}%` }} />
        </div>
      </div>

      {/* Booking list */}
      {visible.length === 0 ? (
        <div className="mt-5 flex flex-col items-center gap-1 rounded-xl border border-dashed border-outline-variant py-10 text-center dark:border-dark-surface-300">
          <svg className="size-8 text-surface-300 dark:text-dark-surface-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <rect x="3" y="5" width="18" height="16" rx="2" />
            <path d="M16 3v4M8 3v4M3 10h18" strokeLinecap="round" />
          </svg>
          <p className="mt-2 text-sm font-semibold text-foreground">{C.BOOKINGS_EMPTY}</p>
        </div>
      ) : (
        <ul className="mt-4 flex flex-col divide-y divide-outline-variant dark:divide-dark-surface-200">
          {visible.map((b) => {
            const busy = processingId === b.id;
            const canConfirm = b.status === "Pending" || b.status === "Upcoming";
            const canComplete = b.status === "Confirmed";
            const canCancel = b.status === "Pending" || b.status === "Upcoming" || b.status === "Confirmed";
            return (
              <li key={b.id} className="py-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-bold text-foreground">{b.title}</p>
                      <Badge tone={statusTone(b.status)}>{b.status}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-surface-500 dark:text-dark-surface-600">
                      {b.clientName} · {formatDate(b.eventDate)} · {dayPartLabel(b.dayPart)}
                    </p>
                    <p className="mt-0.5 text-xs text-surface-400">{b.serviceType}{b.location ? ` · ${b.location}` : ""}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-sm font-bold text-foreground">{formatMoney(b.totalAmount)}</p>
                    <p className="text-xs text-available">{formatMoney(b.paidAmount)} paid</p>
                    {b.totalAmount > b.paidAmount && (
                      <p className="text-xs text-booked">{formatMoney(b.totalAmount - b.paidAmount)} due</p>
                    )}
                  </div>
                </div>
                {b.notes && <p className="mt-1.5 text-xs text-surface-500 dark:text-dark-surface-600">Note: {b.notes}</p>}
                {(canConfirm || canComplete || canCancel) && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {canConfirm && (
                      <Button type="button" size="sm" loading={busy} onClick={() => openConfirm(b, "Confirmed")}>
                        {C.CONFIRM}
                      </Button>
                    )}
                    {canComplete && (
                      <Button type="button" size="sm" variant="tonal" loading={busy} onClick={() => openConfirm(b, "Completed")}>
                        {C.MARK_COMPLETE}
                      </Button>
                    )}
                    {canCancel && (
                      <Button type="button" size="sm" variant="outline" loading={busy} onClick={() => openConfirm(b, "Cancelled")}>
                        {C.CANCEL}
                      </Button>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {/* Month filter dialog */}
      <Dialog open={monthFilterOpen} onOpenChange={setMonthFilterOpen} title={C.EVENTS_FILTER_BY_MONTH} className="max-w-sm">
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => {
              setSelectedMonth(null);
              setMonthFilterOpen(false);
            }}
            className="flex h-11 items-center rounded-xl border border-outline-variant bg-surface-0 px-4 text-sm font-semibold text-foreground transition-colors hover:border-brand-orange hover:text-brand-orange dark:border-dark-surface-300 dark:bg-dark-surface-0"
          >
            {C.EVENTS_ALL_TIME}
          </button>
          {months.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setSelectedMonth(m);
                setMonthFilterOpen(false);
              }}
              className="flex h-11 items-center rounded-xl border border-outline-variant bg-surface-0 px-4 text-sm font-semibold text-foreground transition-colors hover:border-brand-orange hover:text-brand-orange dark:border-dark-surface-300 dark:bg-dark-surface-0"
            >
              {monthTitle(m)}
            </button>
          ))}
        </div>
      </Dialog>

      {/* Confirm action dialog */}
      <ConfirmActionDialog
        action={confirmAction}
        conflicts={confirmAction?.status === "Confirmed" ? conflictsFor(confirmAction.target) : []}
        processing={processingId !== null}
        onClose={() => setConfirmAction(null)}
        onConfirm={() => {
          const entry = confirmAction;
          if (!entry) return;
          void runAction(
            entry.target,
            entry.status,
            entry.status === "Confirmed" ? conflictsFor(entry.target) : [],
          );
        }}
      />
    </Card>
  );
}

function ConfirmActionDialog({
  action,
  conflicts,
  processing,
  onClose,
  onConfirm,
}: {
  action: { target: DashboardBooking; status: BookingStatus } | null;
  conflicts: DashboardBooking[];
  processing: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  if (!action) return null;

  const { status } = action;
  const cancelling = status === "Cancelled";
  const actionLabel = cancelling ? "cancel" : status === "Completed" ? "complete" : "confirm";
  const message = C.EVENT_ACTION_CONFIRM_MESSAGE.replace("{action}", actionLabel);

  return (
    <Dialog
      open={action !== null}
      onOpenChange={(next) => {
        if (!next && !processing) onClose();
      }}
      title={C.EVENT_ACTION_CONFIRM_TITLE}
      className="max-w-md"
      footer={
        <>
          <Button type="button" variant="outline" disabled={processing} onClick={onClose}>
            {cancelling ? C.KEEP_EVENT : C.CANCEL}
          </Button>
          <Button type="button" variant={cancelling ? "danger" : "primary"} loading={processing} onClick={onConfirm}>
            {cancelling ? C.CANCEL_EVENT_ACTION : status === "Completed" ? C.MARK_COMPLETE : C.CONFIRM}
          </Button>
        </>
      }
    >
      <p className="text-sm text-surface-500 dark:text-dark-surface-600">{message}</p>
      {conflicts.length > 0 && (
        <div className="mt-3 rounded-xl bg-booked/10 p-3">
          <p className="text-xs font-semibold text-booked">{C.EVENT_CONFIRM_CONFLICTS_WARNING}</p>
          <ul className="mt-2 flex flex-col gap-1">
            {conflicts.slice(0, 5).map((c) => (
              <li key={c.id} className="text-xs text-surface-600 dark:text-dark-surface-500">
                - {c.clientName}: {c.title} ({formatDate(c.eventDate)} · {dayPartLabel(c.dayPart)} · {c.status})
              </li>
            ))}
          </ul>
          {conflicts.length > 5 && (
            <p className="mt-1 text-xs text-surface-500 dark:text-dark-surface-600">
              {C.EVENT_CONFLICTS_MORE_COUNT.replace("{count}", String(conflicts.length - 5))}
            </p>
          )}
        </div>
      )}
    </Dialog>
  );
}
