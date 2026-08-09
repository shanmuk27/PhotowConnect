/**
 * Demo-only notification store for the notification center milestone.
 * Mirrors the mobile app's NotificationItem model + NotificationViewModel
 * (HomeFragment bottom sheet) but persists to localStorage. A lightweight
 * relay lets the header bell re-render when realtime events push in.
 */
import { allTakers } from "@/lib/data/takers";

export interface NotificationPayload {
  event_id?: number;
  booking_id?: number;
  taker_id?: number;
  taker_name?: string;
  service_type?: string;
}

export interface AppNotification {
  id: number;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  payload: NotificationPayload;
}

export interface NotificationViewer {
  role: string;
  id: number;
}

const notesKey = (viewer: NotificationViewer) => `pc_demo_notifications_${viewer.role}_${viewer.id}`;

function readJson<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage full; keep in-memory only
  }
}

function iso(offsetMinutes: number): string {
  return new Date(Date.now() - offsetMinutes * 60000).toISOString().replace(".000Z", "");
}

const EVENT_TYPES = new Set(["booking_request", "booking_created", "booking_status", "booking_cancelled"]);

/* ------------------------------------------------------------------ */
/* Seed generation (deterministic per viewer, one-time)                */
/* ------------------------------------------------------------------ */

function seeded(seed: number): () => number {
  let s = (Math.abs(seed) % 2147483646) + 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function buildSeedNotifications(viewer: NotificationViewer): AppNotification[] {
  const r = seeded(viewer.id * 104729 + 7);
  const takers = [...allTakers].sort(() => r() - 0.5).slice(0, 3);
  const notes: AppNotification[] = [];
  let nextId = 1000;

  const booking = takers[0]!;
  const reviewer = takers[1]!;
  const saved = takers[2]!;

  if (viewer.role === "taker") {
    notes.push({
      id: nextId++,
      type: "booking_request",
      title: "New booking request",
      message: `${booking.name} requested your ${reviewer.name?.split(" ")[0]} session for next weekend.`,
      isRead: false,
      createdAt: iso(12),
      payload: { event_id: 1, booking_id: 1, taker_id: booking.id, taker_name: booking.name },
    });
    notes.push({
      id: nextId++,
      type: "booking_status",
      title: "Booking confirmed",
      message: `A client confirmed the ${saved.service ?? "Photography"} booking. Add it to your calendar.`,
      isRead: false,
      createdAt: iso(26 * 60),
      payload: { booking_id: 2 },
    });
    notes.push({
      id: nextId++,
      type: "review",
      title: "New review received",
      message: `${reviewer.name} rated your profile ${3 + Math.floor(r() * 3)} stars.`,
      isRead: true,
      createdAt: iso(2 * 24 * 60),
      payload: { taker_id: viewer.id },
    });
  } else {
    notes.push({
      id: nextId++,
      type: "booking_created",
      title: "Booking confirmed",
      message: `Your ${saved.service ?? "Portrait"} session with ${booking.name} is confirmed.`,
      isRead: false,
      createdAt: iso(18),
      payload: { booking_id: 1, taker_id: booking.id, taker_name: booking.name },
    });
    notes.push({
      id: nextId++,
      type: "message",
      title: `New message from ${booking.name}`,
      message: `${booking.name} replied to your booking enquiry for ${saved.service ?? "a shoot"} next week.`,
      isRead: false,
      createdAt: iso(55),
      payload: { taker_id: booking.id, taker_name: booking.name },
    });
    notes.push({
      id: nextId++,
      type: "review",
      title: "Your review is live",
      message: `Thanks! Your review for ${saved.name} is now visible on their profile.`,
      isRead: true,
      createdAt: iso(3 * 24 * 60),
      payload: { taker_id: saved.id, taker_name: saved.name },
    });
    notes.push({
      id: nextId++,
      type: "saved_creator_post",
      title: `New post from ${saved.name}`,
      message: "A saved creator shared a new gallery you might like.",
      isRead: true,
      createdAt: iso(2 * 24 * 60),
      payload: { taker_id: saved.id, taker_name: saved.name },
    });
  }

  return notes.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/* ------------------------------------------------------------------ */
/* Reads                                                               */
/* ------------------------------------------------------------------ */

function loadAll(viewer: NotificationViewer): AppNotification[] {
  const stored = readJson<AppNotification[]>(notesKey(viewer));
  if (stored) return stored;
  const seededNotes = buildSeedNotifications(viewer);
  writeJson(notesKey(viewer), seededNotes);
  return seededNotes;
}

export function getNotifications(viewer: NotificationViewer): AppNotification[] {
  return loadAll(viewer);
}

export function getUnreadCount(viewer: NotificationViewer): number {
  return loadAll(viewer).filter((n) => !n.isRead).length;
}

export function getNotificationById(viewer: NotificationViewer, id: number): AppNotification | undefined {
  return loadAll(viewer).find((n) => n.id === id);
}

/* ------------------------------------------------------------------ */
/* Mutations                                                           */
/* ------------------------------------------------------------------ */

export function markNotificationRead(viewer: NotificationViewer, id: number) {
  const notes = loadAll(viewer);
  const next = notes.map((n) => (n.id === id && !n.isRead ? { ...n, isRead: true } : n));
  writeJson(notesKey(viewer), next);
  relayEmit();
}

export function markAllNotificationsRead(viewer: NotificationViewer) {
  const next = loadAll(viewer).map((n) => (n.isRead ? n : { ...n, isRead: true }));
  writeJson(notesKey(viewer), next);
  relayEmit();
}

export function pushNotification(viewer: NotificationViewer, note: AppNotification) {
  const notes = loadAll(viewer);
  const next = [note, ...notes].slice(0, 60);
  writeJson(notesKey(viewer), next);
  relayEmit();
}

export function canOpenEvent(note: AppNotification): boolean {
  const hasId = (note.payload.event_id ?? 0) > 0 || (note.payload.booking_id ?? 0) > 0;
  return EVENT_TYPES.has(note.type) && hasId;
}

/* ------------------------------------------------------------------ */
/* Relay (in-page event bus so open sheets update live)                */
/* ------------------------------------------------------------------ */

type RelayListener = () => void;

const relayListeners = new Set<RelayListener>();

function relayEmit() {
  for (const listener of relayListeners) listener();
}

export function subscribeNotifications(listener: RelayListener): () => void {
  relayListeners.add(listener);
  return () => relayListeners.delete(listener);
}
