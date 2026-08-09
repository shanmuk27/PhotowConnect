"use client";

import * as React from "react";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { cn } from "@/lib/utils";
import {
  DAY_PART_OPTIONS,
  dayPartLabel,
  isDayPartAvailable,
  type AvailabilitySlot,
} from "@/lib/data/taker-detail";

interface BookingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  takerName: string;
  services: string[];
  date: string;
  slot: AvailabilitySlot;
  processing: boolean;
  onConfirm: (service: string, dayPart: AvailabilitySlot["dayPart"], location: string, notes: string) => void;
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "";
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function BookingDialog({
  open,
  onOpenChange,
  takerName,
  services,
  date,
  slot,
  processing,
  onConfirm,
}: BookingDialogProps) {
  const [service, setService] = React.useState(services[0] ?? "");
  const [dayPart, setDayPart] = React.useState<AvailabilitySlot["dayPart"]>(slot?.dayPart ?? "Full Day");
  const [location, setLocation] = React.useState("");
  const [notes, setNotes] = React.useState("");

  const safeSlot: AvailabilitySlot = slot ?? { status: "Available", dayPart: "Full Day" };

  const confirm = () => {
    if (!service) return;
    onConfirm(service, dayPart, location.trim(), notes.trim());
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => !processing && onOpenChange(v)}
      title={`Book ${takerName}`}
      description={`${dayPartLabel(safeSlot.dayPart)} · ${formatDate(date)}`}
      footer={
        <>
          <Button variant="ghost" disabled={processing} onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button loading={processing} disabled={!service} onClick={confirm}>
            {processing ? "Updating..." : "Confirm Booking"}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-foreground">Service date</span>
          <p className="rounded-xl border border-outline-variant bg-surface-100 px-3 py-2.5 text-sm font-semibold text-foreground dark:border-dark-surface-300 dark:bg-dark-surface-100">
            {formatDate(date)}
          </p>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="booking-service" className="text-sm font-medium text-foreground">
            Booking service
          </label>
          <select
            id="booking-service"
            value={service}
            disabled={processing}
            onChange={(e) => setService(e.target.value)}
            className="h-10 w-full rounded-xl border border-outline-variant bg-surface-0 px-3 text-sm text-foreground transition-colors focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/25 focus:outline-none dark:border-dark-surface-300 dark:bg-dark-surface-0"
          >
            {services.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-foreground">Booking duration</span>
          <div className="flex flex-wrap gap-2">
            {DAY_PART_OPTIONS.map((part) => {
              const allowed = isDayPartAvailable(safeSlot, part);
              return (
                <Chip
                  key={part}
                  variant="outline"
                  selected={dayPart === part}
                  disabled={!allowed || processing}
                  onClick={() => setDayPart(part)}
                  className={cn(!allowed && "opacity-40")}
                >
                  {dayPartLabel(part)}
                </Chip>
              );
            })}
          </div>
          {safeSlot.dayPart !== "Full Day" && (
            <p className="text-xs text-surface-500 dark:text-dark-surface-600">
              This date is available only for {dayPartLabel(safeSlot.dayPart).toLowerCase()}
            </p>
          )}
        </div>

        <Input
          label="Event Location (optional)"
          placeholder="Event location"
          value={location}
          disabled={processing}
          onChange={(e) => setLocation(e.target.value)}
        />

        <Textarea
          label="Notes"
          placeholder="Add notes or special requirements..."
          value={notes}
          disabled={processing}
          onChange={(e) => setNotes(e.target.value)}
        />
      </div>
    </Dialog>
  );
}
