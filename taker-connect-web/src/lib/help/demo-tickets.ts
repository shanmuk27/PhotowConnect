/**
 * Demo-only help ticket store, mirroring HelpSupportActivity.kt
 * (HelpTicketDao -> localStorage). Tickets persist per user identity.
 */

export interface HelpTicket {
  id: number;
  message: string;
  createdAt: string;
}

const ticketsKey = (userId: number) => `pc_help_tickets_${userId}`;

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

export function getHelpTickets(userId: number): HelpTicket[] {
  return readJson<HelpTicket[]>(ticketsKey(userId)) ?? [];
}

export function submitHelpTicket(userId: number, message: string): HelpTicket {
  const tickets = getHelpTickets(userId);
  const ticket: HelpTicket = {
    id: Date.now(),
    message,
    createdAt: new Date().toISOString(),
  };
  writeJson(ticketsKey(userId), [ticket, ...tickets].slice(0, 50));
  return ticket;
}
