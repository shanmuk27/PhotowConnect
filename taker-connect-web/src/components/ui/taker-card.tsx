import * as React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

export interface TakerCardData {
  id: number;
  name: string;
  rating?: number | null;
  location?: string | null;
  service?: string | null;
  imageUrl?: string | null;
  trustBadge?: string | null;
  available?: boolean;
  availabilityStatus?: "available" | "booked" | "unavailable";
  availableOnDate?: string | null;
  respondsFast?: boolean;
  serviceIcon?: string | null;
  featured?: boolean;
  matchReason?: string | null;
}

interface TakerCardProps extends Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href"> {
  taker: TakerCardData;
  href: string;
  compareMode?: boolean;
  compareSelected?: boolean;
  onCompareToggle?: () => void;
}

function StarIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
    </svg>
  );
}

function LocationIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path
        d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="10" r="3" />
    </svg>
  );
}

function HeartIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      aria-hidden
    >
      <path
        d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21.2l7.8-7.7 1-1.1a5.5 5.5 0 0 0 0-7.8Z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function fallbackServiceIcon(service: string | null | undefined): string {
  const s = (service ?? "").toLowerCase();
  if (s.includes("wedding")) return "💍";
  if (s.includes("pre-wedding") || s.includes("pre_wedding")) return "💕";
  if (s.includes("birthday")) return "🎂";
  if (s.includes("corporate")) return "💼";
  if (s.includes("studio")) return "🏢";
  if (s.includes("event")) return "🎉";
  if (s.includes("portrait")) return "📷";
  if (s.includes("maternity")) return "🤰";
  if (s.includes("drone")) return "🚁";
  if (s.includes("video")) return "🎥";
  return "📸";
}

