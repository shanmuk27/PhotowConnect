import type { TourRole } from "./steps";

const TOUR_VERSION = 5;
const STORAGE_PREFIX = "pc_tour_seen";

export type TourIdentity = string | number;

export function tourStorageKey(role: TourRole, identity: TourIdentity): string {
  return `${STORAGE_PREFIX}_${role}_v${TOUR_VERSION}_${identity}`;
}

export function getTourIdentity(isAuthenticated: boolean, userId?: string | number): TourIdentity {
  if (isAuthenticated && userId !== undefined) return String(userId);
  return "device";
}

export function hasSeenTour(role: TourRole, identity: TourIdentity): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(tourStorageKey(role, identity)) === "1";
  } catch {
    return false;
  }
}

export function markTourDone(role: TourRole, identity: TourIdentity): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(tourStorageKey(role, identity), "1");
  } catch {
    // ignore storage failures (private mode, quota, etc.)
  }
}
