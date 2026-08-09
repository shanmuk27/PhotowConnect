"use client";

import * as React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { Chip } from "@/components/ui/chip";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog } from "@/components/ui/dialog";
import { useAuth } from "@/components/auth-provider";
import { useToast } from "@/components/ui/toast";
import { SERVICES, serviceLabel } from "@/lib/data/services";
import * as C from "@/lib/events/copy";
import * as D from "@/lib/dashboard/copy";
import {
  formatMoney,
  formatMoneyCompact,
  dayPartLabel,
  monthKeyOf,
  monthTitle,
  todayIso,
  type BookingStatus,
  type DayPart,
} from "@/lib/dashboard/demo-dashboard";
import {
  getDemoClientEvents,
  upsertManualEvent,
  deleteManualEvent,
  nextManualEventId,
  type ClientEvent,
} from "@/lib/events/demo-events";
import {
  loadBookingStatusOverrides,
  saveBookingStatusOverrides,
} from "@/lib/dashboard/demo-dashboard";

type Filter = "all" | "upcoming" | "pending" | "completed" | "cancelled";

const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: C.EVENTS_ALL },
  { key: "upcoming", label: C.EVENTS_UPCOMING },
  { key: "pending", label: C.EVENTS_PENDING },
  { key: "completed", label: C.EVENTS_COMPLETED },
  { key: "cancelled", label: C.EVENTS_CANCELLED },
];

const DAY_PARTS: DayPart[] = ["Full Day", "First Half", "Second Half"];

const STATUS_TONE: Record<BookingStatus, "success" | "warning" | "info" | "neutral" | "danger"> = {
  Upcoming: "info",
  Pending: "warning",
  Confirmed: "info",
  Completed: "success",
  Cancelled: "danger",
};

function effectiveStatus(b: ClientEvent, today: string): BookingStatus {
  if (b.eventDate < today && (b.status === "Pending" || b.status === "Upcoming" || b.status === "Confirmed")) {
    return "Completed";
  }
  return b.status;
}

function simulate(delayMs: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, delayMs));
}

interface EventFormState {
  title: string;
  date: string;
  dayPart: DayPart;
  service: string;
  location: string;
  takerName: string;
  total: string;
  paid: string;
  notes: string;
}

const EMPTY_FORM: EventFormState = {
  title: "",
  date: "",
  dayPart: "Full Day",
  service: SERVICES[0].label,
  location: "",
  takerName: "",
  total: "",
  paid: "",
  notes: "",
};