export function TakerCard({
  taker,
  href,
  className,
  compareMode = false,
  compareSelected = false,
  onCompareToggle,
  ...props
}: TakerCardProps) {
  const rating = taker.rating ?? 0;
  const status = taker.availabilityStatus ?? (taker.available ? "available" : "unavailable");
  const hasDateFilter = Boolean(taker.availableOnDate);
  const isUnavailable = status !== "available";

  const availabilityBadge = () => {
    if (hasDateFilter) {
      const text =
        status === "available"
          ? `Available ${taker.availableOnDate}`
          : status === "booked"
            ? `Booked ${taker.availableOnDate}`
            : `Not available ${taker.availableOnDate}`;
      const fill =
        status === "available"
          ? "bg-available"
          : status === "booked"
            ? "bg-booked"
            : "bg-black/55";
      return (
        <span className={cn("absolute bottom-3 left-3 rounded-lg px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white", fill)}>
          {text}
        </span>
      );
    }
    return (
      <span
        className={cn(
          "absolute bottom-3 left-3 rounded-lg px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white",
          isUnavailable ? "bg-black/50" : "bg-brand-orange",
        )}
      >
        {isUnavailable ? "Unavailable" : "Available"}
      </span>
    );
  };

  const topLeftBadge = () => {
    if (compareMode) {
      return (
        <span className="absolute left-3 top-3 rounded-lg bg-brand-navy/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
          {compareSelected ? "Selected" : "Compare"}
        </span>
      );
    }
    if (taker.respondsFast) {
      return (
        <span className="absolute left-3 top-3 rounded-lg bg-brand-navy/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
          Responds fast
        </span>
      );
    }
    if (taker.featured) {
      return (
        <span className="absolute left-3 top-3 rounded-lg bg-black/40 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur-sm">
          Featured
        </span>
      );
    }
    return null;
  };

  const serviceLabel = (() => {
    const s = taker.service ?? "";
    const parts = s.split(/[·•,]/).map((p) => p.trim()).filter(Boolean);
    if (parts.length <= 1) return s;
    return `${parts[0]} +${parts.length - 1}`;
  })();

  return (
    <div className={cn("relative", className)}>
      <Link
        href={href}
        onClick={
          compareMode
            ? (event) => {
                event.preventDefault();
                onCompareToggle?.();
              }
            : undefined
        }
        aria-pressed={compareMode ? compareSelected : undefined}
        className={cn(
          "group block overflow-hidden rounded-3xl border bg-surface-0 shadow-card transition-all duration-300 hover:shadow-card-hover",
          compareSelected
            ? "border-brand-orange ring-2 ring-brand-orange/40"
            : "border-outline-variant dark:border-dark-surface-200 dark:bg-dark-surface-0",
        )}
        {...props}
      >
        {/* ── Full-bleed 4:3 image ── */}
        <div className="relative aspect-[4/3] overflow-hidden">
          {taker.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={taker.imageUrl}
              alt={taker.name}
              className={cn(
                "size-full object-cover transition-transform duration-500 group-hover:scale-[1.04]",
                isUnavailable && "grayscale-[70%] opacity-90",
              )}
            />
          ) : (
            <div className={cn("gradient-mesh flex size-full items-center justify-center", isUnavailable && "opacity-70")}>
              <svg className="size-16 text-white/40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden>
                <rect x="3" y="7" width="18" height="14" rx="3" />
                <path d="M8.5 7 10 4h4l1.5 3" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx="12" cy="13" r="3.5" />
              </svg>
            </div>
          )}

          {/* Navy gradient scrim */}
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-24"
            style={{ background: "linear-gradient(to top, #0f1c2e 0%, rgba(15,28,46,0) 100%)" }}
          />

          {/* Unavailable dim overlay + diagonal stripes */}
          {isUnavailable && (
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                backgroundColor: "rgba(15,28,46,0.55)",
                backgroundImage: "repeating-linear-gradient(45deg, rgba(255,255,255,0.05) 0 6px, transparent 6px 12px)",
              }}
            />
          )}

          {/* Top-left badge */}
          {topLeftBadge()}

          {/* Top-right glass rating pill */}
          {rating > 0 ? (
            <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-xl bg-[#cc0f1c2e] px-2.5 py-1 text-xs font-bold text-white backdrop-blur-sm">
              <StarIcon className="size-3.5 text-brand-orange" />
              {rating.toFixed(1)}
            </span>
          ) : (
            <span className="absolute right-3 top-3 rounded-xl bg-[#cc0f1c2e] px-2.5 py-1 text-xs font-bold uppercase text-white backdrop-blur-sm">
              New
            </span>
          )}

          {/* Bottom-left availability badge */}
          {availabilityBadge()}

          {/* Bottom-right favorite */}
          <span className="absolute bottom-3 right-3 flex size-9 items-center justify-center rounded-full bg-[#cc0f1c2e] text-brand-orange backdrop-blur-sm">
            <HeartIcon className="size-4" />
          </span>

          {/* Unavailable diagonal ribbon */}
          {isUnavailable && (
            <div className="pointer-events-none absolute left-0 top-0 size-full">
              <span className="absolute left-[-44px] top-8 w-44 rotate-[-16deg] bg-brand-navy/85 py-1.5 text-center text-[11px] font-bold uppercase tracking-wider text-white shadow-lg">
                {status === "booked" ? "Booked" : "Unavailable"}
              </span>
            </div>
          )}
        </div>

        {/* ── Info ── */}
        <div className="p-3.5">
          <div className="flex items-center gap-1.5">
            <h3 className="min-w-0 flex-1 truncate text-base font-bold text-foreground">{taker.name}</h3>
            <span className="text-lg leading-none" aria-hidden>
              {taker.serviceIcon ?? fallbackServiceIcon(taker.service)}
            </span>
          </div>

          {taker.trustBadge && (
            <Badge className="mt-2 rounded-full bg-brand-orange-light text-brand-orange-dark dark:bg-brand-orange-dark/20 dark:text-brand-orange">
              {taker.trustBadge}
            </Badge>
          )}

          {taker.location && (
            <p className="mt-1.5 flex items-center gap-1 text-xs text-surface-500 dark:text-dark-surface-600">
              <LocationIcon className="size-3.5 shrink-0 text-brand-orange" />
              <span className="truncate">{taker.location}</span>
            </p>
          )}

          {serviceLabel && (
            <p className="mt-1.5 truncate text-xs font-bold text-brand-orange">{serviceLabel}</p>
          )}

          {taker.matchReason && (
            <p className="mt-1.5 line-clamp-2 text-[11px] text-surface-500 dark:text-dark-surface-600">
              {taker.matchReason}
            </p>
          )}
        </div>
      </Link>

      {/* Compare label below card */}
      {compareMode && (
        <p className="mt-1.5 text-center text-[11px] font-semibold text-surface-500 dark:text-dark-surface-600">
          {compareSelected ? <span className="text-brand-orange">Selected</span> : "Tap to compare"}
        </p>
      )}
    </div>
  );
}
