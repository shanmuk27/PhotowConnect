/**
 * Demo-only client "My Events" store for the events notebook milestone.
 * Mirrors the mobile app's EventViewModel data for the client role: the
 * seeded events reuse the same deterministic generator as the taker
 * dashboard (the seeded "client" is the creator here), and manual events
 * created on this device are persisted to localStorage.
 */
import {
  getDemoBookings,
  loadBookingStatusOverrides,
  type BookingStatus,
  type DashboardBooking,
  type DayPart,
} from "@/lib/dashboard/demo-dashboard";
import { publicBookingReference } from "@/lib/booking/copy";

export interface ClientEvent {
  id: number;
  ref: string;
  title: string;
  takerName: string | null;
  takerPhone: string | null;
  serviceType: string;
  eventDate: string;
  dayPart: DayPart;
  status: BookingStatus;
  totalAmount: number;
  paidAmount: number;
  location: string;
  notes: string;
  manual: boolean;
}

const manualKey = (userId: number) => `pc_demo_manual_events_${userId}`;

export function loadManualEvents(userId: number): ClientEvent[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(manualKey(userId));
    return raw ? (JSON.parse(raw) as ClientEvent[]) : [];
  } catch {
    return [];
  }
}

export function saveManualEvents(userId: number, events: ClientEvent[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(manualKey(userId), JSON.stringify(events));
  } catch {
    // ignore storage failures
  }
}

export function upsertManualEvent(userId: number, event: ClientEvent) {
  const events = loadManualEvents(userId);
  const index = events.findIndex((e) => e.id === event.id);
  if (index >= 0) {
    events[index] = event;
  } else {
    events.push(event);
  }
  saveManualEvents(userId, events);
}

export function deleteManualEvent(userId: number, id: number) {
  saveManualEvents(
    userId,
    loadManualEvents(userId).filter((e) => e.id !== id),
  );
}

/** Maps the taker-scoped seed to client-scoped events (creator = seeded client). */
function seedClientEvents(userId: number): ClientEvent[] {
  const seeded = getDemoBookings(userId);
  return seeded.map((b: DashboardBooking): ClientEvent => ({
    id: b.id,
    ref: b.ref,
    title: b.title,
    takerName: b.clientName || null,
    takerPhone: b.clientPhone || null,
    serviceType: b.serviceType,
    eventDate: b.eventDate,
    dayPart: b.dayPart,
    status: b.status,
    totalAmount: b.totalAmount,
    paidAmount: b.paidAmount,
    location: b.location,
    notes: b.notes,
    manual: false,
  }));
}

export function nextManualEventId(userId: number): number {
  const events = loadManualEvents(userId);
  const minId = events.reduce((min, e) => Math.min(min, e.id), 0);
  return Math.min(minId, -1) - 1;
}

export function getDemoClientEvents(userId: number): ClientEvent[] {
  const manual = loadManualEvents(userId);
  const seeded = seedClientEvents(userId);
  const overrides = loadBookingStatusOverrides(userId);
  const events = [
    ...seeded.map((e) =>
      overrides[e.id] && !e.manual ? { ...e, status: overrides[e.id] } : e,
    ),
    ...manual,
  ];
  return events.sort((a, b) => a.eventDate.localeCompare(b.eventDate));
}

/** Validates a manual event before saving (mirrors BookingsFragment). */
export function validateManualEvent(input: {
  title: string;
  eventDate: string;
  takerPhone: string;
}): { title?: string; date?: string; phone?: string } | null {
  if (!input.title.trim()) return { title: "Enter an event title" };
  if (!input.eventDate) return { date: "Pick an event date" };
  const digits = input.takerPhone.replace(/\D/g, "");
  if (digits && digits.length !== 10) return { phone: "Enter a valid 10-digit mobile number" };
  return null;
}

export interface BookedEventInput {
  takerName: string;
  takerPhone?: string | null;
  serviceType: string;
  eventDate: string;
  dayPart: DayPart;
  location: string;
  notes: string;
}

/**
 * Records a booking made from a creator's detail page as a pending event in
 * the client's "My Events" list (mirrors the mobile BookingViewModel insert
 * that shows up in the Bookings tab). Returns the created event so the
 * caller can read its public reference for the confirmation screen.
 */
export function addBookedEvent(userId: number, input: BookedEventInput): ClientEvent {
  const id = nextManualEventId(userId);
  const event: ClientEvent = {
    id,
    ref: publicBookingReference(Math.abs(id)),
    title: input.takerName,
    takerName: input.takerName,
    takerPhone: input.takerPhone ?? null,
    serviceType: input.serviceType,
    eventDate: input.eventDate,
    dayPart: input.dayPart,
    status: "Pending",
    totalAmount: 0,
    paidAmount: 0,
    location: input.location,
    notes: input.notes,
    manual: true,
  };
  upsertManualEvent(userId, event);
  return event;
}
