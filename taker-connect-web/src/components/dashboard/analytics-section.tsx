"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import * as C from "@/lib/dashboard/copy";
import {
  formatMoney,
  formatMoneyCompact,
  monthKeyOf,
  todayIso,
  type DashboardBooking,
} from "@/lib/dashboard/demo-dashboard";

type Range = 3 | 6 | 12 | 999;

const RANGES: { key: Range; label: string }[] = [
  { key: 3, label: C.ANALYTICS_RANGE_3_MONTHS },
  { key: 6, label: C.ANALYTICS_RANGE_6_MONTHS },
  { key: 12, label: C.ANALYTICS_RANGE_THIS_YEAR },
  { key: 999, label: C.ANALYTICS_RANGE_ALL_TIME },
];

interface AnalyticsSectionProps {
  bookings: DashboardBooking[];
}

export function AnalyticsSection({ bookings }: AnalyticsSectionProps) {
  const [range, setRange] = React.useState<Range>(3);

  const today = todayIso();

  const filtered = React.useMemo(() => {
    if (range > 100) return bookings;
    const [y, m] = today.split("-").map(Number);
    const cutoff = new Date(y, m - 1 - range + 1, 1);
    const cutoffIso = `${cutoff.getFullYear()}-${String(cutoff.getMonth() + 1).padStart(2, "0")}-01`;
    return bookings.filter((b) => b.eventDate >= cutoffIso);
  }, [bookings, range, today]);

  const totalRevenue = filtered.reduce((sum, b) => sum + b.totalAmount, 0);
  const totalEvents = filtered.length;
  const upcomingRevenue = filtered.filter((b) => b.eventDate >= today).reduce((sum, b) => sum + b.totalAmount, 0);
  const realizedRevenue = filtered.filter((b) => b.eventDate < today).reduce((sum, b) => sum + b.totalAmount, 0);

  const chartMonths = React.useMemo(() => {
    if (range > 12 || filtered.length === 0) return [];
    const [y, m] = today.split("-").map(Number);
    const months: { key: string; label: string; revenue: number }[] = [];
    for (let i = range - 1; i >= 0; i--) {
      const d = new Date(y, m - 1 - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      months.push({
        key,
        label: d.toLocaleDateString("en-IN", { month: "short" }),
        revenue: filtered.filter((b) => monthKeyOf(b.eventDate) === key).reduce((s, b) => s + b.totalAmount, 0),
      });
    }
    return months;
  }, [filtered, range, today]);

  const maxRevenue = Math.max(1, ...chartMonths.map((m) => m.revenue));

  const serviceRows = React.useMemo(() => {
    const map = new Map<string, number>();
    for (const b of filtered) {
      map.set(b.serviceType, (map.get(b.serviceType) ?? 0) + b.totalAmount);
    }
    return [...map.entries()].filter(([, amount]) => amount > 0).sort((a, b) => b[1] - a[1]);
  }, [filtered]);

  const outstanding = React.useMemo(() => {
    return filtered
      .filter((b) => b.totalAmount > b.paidAmount)
      .sort((a, b) => b.totalAmount - b.paidAmount - (a.totalAmount - a.paidAmount));
  }, [filtered]);

  return (
    <Card id="analytics" className="scroll-mt-24 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-foreground">{C.ANALYTICS_TITLE}</h2>
          <p className="mt-0.5 text-sm text-surface-500 dark:text-dark-surface-600">
            {C.BOOKINGS_SUBHEADING_TAKER}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {RANGES.map((r) => (
            <button
              key={r.key}
              type="button"
              onClick={() => setRange(r.key)}
              className={cn(
                "rounded-full px-3 py-1.5 text-xs font-bold transition-colors",
                range === r.key
                  ? "bg-brand-navy text-white dark:bg-dark-surface-800 dark:text-dark-surface-800"
                  : "border border-outline-variant text-surface-500 hover:text-foreground dark:border-dark-surface-300 dark:text-dark-surface-600",
              )}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="mt-6 rounded-xl border border-dashed border-outline-variant py-10 text-center text-sm text-surface-500 dark:border-dark-surface-300 dark:text-dark-surface-600">
          {C.ANALYTICS_NO_DATA_AVAILABLE}
        </p>
      ) : (
        <>
          {/* KPIs */}
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div className="rounded-xl bg-surface-100/80 p-3 dark:bg-dark-surface-100/80">
              <p className="text-xs font-semibold text-surface-500 dark:text-dark-surface-600">{C.ANALYTICS_TOTAL_REVENUE}</p>
              <p className="mt-1 text-lg font-bold text-foreground">{formatMoneyCompact(totalRevenue)}</p>
            </div>
            <div className="rounded-xl bg-surface-100/80 p-3 dark:bg-dark-surface-100/80">
              <p className="text-xs font-semibold text-surface-500 dark:text-dark-surface-600">{C.ANALYTICS_TOTAL_EVENTS}</p>
              <p className="mt-1 text-lg font-bold text-foreground">{totalEvents}</p>
            </div>
            <div className="rounded-xl bg-available/10 p-3">
              <p className="text-xs font-semibold text-available">{C.ANALYTICS_UPCOMING_INCOME}</p>
              <p className="mt-1 text-lg font-bold text-available">{formatMoneyCompact(upcomingRevenue)}</p>
            </div>
            <div className="rounded-xl bg-brand-orange-light/70 p-3 dark:bg-brand-orange-dark/10">
              <p className="text-xs font-semibold text-brand-orange-dark dark:text-brand-orange">{C.ANALYTICS_REALIZED_INCOME}</p>
              <p className="mt-1 text-lg font-bold text-brand-orange-dark dark:text-brand-orange">{formatMoneyCompact(realizedRevenue)}</p>
            </div>
          </div>

          {/* Trend chart */}
          <div className="mt-5">
            <p className="text-sm font-bold text-foreground">{C.ANALYTICS_MONTHLY_REVENUE_TREND}</p>
            {chartMonths.length === 0 ? (
              <p className="mt-2 text-sm text-surface-500 dark:text-dark-surface-600">{C.ANALYTICS_CHART_UNAVAILABLE_ALL_TIME}</p>
            ) : (
              <div className="mt-3">
                <div className="flex h-36 items-end gap-1.5">
                  {chartMonths.map((m) => (
                    <div key={m.key} className="flex flex-1 flex-col items-center justify-end gap-1">
                      <span className="text-[9px] font-semibold text-surface-400">{formatMoneyCompact(m.revenue)}</span>
                      <div
                        className="w-full rounded-t-md bg-brand-orange transition-all duration-500"
                        style={{ height: `${Math.max(4, (m.revenue / maxRevenue) * 100)}%` }}
                      />
                    </div>
                  ))}
                </div>
                <div className="mt-1 flex gap-1.5">
                  {chartMonths.map((m) => (
                    <span key={m.key} className="flex-1 text-center text-[10px] font-semibold text-surface-400">
                      {m.label}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Status breakdown */}
          <div className="mt-5">
            <p className="text-sm font-bold text-foreground">{C.ANALYTICS_EVENT_STATUS_BREAKDOWN}</p>
            <div className="mt-2 divide-y divide-outline-variant dark:divide-dark-surface-200">
              <Row label={C.ANALYTICS_UPCOMING_EVENTS_COUNT.replace("{count}", String(filtered.filter((b) => b.eventDate >= today).length))} amount={upcomingRevenue} />
              <Row label={C.ANALYTICS_PAST_EVENTS_COUNT.replace("{count}", String(filtered.filter((b) => b.eventDate < today).length))} amount={realizedRevenue} />
            </div>
          </div>

          {/* Revenue by service */}
          <div className="mt-5">
            <p className="text-sm font-bold text-foreground">{C.ANALYTICS_REVENUE_BY_SERVICE}</p>
            {serviceRows.length === 0 ? (
              <p className="mt-2 text-sm text-surface-500 dark:text-dark-surface-600">{C.ANALYTICS_NO_DATA_AVAILABLE}</p>
            ) : (
              <div className="mt-2 divide-y divide-outline-variant dark:divide-dark-surface-200">
                {serviceRows.map(([service, amount]) => (
                  <div key={service} className="flex items-center justify-between py-3">
                    <span className="text-sm text-foreground">{service}</span>
                    <span className="text-sm font-bold text-foreground">{formatMoney(amount)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Outstanding balances */}
          <div className="mt-5">
            <p className="text-sm font-bold text-foreground">{C.ANALYTICS_OUTSTANDING_BALANCES}</p>
            {outstanding.length === 0 ? (
              <p className="mt-2 text-sm font-semibold text-available">{C.ANALYTICS_ALL_CAUGHT_UP}</p>
            ) : (
              <div className="mt-2 divide-y divide-outline-variant dark:divide-dark-surface-200">
                {outstanding.map((b) => {
                  const balance = b.totalAmount - b.paidAmount;
                  return (
                    <div key={b.id} className="flex items-center justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-foreground">
                          {b.clientName || C.ANALYTICS_UNKNOWN_CLIENT}
                        </p>
                        <p className="truncate text-xs text-surface-500 dark:text-dark-surface-600">
                          {b.title} ({b.eventDate})
                        </p>
                      </div>
                      <span className="shrink-0 text-sm font-bold text-booked">{formatMoney(balance)}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </Card>
  );
}

function Row({ label, amount }: { label: string; amount: number }) {
  return (
    <div className="flex items-center justify-between py-3">
      <span className="text-sm text-foreground">{label}</span>
      <span className="text-sm font-bold text-foreground">{formatMoney(amount)}</span>
    </div>
  );
}