export function EventsScreen() {
  const { toast } = useToast();
  const { user, isAuthenticated } = useAuth();

  const [events, setEvents] = React.useState<ClientEvent[]>(() =>
    user ? getDemoClientEvents(user.id) : [],
  );
  const [filter, setFilter] = React.useState<Filter>("all");
  const [selectedMonth, setSelectedMonth] = React.useState<string | null>(null);
  const [search, setSearch] = React.useState("");
  const [monthFilterOpen, setMonthFilterOpen] = React.useState(false);
  const [sheetOpen, setSheetOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<ClientEvent | null>(null);
  const [form, setForm] = React.useState<EventFormState>(EMPTY_FORM);
  const [formErrors, setFormErrors] = React.useState<Record<string, string>>({});
  const [confirmTarget, setConfirmTarget] = React.useState<ClientEvent | null>(null);
  const [confirmStatus, setConfirmStatus] = React.useState<BookingStatus>("Confirmed");
  const [deleteTarget, setDeleteTarget] = React.useState<ClientEvent | null>(null);
  const [processingId, setProcessingId] = React.useState<number | null>(null);

  const today = todayIso();

  const refresh = () => {
    if (user) setEvents(getDemoClientEvents(user.id));
  };

  const scoped = React.useMemo(() => {
    let list = events;
    if (selectedMonth) list = list.filter((b) => monthKeyOf(b.eventDate) === selectedMonth);
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter((b) =>
        [
          b.title,
          b.takerName,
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
    return list.map((b) => ({ ...b, status: effectiveStatus(b, today) }));
  }, [events, selectedMonth, search, today]);

  const visible = scoped.filter((b) => {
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

  const total = scoped.reduce((sum, b) => sum + b.totalAmount, 0);
  const paid = scoped.reduce((sum, b) => sum + b.paidAmount, 0);
  const balance = scoped.reduce((sum, b) => sum + Math.max(0, b.totalAmount - b.paidAmount), 0);
  const avg = scoped.length > 0 ? total / scoped.length : 0;
  const paidPercentage = total > 0 ? Math.round((paid / total) * 100) : 0;

  const months = scoped
    .map((b) => monthKeyOf(b.eventDate))
    .filter((k, i, arr) => arr.indexOf(k) === i)
    .sort()
    .reverse();

  const openAdd = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormErrors({});
    setSheetOpen(true);
  };

  const openEdit = (event: ClientEvent) => {
    setEditing(event);
    setForm({
      title: event.title,
      date: event.eventDate,
      dayPart: event.dayPart,
      service: event.serviceType,
      location: event.location ?? "",
      takerName: event.takerName ?? "",
      total: event.totalAmount > 0 ? String(event.totalAmount) : "",
      paid: event.paidAmount > 0 ? String(event.paidAmount) : "",
      notes: event.notes ?? "",
    });
    setFormErrors({});
    setSheetOpen(true);
  };

  const saveForm = () => {
    if (!user) return;
    const title = form.title.trim();
    const error: Record<string, string> = {
      ...(title ? {} : { title: C.EVENT_TITLE_REQUIRED }),
      ...(form.date ? {} : { date: C.EVENT_DATE_REQUIRED }),
    };
    const hasError = Object.values(error).some(Boolean);
    setFormErrors(error);
    if (hasError) return;

    const totalAmount = Math.max(0, Number(form.total) || 0);
    const paidAmount = Math.min(totalAmount, Math.max(0, Number(form.paid) || 0));
    const base: ClientEvent = editing
      ? { ...editing }
      : {
          id: nextManualEventId(user.id),
          ref: "",
          title: "",
          takerName: null,
          takerPhone: null,
          serviceType: form.service,
          eventDate: form.date,
          dayPart: form.dayPart,
          status: "Upcoming",
          totalAmount: 0,
          paidAmount: 0,
          location: "",
          notes: "",
          manual: true,
        };
    const saved: ClientEvent = {
      ...base,
      title,
      ref: base.ref || String(Math.abs(base.id)),
      serviceType: form.service,
      eventDate: form.date,
      dayPart: form.dayPart,
      location: form.location.trim(),
      takerName: form.takerName.trim() || null,
      totalAmount,
      paidAmount,
      notes: form.notes.trim(),
    };
    upsertManualEvent(user.id, saved);
    setSheetOpen(false);
    refresh();
    toast({ title: C.EVENT_SAVED, variant: "success" });
  };

  const runStatusAction = async (target: ClientEvent, status: BookingStatus) => {
    if (!user) return;
    setConfirmTarget(null);
    setProcessingId(target.id);
    await simulate(650);
    if (target.manual) {
      upsertManualEvent(user.id, { ...target, status });
    } else {
      const map = loadBookingStatusOverrides(user.id);
      map[target.id] = status;
      saveBookingStatusOverrides(user.id, map);
    }
    setProcessingId(null);
    refresh();
    toast({ title: C.BOOKING_UPDATED_TO.replace("{status}", status), variant: "success" });
  };

  const runDelete = async () => {
    if (!deleteTarget || !user) return;
    setDeleteTarget(null);
    setProcessingId(deleteTarget.id);
    await simulate(500);
    deleteManualEvent(user.id, deleteTarget.id);
    setProcessingId(null);
    refresh();
    toast({ title: C.EVENT_DELETED, variant: "success" });
  };

  const buildStatement = (event: ClientEvent): string => {
    const b = Math.max(0, event.totalAmount - event.paidAmount);
    const lines = [
      C.EVENT_STATEMENT_TITLE,
      "",
      `${event.title} - ${event.eventDate}`,
      C.STATEMENT_STATUS.replace("{status}", event.status),
      C.STATEMENT_TIME.replace("{dayPart}", dayPartLabel(event.dayPart)),
    ];
    if (event.takerName) lines.push(C.STATEMENT_CREATOR.replace("{name}", event.takerName));
    lines.push(C.STATEMENT_SERVICE.replace("{name}", serviceLabel(event.serviceType)));
    if (event.location) lines.push(C.STATEMENT_LOCATION.replace("{name}", event.location));
    lines.push(
      C.STATEMENT_TOTAL.replace("{amount}", formatMoney(event.totalAmount)),
      C.STATEMENT_PAID.replace("{amount}", formatMoney(event.paidAmount)),
      C.STATEMENT_BALANCE.replace("{amount}", formatMoney(b)),
    );
    if (event.notes) lines.push("", C.STATEMENT_NOTES.replace("{notes}", event.notes));
    return lines.join("\n");
  };

  const shareStatement = async (event: ClientEvent) => {
    const text = buildStatement(event);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    toast({ title: "Event statement copied", variant: "success" });
  };

  const callCreator = (event: ClientEvent) => {
    const digits = (event.takerPhone ?? "").replace(/\D/g, "");
    if (digits.length === 10) {
      window.open(`tel:${digits}`, "_self");
    } else {
      toast({ title: C.ERROR_PHONE, variant: "error" });
    }
  };

  const openConfirm = (event: ClientEvent, status: BookingStatus) => {
    if (processingId !== null) return;
    setConfirmStatus(status);
    setConfirmTarget(event);
  };

  if (!user || !isAuthenticated) {
    return (
      <div className="mx-auto flex w-full max-w-md flex-col items-center gap-4 px-4 py-20 text-center">
        <Avatar size="xl" name={null} />
        <h1 className="text-2xl font-bold text-foreground">{C.BOOKINGS_GUEST_TITLE}</h1>
        <p className="text-sm text-surface-500 dark:text-dark-surface-600">{C.BOOKINGS_GUEST_BODY}</p>
        <Button size="lg" asChild>
          <Link href="/login?from=%2Fevents">Sign in</Link>
        </Button>
      </div>
    );
  }

  return (
    <div data-tour-id="tour-events" className="mx-auto w-full max-w-3xl px-4 pt-6 pb-16 sm:px-0">
      {/* Header hero */}
      <div className="gradient-hero relative overflow-hidden rounded-3xl px-6 py-6 text-white">
        <div className="pointer-events-none absolute -top-16 -right-16 size-52 rounded-full bg-white/10 blur-2xl" />
        <div className="relative flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-white/75">{C.EVENTS_ADD}</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight">{C.BOOKINGS_HEADING_CLIENT}</h1>
            <p className="mt-1 max-w-md text-sm text-white/80">{C.BOOKINGS_SUBHEADING_CLIENT}</p>
          </div>
          <Button
            type="button"
            variant="gradient"
            onClick={openAdd}
            className="border border-white/25 bg-white/10 text-white shadow-none backdrop-blur-sm"
          >
            <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden>
              <path d="M12 5v14M5 12h14" strokeLinecap="round" />
            </svg>
            {C.EVENTS_ADD}
          </Button>
        </div>
        <div className="relative mt-5 grid grid-cols-3 gap-2">
          <BudgetStat label={C.EVENTS_TOTAL_BUDGET} amount={total} />
          <BudgetStat label={C.EVENTS_PAID_BUDGET} amount={paid} />
          <BudgetStat label={C.EVENTS_BALANCE_BUDGET} amount={balance} />
        </div>
        <div className="relative mt-3">
          <div className="flex items-center justify-between text-xs font-semibold text-white/80">
            <span>
              {C.EVENTS_AVG_INCOME_PER_EVENT.replace("{amount}", formatMoneyCompact(avg))}
            </span>
            <span>{paidPercentage}%</span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/20">
            <div
              className="h-full rounded-full bg-white transition-all duration-500"
              style={{ width: `${paidPercentage}%` }}
            />
          </div>
        </div>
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
          aria-label={C.EVENTS_FILTER_BY_MONTH}
        >
          <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <rect x="3" y="5" width="18" height="16" rx="2" />
            <path d="M16 3v4M8 3v4M3 10h18" strokeLinecap="round" />
          </svg>
          {selectedMonth ? monthTitle(selectedMonth) : C.EVENTS_ALL_TIME}
        </Button>
      </div>

      {/* Filter chips */}
      <div className="mt-4 flex gap-2 overflow-x-auto pb-1 scrollbar-thin">
        {FILTERS.map((f) => (
          <Chip key={f.key} selected={filter === f.key} onClick={() => setFilter(f.key)}>
            {f.label}
          </Chip>
        ))}
      </div>

      {/* List */}
      <div className="mt-4 grid gap-3">
        {visible.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-outline-variant px-4 py-10 text-center dark:border-dark-surface-300">
            <p className="text-sm font-semibold text-surface-500 dark:text-dark-surface-600">
              {events.length === 0 ? C.BOOKINGS_EMPTY : C.EVENTS_EMPTY_FILTER}
            </p>
          </div>
        ) : (
          visible.map((b) => (
            <EventRow
              key={b.id}
              event={b}
              today={today}
              processing={processingId === b.id}
              onConfirm={() => openConfirm(b, "Confirmed")}
              onCancel={() => openConfirm(b, "Cancelled")}
              onComplete={() => openConfirm(b, "Completed")}
              onEdit={b.manual ? () => openEdit(b) : undefined}
              onDelete={b.manual ? () => setDeleteTarget(b) : undefined}
              onShare={() => shareStatement(b)}
              onCall={b.takerPhone ? () => callCreator(b) : undefined}
            />
          ))
        )}
      </div>

      {/* Month filter dialog */}
      <Dialog
        open={monthFilterOpen}
        onOpenChange={setMonthFilterOpen}
        title={C.EVENTS_FILTER_BY_MONTH}
        footer={
          <Button variant="outline" onClick={() => setMonthFilterOpen(false)}>
            {C.CANCEL}
          </Button>
        }
      >
        <div className="grid gap-1.5">
          <button
            type="button"
            onClick={() => {
              setSelectedMonth(null);
              setMonthFilterOpen(false);
            }}
            className={cn(
              "rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition-colors",
              selectedMonth === null
                ? "bg-brand-navy text-white"
                : "bg-surface-100 text-foreground hover:bg-surface-200 dark:bg-dark-surface-100",
            )}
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
              className={cn(
                "rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition-colors",
                selectedMonth === m
                  ? "bg-brand-navy text-white"
                  : "bg-surface-100 text-foreground hover:bg-surface-200 dark:bg-dark-surface-100",
              )}
            >
              {monthTitle(m)}
            </button>
          ))}
        </div>
      </Dialog>

      {/* Add / edit event sheet */}
      <Dialog
        open={sheetOpen}
        onOpenChange={(open) => {
          if (!open) setSheetOpen(false);
        }}
        title={editing ? C.EDIT : C.EVENTS_ADD}
        footer={
          <>
            <Button variant="outline" onClick={() => setSheetOpen(false)}>
              {C.CANCEL}
            </Button>
            <Button type="button" onClick={saveForm}>
              {C.SAVE_CHANGES}
            </Button>
          </>
        }
      >
        <div className="grid gap-4">
          <Input
            label={C.EVENT_TITLE_HINT}
            name="event-title"
            placeholder="Wedding shoot"
            value={form.title}
            error={formErrors.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label={C.PICK_EVENT_DATE}
              name="event-date"
              type="date"
              value={form.date}
              error={formErrors.date}
              onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
            />
            <div>
              <span className="mb-1.5 block text-sm font-medium text-foreground">{C.EVENT_DAY_PART_LABEL}</span>
              <div className="grid grid-cols-3 gap-1">
                {DAY_PARTS.map((part) => (
                  <button
                    key={part}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, dayPart: part }))}
                    className={cn(
                      "rounded-xl border px-2 py-2 text-xs font-bold transition-colors",
                      form.dayPart === part
                        ? "border-brand-orange bg-brand-orange-light text-brand-orange-dark dark:border-brand-orange dark:bg-brand-orange/15"
                        : "border-outline-variant text-surface-500 hover:text-foreground dark:border-dark-surface-300",
                    )}
                  >
                    {part === "Full Day" ? D.DAY_PART_FULL : part === "First Half" ? D.DAY_PART_FIRST_HALF : D.DAY_PART_SECOND_HALF}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div>
            <span className="mb-1.5 block text-sm font-medium text-foreground">{C.EVENT_SERVICE_LABEL}</span>
            <select
              name="event-service"
              value={form.service}
              onChange={(e) => setForm((f) => ({ ...f, service: e.target.value }))}
              className="h-10 w-full rounded-xl border border-outline-variant bg-surface-0 px-3 text-sm text-foreground focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/25 focus:outline-none dark:border-dark-surface-300 dark:bg-dark-surface-0"
            >
              {SERVICES.map((s) => (
                <option key={s.key} value={s.label}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label={C.EVENT_TAKER_NAME_HINT}
              name="event-taker"
              value={form.takerName}
              onChange={(e) => setForm((f) => ({ ...f, takerName: e.target.value }))}
            />
            <Input
              label={C.EVENT_LOCATION_HINT}
              name="event-location"
              value={form.location}
              onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label={C.EVENT_TOTAL_AMOUNT_HINT}
              name="event-total"
              type="number"
              inputMode="numeric"
              min="0"
              value={form.total}
              onChange={(e) => setForm((f) => ({ ...f, total: e.target.value }))}
            />
            <Input
              label={C.EVENT_PAID_AMOUNT_HINT}
              name="event-paid"
              type="number"
              inputMode="numeric"
              min="0"
              value={form.paid}
              onChange={(e) => setForm((f) => ({ ...f, paid: e.target.value }))}
            />
          </div>
          <Textarea
            label={C.EVENT_NOTES_LABEL}
            name="event-notes"
            placeholder={C.EVENT_NOTES_HINT}
            value={form.notes}
            onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
          />
        </div>
      </Dialog>

      {/* Confirm status action dialog */}
      <Dialog
        open={confirmTarget !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmTarget(null);
        }}
        title={C.EVENT_ACTION_CONFIRM_TITLE}
        description={C.EVENT_ACTION_CONFIRM_MESSAGE.replace(
          "{action}",
          confirmStatus === "Cancelled" ? "cancel" : confirmStatus === "Completed" ? "mark complete" : "confirm",
        )}
        footer={
          <>
            <Button variant="outline" onClick={() => setConfirmTarget(null)}>
              {confirmStatus === "Cancelled" ? C.KEEP_EVENT : C.CANCEL}
            </Button>
            <Button
              variant={confirmStatus === "Cancelled" ? "danger" : "primary"}
              loading={confirmTarget !== null && processingId === confirmTarget.id}
              onClick={() => confirmTarget && runStatusAction(confirmTarget, confirmStatus)}
            >
              {confirmStatus === "Cancelled"
                ? D.CANCEL_EVENT_ACTION
                : confirmStatus === "Completed"
                  ? C.MARK_COMPLETE
                  : C.CONFIRM}
            </Button>
          </>
        }
      >
        <p className="text-sm text-surface-500 dark:text-dark-surface-600">
          {confirmTarget?.title} · {confirmTarget?.eventDate} · {confirmTarget ? dayPartLabel(confirmTarget.dayPart) : ""}
        </p>
      </Dialog>

      {/* Delete manual event dialog */}
      <Dialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title={C.EVENT_DELETE_TITLE}
        description={C.EVENT_DELETE_MESSAGE}
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              {C.CANCEL}
            </Button>
            <Button variant="danger" loading={deleteTarget !== null && processingId === deleteTarget.id} onClick={runDelete}>
              {C.DELETE}
            </Button>
          </>
        }
      >
        <p className="text-sm text-foreground">{deleteTarget?.title}</p>
      </Dialog>
    </div>
  );
}

function BudgetStat({ label, amount }: { label: string; amount: number }) {
  return (
    <div className="rounded-xl bg-white/10 px-2.5 py-2 text-center backdrop-blur-sm">
      <p className="text-base font-bold leading-none text-white">{formatMoneyCompact(amount)}</p>
      <p className="mt-1 text-[10px] font-semibold leading-tight text-white/70">{label}</p>
    </div>
  );
}

interface EventRowProps {
  event: ClientEvent;
  today: string;
  processing: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  onComplete: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  onShare: () => void;
  onCall?: () => void;
}

function EventRow({
  event,
  today,
  processing,
  onConfirm,
  onCancel,
  onComplete,
  onEdit,
  onDelete,
  onShare,
  onCall,
}: EventRowProps) {
  const status = effectiveStatus(event, today);
  const balance = Math.max(0, event.totalAmount - event.paidAmount);

  const canConfirm = status === "Pending" || status === "Upcoming";
  const canComplete = status === "Upcoming" || status === "Confirmed" || status === "Pending";
  const canCancel = status === "Pending" || status === "Upcoming" || status === "Confirmed";

  return (
    <Card className={cn("p-4 transition-opacity", processing && "opacity-60")}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-bold text-foreground">{event.title}</h3>
            <Badge tone={STATUS_TONE[status]}>{status}</Badge>
            {event.manual && (
              <Badge tone="neutral">Manual</Badge>
            )}
          </div>
          <p className="mt-1 text-xs text-surface-500 dark:text-dark-surface-600">
            {C.EVENT_NUMBER_FORMAT.replace("{ref}", event.ref)} ·{" "}
            {C.EVENT_DATE_DAY_PART.replace("{date}", event.eventDate).replace(
              "{dayPart}",
              dayPartLabel(event.dayPart),
            )}{" "}
            · {serviceLabel(event.serviceType)}
          </p>
          {event.takerName && (
            <p className="mt-0.5 text-xs text-surface-500 dark:text-dark-surface-600">
              {C.STATEMENT_CREATOR.replace("{name}", event.takerName)}
              {event.location ? ` · ${event.location}` : ""}
            </p>
          )}
        </div>
        <div className="shrink-0 text-right">
          <p className="text-sm font-bold text-foreground">{formatMoney(event.totalAmount)}</p>
          <p className="text-xs text-available">
            {C.EVENTS_PAID_BUDGET} {formatMoney(event.paidAmount)}
          </p>
          <p className="text-xs font-semibold text-booked">
            {C.EVENTS_BALANCE_BUDGET} {formatMoney(balance)}
          </p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {canConfirm && (
          <Button size="sm" onClick={onConfirm} disabled={processing}>
            {C.CONFIRM}
          </Button>
        )}
        {canComplete && (
          <Button size="sm" variant="tonal" onClick={onComplete} disabled={processing}>
            {C.MARK_COMPLETE}
          </Button>
        )}
        {canCancel && (
          <Button size="sm" variant="outline" onClick={onCancel} disabled={processing}>
            {C.CANCEL}
          </Button>
        )}
        {onEdit && (
          <Button size="sm" variant="outline" onClick={onEdit} disabled={processing}>
            {C.EDIT}
          </Button>
        )}
        {onDelete && (
          <Button size="sm" variant="danger" onClick={onDelete} disabled={processing}>
            {C.DELETE}
          </Button>
        )}
        <Button size="sm" variant="ghost" onClick={onShare} disabled={processing}>
          <svg className="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8M16 6l-4-4-4 4M12 2v13" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {C.SHARE_STATEMENT}
        </Button>
        {onCall && (
          <Button size="sm" variant="ghost" onClick={onCall} disabled={processing}>
            <svg className="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92Z" strokeLinejoin="round" />
            </svg>
            {C.CALL}
          </Button>
        )}
      </div>
    </Card>
  );
}
