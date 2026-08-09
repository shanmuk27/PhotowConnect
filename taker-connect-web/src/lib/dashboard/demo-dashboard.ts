/**
 * Demo-only dashboard store for the taker dashboard milestone.
 * Mirrors the mobile app's AvailabilityViewModel + BookingViewModel +
 * EventViewModel data but deterministic and persisted to localStorage so
 * edits (calendar updates, booking status changes) survive reloads while
 * the demo taker is signed in. No backend involved.
 */
import { SERVICES } from "@/lib/data/services";

export type DayPart = "Full Day" | "First Half" | "Second Half";
export type AvailabilityStatus = "Available" | "Booked" | "Not Available";
export type BookingStatus = "Pending" | "Upcoming" | "Confirmed" | "Completed" | "Cancelled";

export interface AvailabilityEntry {
  status: AvailabilityStatus;
  dayPart: DayPart;
}

export interface DashboardBooking {
  id: number;
  ref: string;
  title: string;
  clientName: string;
  clientPhone: string;
  serviceType: string;
  eventDate: string;
  dayPart: DayPart;
  status: BookingStatus;
  totalAmount: number;
  paidAmount: number;
  location: string;
  notes: string;
}

export interface PortfolioStats {
  profileViews: number;
  likes: number;
  saves: number;
  posts: number;
}

/* ------------------------------------------------------------------ */
/* Date + money helpers                                                 */
/* ------------------------------------------------------------------ */

