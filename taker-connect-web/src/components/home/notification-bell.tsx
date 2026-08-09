"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import { useAuth } from "@/components/auth-provider";
import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  subscribeNotifications,
  canOpenEvent,
  type AppNotification,
} from "@/lib/notifications/demo-notifications";
import { useRealtimeNotifications, type RealtimeStatus } from "@/lib/notifications/realtime";
import * as C from "@/lib/notifications/copy";

function formatTime(createdAt: string): string {
  const parsed = new Date(createdAt);
  if (Number.isNaN(parsed.getTime())) return createdAt;
  const diffMs = Date.now() - parsed.getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours > 1 ? "s" : ""} ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  return parsed.toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

function statusDot(status: RealtimeStatus): { color: string; label: string } {
  switch (status) {
    case "live":
      return { color: "bg-emerald-500", label: "Live" };
    case "connecting":
      return { color: "bg-amber-400", label: "Connecting…" };
    case "reconnecting":
      return { color: "bg-amber-400", label: "Reconnecting…" };
    default:
      return { color: "bg-surface-400 dark:bg-dark-surface-600", label: "Offline" };
  }
}

export function NotificationBell({ className }: { className?: string }) {
  const router = useRouter();
  const { toast } = useToast();
  const { isAuthenticated, user } = useAuth();

  const viewer = React.useMemo(
    () => (isAuthenticated && user ? { role: user.role, id: user.id } : null),
    [isAuthenticated, user],
  );
  const { status } = useRealtimeNotifications(viewer);

  const [open, setOpen] = React.useState(false);
  const [version, setVersion] = React.useState(0);
  const [selected, setSelected] = React.useState<AppNotification | null>(null);
  const panelRef = React.useRef<HTMLDivElement>(null);

  const items = React.useMemo(() => (viewer ? getNotifications(viewer) : []), [viewer, version]); // eslint-disable-line react-hooks/exhaustive-deps
  const unreadCount = React.useMemo(() => items.filter((n) => !n.isRead).length, [items]);

  React.useEffect(() => {
    if (!viewer) return;
    return subscribeNotifications(() => setVersion((v) => v + 1));
  }, [viewer]);

  React.useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  const dot = statusDot(status);

  const handleToggle = () => {
    if (!viewer) {
      toast({ title: C.HOME_SIGN_IN_FOR_NOTIFICATIONS, variant: "default" });
      return;
    }
    setOpen((v) => !v);
  };

  const handleMarkAllRead = () => {
    if (!viewer) return;
    markAllNotificationsRead(viewer);
  };

  const handleTap = (note: AppNotification) => {
    if (!viewer) return;
    if (!note.isRead) markNotificationRead(viewer, note.id);
    setSelected(note);
    setOpen(false);
  };

  return (
    <div ref={panelRef} data-tour-id="tour-notifications" className={cn("relative", className)}>
      <button
        type="button"
        aria-label="Notifications"
        aria-expanded={open}
        onClick={handleToggle}
        className="relative grid size-10 place-items-center rounded-full border border-outline-variant bg-surface-0 text-surface-600 transition-colors hover:border-brand-orange hover:text-brand-orange dark:border-dark-surface-200 dark:bg-dark-surface-0 dark:text-dark-surface-600 dark:hover:border-brand-orange dark:hover:text-brand-orange"
      >
        <svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" strokeLinecap="round" />
        </svg>
        {unreadCount > 0 && (
          <span className="absolute right-0.5 top-0.5 grid min-w-4.5 place-items-center rounded-full bg-red-600 px-1 text-[9px] font-bold leading-4 text-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
        <span
          className={cn("absolute -bottom-0.5 -left-0.5 size-2.5 rounded-full border-2 border-surface-0 dark:border-dark-surface-0", dot.color)}
          title={`${C.NOTIFICATIONS_TITLE} · ${dot.label}`}
          aria-hidden
        />
      </button>

      {open && viewer && (
        <div className="absolute right-0 top-12 z-50 w-80 overflow-hidden rounded-2xl border border-outline-variant bg-surface-0 shadow-xl dark:border-dark-surface-200 dark:bg-dark-surface-0">
          <div className="flex items-center justify-between gap-2 px-5 py-4">
            <h3 className="text-lg font-bold text-foreground">{C.NOTIFICATIONS_TITLE}</h3>
            <div className="flex items-center gap-2">
              <span className="flex items-center gap-1 text-xs font-semibold text-surface-500 dark:text-dark-surface-600">
                <span className={cn("size-1.5 rounded-full", dot.color)} aria-hidden />
                {dot.label}
              </span>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  className="text-sm font-semibold text-brand-orange hover:underline"
                >
                  {C.NOTIFICATIONS_MARK_ALL_READ}
                </button>
              )}
            </div>
          </div>

          {unreadCount > 0 && (
            <span className="mx-5 mb-2 inline-flex w-fit items-center rounded-full bg-brand-orange-light px-2.5 py-1 text-xs font-semibold text-brand-orange dark:bg-brand-orange-dark/20">
              {C.NOTIFICATIONS_UNREAD_COUNT(unreadCount)}
            </span>
          )}

          <p className="px-5 pb-2 text-sm text-surface-500 dark:text-dark-surface-600">{C.NOTIFICATIONS_HINT}</p>

          <ul className="max-h-80 divide-y divide-outline-variant/60 overflow-y-auto border-t border-outline-variant/60 dark:divide-dark-surface-200 dark:border-dark-surface-200">
            {items.map((n) => (
              <li key={n.id}>
                <button
                  type="button"
                  onClick={() => handleTap(n)}
                  aria-label={n.isRead ? C.NOTIFICATION_READ(n.title) : C.NOTIFICATION_UNREAD(n.title)}
                  className={cn(
                    "flex w-full flex-col items-start gap-1 px-5 py-3 text-left transition-colors hover:bg-surface-100 dark:hover:bg-dark-surface-100",
                    n.isRead && "opacity-80",
                    !n.isRead && "bg-brand-orange-light/40 dark:bg-brand-orange-dark/10",
                  )}
                >
                  <span className="flex w-full items-start justify-between gap-3">
                    <span className="text-sm font-semibold text-foreground">{n.title}</span>
                    {!n.isRead && <span className="mt-1.5 size-2 shrink-0 rounded-full bg-brand-orange" />}
                  </span>
                  <span className="text-sm text-surface-500 dark:text-dark-surface-600">{n.message}</span>
                  <span className="text-xs text-surface-400 dark:text-dark-surface-500">{formatTime(n.createdAt)}</span>
                </button>
              </li>
            ))}
            {items.length === 0 && (
              <li className="px-5 py-8 text-center text-sm text-surface-500 dark:text-dark-surface-600">
                {C.NOTIFICATIONS_NONE}
              </li>
            )}
          </ul>
        </div>
      )}

      <Dialog
        open={selected !== null}
        onOpenChange={(next) => {
          if (!next) setSelected(null);
        }}
        title={selected?.title}
        footer={
          selected ? (
            <div className="flex w-full gap-2">
              {canOpenEvent(selected) && (
                <Button
                  type="button"
                  variant="tonal"
                  className="flex-1"
                  onClick={() => {
                    setSelected(null);
                    router.push("/events");
                  }}
                >
                  {C.VIEW_EVENT}
                </Button>
              )}
              <Button type="button" className="flex-1" onClick={() => setSelected(null)}>
                {C.CLOSE}
              </Button>
            </div>
          ) : undefined
        }
      >
        <p className="text-sm leading-relaxed text-foreground">{selected?.message}</p>
        <p className="mt-3 text-xs text-surface-400 dark:text-dark-surface-500">
          {selected ? formatTime(selected.createdAt) : ""}
        </p>
      </Dialog>
    </div>
  );
}
