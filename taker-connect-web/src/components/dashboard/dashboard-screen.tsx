"use client";

import * as React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { useAuth } from "@/components/auth-provider";
import { AvailabilityCalendar } from "@/components/dashboard/availability-calendar";
import { BookingsSection } from "@/components/dashboard/bookings-section";
import { AnalyticsSection } from "@/components/dashboard/analytics-section";
import { loadDemoProfile } from "@/lib/profile/demo-profile";
import * as C from "@/lib/dashboard/copy";
import {
  formatMoneyCompact,
  getDemoBookings,
  getPortfolioStats,
  loadBookingStatusOverrides,
  saveBookingStatusOverrides,
  type BookingStatus,
  type DashboardBooking,
} from "@/lib/dashboard/demo-dashboard";

export function TakerDashboardScreen() {
  const { user, isAuthenticated } = useAuth();

  const [bookings, setBookings] = React.useState<DashboardBooking[]>(() =>
    user ? getDemoBookings(user.id) : [],
  );

  if (!user || !isAuthenticated) {
    return (
      <div className="mx-auto flex w-full max-w-md flex-col items-center gap-4 px-4 py-20 text-center">
        <Avatar size="xl" name={null} />
        <h1 className="text-2xl font-bold text-foreground">Taker dashboard</h1>
        <p className="text-sm text-surface-500 dark:text-dark-surface-600">
          Sign in to manage your calendar, events, budgets, and analytics.
        </p>
        <Button size="lg" asChild>
          <Link href="/login?from=%2Ftaker%2Fdashboard">Sign in</Link>
        </Button>
      </div>
    );
  }

  const profile = loadDemoProfile(user.id);
  const stats = getPortfolioStats(user.id);
  const isTaker = user.role === "taker";
  const firstName = (user.name ?? "there").trim().split(/\s+/)[0] ?? "there";

  const applyStatus = (id: number, status: BookingStatus) => {
    const map = loadBookingStatusOverrides(user.id);
    map[id] = status;
    saveBookingStatusOverrides(user.id, map);
    setBookings(getDemoBookings(user.id));
  };

  return (
    <div data-tour-id="tour-dashboard" className="mx-auto w-full max-w-3xl px-4 pt-6 pb-16 sm:px-0">
      {/* Hero header */}
      <div className="gradient-hero relative overflow-hidden rounded-3xl px-6 pt-5 pb-6 text-white">
        <div className="pointer-events-none absolute -top-16 -right-16 size-52 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-16 size-48 rounded-full bg-white/5 blur-2xl" />
        <div className="relative flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-white/75">Taker dashboard</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight">
              {C.HELLO_USER.replace("{name}", firstName)}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <Badge tone={isTaker ? "navy" : "neutral"}>{isTaker ? "Creator" : "Client"}</Badge>
              {profile.verificationStatus === "approved" ? (
                <Badge tone="success">Verified</Badge>
              ) : profile.verificationStatus === "pending" ? (
                <Badge tone="warning">Verification pending</Badge>
              ) : (
                <Badge tone="danger">Verification required</Badge>
              )}
            </div>
          </div>
          <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-white/10 backdrop-blur-sm">
            <Avatar size="md" name={user.name} src={profile.avatarDataUrl ?? undefined} />
          </span>
        </div>

        {/* Portfolio performance */}
        <div className="relative mt-5 grid grid-cols-4 gap-2">
          <Stat label={C.PORTFOLIO_PROFILE_VIEWS} value={formatMoneyCompact(stats.profileViews).replace("₹", "")} />
          <Stat label={C.PORTFOLIO_LIKES_RECEIVED} value={String(stats.likes)} />
          <Stat label={C.PORTFOLIO_SAVES} value={String(stats.saves)} />
          <Stat label={C.PORTFOLIO_POSTS} value={String(stats.posts)} />
        </div>
      </div>

      {/* Reminder */}
      <div className="mt-4 flex items-start gap-3 rounded-2xl border border-dashed border-outline-variant bg-surface-100/60 px-4 py-3 text-sm text-surface-500 dark:border-dark-surface-300 dark:bg-dark-surface-100/60 dark:text-dark-surface-600">
        <svg className="mt-0.5 size-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 8v4m0 4h.01" strokeLinecap="round" />
        </svg>
        <span className="leading-relaxed">{C.DASHBOARD_REMINDER}</span>
      </div>

      <div className="mt-5 grid gap-5">
        <AvailabilityCalendar userId={user.id} bookings={bookings} />
        <BookingsSection bookings={bookings} onStatusChange={applyStatus} />
        <AnalyticsSection bookings={bookings} />
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-white/10 px-2.5 py-2 text-center backdrop-blur-sm">
      <p className="text-base font-bold leading-none text-white">{value}</p>
      <p className="mt-1 text-[10px] font-semibold leading-tight text-white/70">{label}</p>
    </div>
  );
}