export function isoOf(year: number, month0: number, day: number): string {
  return `${year}-${String(month0 + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function todayIso(): string {
  const now = new Date();
  return isoOf(now.getFullYear(), now.getMonth(), now.getDate());
}

/** First day of the month that is `n` months from the iso date's month. */
export function addMonths(iso: string, n: number): string {
  const [y, m] = iso.split("-").map(Number);
  const date = new Date(y, m - 1 + n, 1);
  return isoOf(date.getFullYear(), date.getMonth(), 1);
}

export function monthKeyOf(iso: string): string {
  return iso.length >= 7 ? iso.slice(0, 7) : iso;
}

export function monthTitle(monthKey: string): string {
  const [y, m] = monthKey.split("-").map(Number);
  return new Date(y, m - 1).toLocaleDateString("en-IN", { month: "long", year: "numeric" });
}

export function formatMoney(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatMoneyCompact(amount: number): string {
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(1).replace(/\.0$/, "")}L`;
  if (amount >= 1000) return `₹${(amount / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  return `₹${Math.round(amount)}`;
}

export function dayPartShort(part: DayPart): string {
  return part === "Full Day" ? "Full" : part === "First Half" ? "1st half" : "2nd half";
}

export function dayPartLabel(part: DayPart): string {
  return part === "Full Day" ? "Full day" : part === "First Half" ? "First half" : "Second half";
}

/* ------------------------------------------------------------------ */
/* Seeded randomness                                                    */
/* ------------------------------------------------------------------ */

function seeded(seed: number): () => number {
  let s = (Math.abs(seed) % 2147483646) + 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const CLIENT_NAMES = ["Ananya", "Rohan", "Kavya", "Aditya", "Pooja", "Siddharth", "Nisha", "Vivek", "Meghana", "Arun", "Divya", "Harsh"];
const EVENT_TITLES = [
  "Wedding shoot",
  "Pre-wedding shoot",
  "Engagement ceremony",
  "Birthday celebration",
  "Corporate annual meet",
  "Baby shoot",
  "Maternity session",
  "Album design",
  "Event coverage",
  "Live stream setup",
];
const LOCATIONS = ["Bengaluru", "Mysuru", "Hyderabad", "Chennai", "Pune", "Mumbai", "Kochi", "Jaipur"];
const SERVICE_LABELS = SERVICES.map((s) => s.label);

/* ------------------------------------------------------------------ */
/* Availability                                                         */
/* ------------------------------------------------------------------ */

export function availabilityForDate(userId: number, iso: string): AvailabilityEntry {
  const today = todayIso();
  if (iso < today) return { status: "Not Available", dayPart: "Full Day" };

  const [y, m, d] = iso.split("-").map(Number);
  const r = seeded(userId * 10007 + y * 372 + m * 31 + d)();
  if (r < 0.1) return { status: "Booked", dayPart: "Full Day" };
  if (r < 0.17) return { status: "Not Available", dayPart: "Full Day" };
  if (r < 0.27) return { status: "Available", dayPart: "First Half" };
  if (r < 0.37) return { status: "Available", dayPart: "Second Half" };
  return { status: "Available", dayPart: "Full Day" };
}

const availabilityKey = (userId: number) => `pc_demo_avail_${userId}`;

export function loadAvailabilityOverrides(userId: number): Record<string, AvailabilityEntry> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(availabilityKey(userId));
    return raw ? (JSON.parse(raw) as Record<string, AvailabilityEntry>) : {};
  } catch {
    return {};
  }
}

export function saveAvailabilityOverrides(userId: number, map: Record<string, AvailabilityEntry>) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(availabilityKey(userId), JSON.stringify(map));
  } catch {
    // ignore storage failures
  }
}

/* ------------------------------------------------------------------ */
/* Bookings                                                             */
/* ------------------------------------------------------------------ */

const bookingsKey = (userId: number) => `pc_demo_bookings_${userId}`;

export function loadBookingStatusOverrides(userId: number): Record<number, BookingStatus> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(bookingsKey(userId));
    return raw ? (JSON.parse(raw) as Record<number, BookingStatus>) : {};
  } catch {
    return {};
  }
}

export function saveBookingStatusOverrides(userId: number, map: Record<number, BookingStatus>) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(bookingsKey(userId), JSON.stringify(map));
  } catch {
    // ignore storage failures
  }
}

export function getDemoBookings(userId: number): DashboardBooking[] {
  const rand = seeded(userId * 104729 + 7);
  const todayDate = new Date();
  todayDate.setHours(0, 0, 0, 0);

  const bookings: DashboardBooking[] = [];
  let id = 1;

  // Generate bookings across the last 3 months and the next 4 months.
  for (let m = -3; m <= 4; m++) {
    const monthStart = new Date(todayDate.getFullYear(), todayDate.getMonth() + m, 1);
    const daysInMonth = new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 0).getDate();
    const count = m >= 0 ? 2 + Math.floor(rand() * 3) : 2 + Math.floor(rand() * 4);

    for (let i = 0; i < count; i++) {
      const day = 1 + Math.floor(rand() * daysInMonth);
      const date = new Date(monthStart.getFullYear(), monthStart.getMonth(), day);
      const iso = isoOf(date.getFullYear(), date.getMonth(), day);
      const isPast = date < todayDate;

      const totalAmount = (8 + Math.floor(rand() * 90)) * 1000;
      const paidRatio = isPast ? 0.5 + rand() * 0.5 : rand() * 0.4;
      const status: BookingStatus = isPast
        ? rand() < 0.12
          ? "Cancelled"
          : "Completed"
        : rand() < 0.4
          ? "Pending"
          : rand() < 0.7
            ? "Upcoming"
            : "Confirmed";

      bookings.push({
        id,
        ref: `BK-${String(1000 + id)}`,
        title: EVENT_TITLES[Math.floor(rand() * EVENT_TITLES.length)],
        clientName: CLIENT_NAMES[Math.floor(rand() * CLIENT_NAMES.length)],
        clientPhone: `9${String(100000000 + Math.floor(rand() * 899999999))}`,
        serviceType: SERVICE_LABELS[Math.floor(rand() * SERVICE_LABELS.length)],
        eventDate: iso,
        dayPart: rand() < 0.55 ? "Full Day" : rand() < 0.8 ? "First Half" : "Second Half",
        status,
        totalAmount,
        paidAmount: Math.min(totalAmount, Math.round(totalAmount * paidRatio)),
        location: LOCATIONS[Math.floor(rand() * LOCATIONS.length)],
        notes: rand() < 0.4 ? "Call 30 minutes before the shoot." : "",
      });
      id += 1;
    }
  }

  const overrides = loadBookingStatusOverrides(userId);
  return bookings.map((b) => (overrides[b.id] ? { ...b, status: overrides[b.id] } : b));
}

/* ------------------------------------------------------------------ */
/* Portfolio                                                            */
/* ------------------------------------------------------------------ */

export function getPortfolioStats(userId: number): PortfolioStats {
  const rand = seeded(userId * 90001 + 3);
  return {
    profileViews: 120 + Math.floor(rand() * 4000),
    likes: 40 + Math.floor(rand() * 1600),
    saves: 10 + Math.floor(rand() * 420),
    posts: 8 + Math.floor(rand() * 12),
  };
}
