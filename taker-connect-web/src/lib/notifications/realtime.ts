"use client";

/**
 * Demo realtime stream for the notification center milestone.
 *
 * The mobile app keeps a persistent WebSocket (WebSocketManager.kt) to
 * wss://takerconnect.dpdns.org/ws and dispatches booking / message / review
 * events. In this self-contained web demo there is no backend socket, so this
 * hook simulates that stream: it flips through the same states
 * (connecting -> live, with the occasional reconnect) and pushes new
 * AppNotification records into the demo store exactly like an incoming WS
 * frame would. The ReconnectingWebSocket client (src/lib/ws/client.ts) stays
 * available for wiring a real server later.
 */
import * as React from "react";
import { pushNotification, type NotificationViewer } from "./demo-notifications";
import { allTakers } from "@/lib/data/takers";

export type RealtimeStatus = "offline" | "connecting" | "live" | "reconnecting";

const CONNECT_DELAY_MS = 1_200;
const PUSH_INTERVAL_MS = 45_000;
const RECONNECT_EVERY = 3;
const RECONNECT_HOLD_MS = 1_800;

function takerPick(): { name: string; id: number } {
  const taker = allTakers[Math.floor(Math.random() * allTakers.length)];
  return { name: taker?.name ?? "Creator", id: taker?.id ?? 1 };
}

const SERVICES = ["Wedding", "Portrait", "Candid", "Cinematic", "Studio"];

function buildEvent(viewer: NotificationViewer, tick: number): {
  type: string;
  title: string;
  message: string;
  payload: { event_id?: number; booking_id?: number; taker_id?: number; taker_name?: string };
} {
  const taker = takerPick();
  const service = SERVICES[tick % SERVICES.length]!;
  if (viewer.role === "taker") {
    if (tick % 2 === 0) {
      return {
        type: "booking_request",
        title: "New booking request",
        message: `${taker.name} requested your ${service} session for next weekend.`,
        payload: { event_id: 1, booking_id: 1, taker_id: taker.id, taker_name: taker.name },
      };
    }
    return {
      type: "booking_status",
      title: "Booking confirmed",
      message: `A client confirmed the ${service} booking. Add it to your calendar.`,
      payload: { booking_id: 2 },
    };
  }
  if (tick % 3 === 0) {
    return {
      type: "message",
      title: `New message from ${taker.name}`,
      message: `${taker.name} replied to your booking enquiry for a ${service} shoot next week.`,
      payload: { taker_id: taker.id, taker_name: taker.name },
    };
  }
  if (tick % 3 === 1) {
    return {
      type: "booking_created",
      title: "Booking confirmed",
      message: `Your ${service} session with ${taker.name} is confirmed.`,
      payload: { booking_id: 1, taker_id: taker.id, taker_name: taker.name },
    };
  }
  return {
    type: "saved_creator_post",
    title: `New post from ${taker.name}`,
    message: "A saved creator shared a new gallery you might like.",
    payload: { taker_id: taker.id, taker_name: taker.name },
  };
}

export function useRealtimeNotifications(viewer: NotificationViewer | null): { status: RealtimeStatus } {
  const [status, setStatus] = React.useState<RealtimeStatus>("offline");

  React.useEffect(() => {
    if (!viewer) {
      const timer = window.setTimeout(() => setStatus("offline"), 0);
      return () => window.clearTimeout(timer);
    }

    const timers: number[] = [];
    const pushInterval = window.setInterval(() => {
      const note = buildEvent(viewer, Date.now());
      pushNotification(viewer, {
        id: Date.now(),
        type: note.type,
        title: note.title,
        message: note.message,
        payload: note.payload,
        isRead: false,
        createdAt: new Date().toISOString().replace(".000Z", ""),
      });
    }, PUSH_INTERVAL_MS);

    timers.push(window.setTimeout(() => setStatus("connecting"), 0));
    timers.push(window.setTimeout(() => setStatus("live"), CONNECT_DELAY_MS));

    const reconnectTimer = window.setInterval(() => {
      timers.push(window.setTimeout(() => setStatus("reconnecting"), 0));
      timers.push(window.setTimeout(() => setStatus("live"), RECONNECT_HOLD_MS));
    }, PUSH_INTERVAL_MS * RECONNECT_EVERY);

    return () => {
      window.clearInterval(pushInterval);
      window.clearInterval(reconnectTimer);
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [viewer]);

  return { status };
}
