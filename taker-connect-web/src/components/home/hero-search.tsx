"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

interface SearchTaker {
  name: string;
  city?: string;
  state?: string;
  service?: string | null;
}

interface Suggestion {
  type: string;
  title: string;
  subtitle?: string;
}

const serviceSuggestions: Suggestion[] = [
  { type: "Service", title: "Wedding", subtitle: "Filter creators by this service" },
  { type: "Service", title: "Portrait", subtitle: "Filter creators by this service" },
  { type: "Service", title: "Event", subtitle: "Filter creators by this service" },
  { type: "Service", title: "Studio", subtitle: "Filter creators by this service" },
  { type: "Service", title: "Corporate", subtitle: "Filter creators by this service" },
  { type: "Service", title: "Pre-wedding", subtitle: "Filter creators by this service" },
  { type: "Service", title: "Birthday", subtitle: "Filter creators by this service" },
];

const placeSuggestions: Suggestion[] = [
  { type: "Place", title: "Bengaluru, KA", subtitle: "We will expand nearby if there are no creators exactly here" },
  { type: "Place", title: "Mumbai, MH", subtitle: "We will expand nearby if there are no creators exactly here" },
  { type: "Place", title: "Pune, MH", subtitle: "We will expand nearby if there are no creators exactly here" },
  { type: "Place", title: "Jaipur, RJ", subtitle: "We will expand nearby if there are no creators exactly here" },
];

const trendingSearches: Suggestion[] = [
  { type: "Trending", title: "Destination wedding" },
  { type: "Trending", title: "Maternity shoot" },
  { type: "Trending", title: "Event coverage" },
  { type: "Trending", title: "Corporate headshots" },
];

const RECENT_KEY = "tc_web_recent_searches";

function readRecents(): string[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(window.localStorage.getItem(RECENT_KEY) ?? "[]")
      .map((s: string) => s.trim())
      .filter(Boolean)
      .slice(0, 6);
  } catch {
    return [];
  }
}

function saveRecent(query: string) {
  if (typeof window === "undefined") return;
  const next = [query.trim(), ...readRecents().filter((s) => s.toLowerCase() !== query.trim().toLowerCase())].slice(0, 6);
  try {
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
}

function TypeBadge({ label }: { label: string }) {
  return (
    <span className="inline-flex shrink-0 items-center justify-center rounded-md bg-brand-orange px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
      {label}
    </span>
  );
}

function SearchIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <circle cx="11" cy="11" r="7" />
      <path d="m21 21-4.35-4.35" strokeLinecap="round" />
    </svg>
  );
}

function LocationIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  );
}

export function HeroSearch({ takers = [] }: { takers?: SearchTaker[] }) {
  const router = useRouter();
  const [value, setValue] = React.useState("");
  const [open, setOpen] = React.useState(false);
  const [date, setDate] = React.useState("");
  const containerRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    function onPointerDown(event: MouseEvent | TouchEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  const query = value.trim().toLowerCase();
  const digits = query.replace(/\D/g, "");

  const go = (q: string) => {
    const clean = q.trim().replace(/\s+/g, " ");
    if (!clean) return;
    saveRecent(clean);
    const params = new URLSearchParams({ q: clean });
    if (date) params.set("date", date);
    router.push(`/search?${params.toString()}`);
    setOpen(false);
  };

  const suggestions: Suggestion[] = (() => {
    if (!query) {
      return [...trendingSearches, ...readRecents().map((s) => ({ type: "Recent", title: s }))];
    }

    const matchedServices = serviceSuggestions.filter((s) => s.title.toLowerCase().includes(query));
    const matchedPlaces = placeSuggestions.filter((s) => s.title.toLowerCase().includes(query));
    const matchedTakers: Suggestion[] = takers
      .filter((t) => t.name.toLowerCase().includes(query))
      .slice(0, 4)
      .map((t) => ({
        type: "Person",
        title: t.name,
        subtitle: [t.city, t.state, t.service ? `• ${t.service.split("·")[0]?.trim() ?? t.service}` : ""]
          .filter(Boolean)
          .join(" "),
      }));
    const matchedTrending = trendingSearches.filter((s) => s.title.toLowerCase().includes(query)).slice(0, 3);

    const rows: Suggestion[] = [
      ...matchedServices,
      ...matchedPlaces,
      ...matchedTakers,
      ...matchedTrending,
    ];

    if (digits.length >= 2) {
      rows.push({ type: "Pincode", title: digits, subtitle: "Search by pincode" });
    }

    if (matchedPlaces.length === 0 && query.length >= 2) {
      const canonical = query.replace(/\s+/g, " ").trim();
      rows.push({
        type: "Place",
        title: `Search this place: ${canonical}`,
        subtitle: "We will expand nearby if there are no creators exactly here",
      });
    }

    return rows.slice(0, 10);
  })();

  return (
    <div ref={containerRef} data-tour-id="tour-search" className="relative mt-8">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (value.trim()) go(value.trim());
        }}
      >
        <div className="flex flex-col gap-2 rounded-2xl border border-outline-variant bg-surface-0 p-2 shadow-card sm:flex-row sm:items-center sm:rounded-full dark:border-dark-surface-200 dark:bg-dark-surface-0">
          <label className="flex min-w-0 flex-1 items-center gap-3 px-3">
            <SearchIcon className="size-5 shrink-0 text-brand-orange" />
            <input
              type="search"
              value={value}
              onChange={(e) => {
                setValue(e.target.value);
                setOpen(true);
              }}
              onFocus={() => setOpen(true)}
              placeholder="Search any place, pincode, service or creator..."
              className="h-11 w-full bg-transparent text-sm text-foreground placeholder:text-surface-400 focus:outline-none"
              aria-label="Search photographers"
            />
          </label>
          <div className="hidden h-8 w-px bg-outline-variant dark:bg-dark-surface-200 sm:block" />
          <label className="flex items-center gap-2 px-3 text-sm text-surface-500 dark:text-dark-surface-600">
            <svg className="size-4 text-brand-orange" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <rect x="3" y="5" width="18" height="16" rx="2" />
              <path d="M8 3v4m8-4v4M3 10h18" strokeLinecap="round" />
            </svg>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="bg-transparent text-sm text-surface-500 focus:outline-none dark:text-dark-surface-600"
              aria-label="Event date"
            />
            {date && (
              <button
                type="button"
                onClick={() => setDate("")}
                className="rounded p-0.5 text-surface-400 hover:text-booked"
                aria-label="Clear date"
              >
                <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M18 6 6 18M6 6l12 12" strokeLinecap="round" />
                </svg>
              </button>
            )}
          </label>
          <Button type="submit" size="lg" variant="gradient" className="sm:h-[52px]">
            Search
          </Button>
        </div>
      </form>

      {open && suggestions.length > 0 && (
        <div className="absolute inset-x-0 top-full z-40 mt-2 overflow-hidden rounded-2xl border border-outline-variant bg-surface-0 shadow-card-hover animate-slide-up dark:border-dark-surface-200 dark:bg-dark-surface-0">
          <div className="max-h-[24rem] overflow-y-auto p-2">
            {suggestions.map((s) => (
              <button
                key={`${s.type}|${s.title}`}
                type="button"
                onClick={() => go(s.type === "Place" && s.title.startsWith("Search this place:") ? s.title.replace(/^Search this place:\s*/i, "") : s.title === "Use my current location" ? "near me" : s.title)}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-surface-100 dark:hover:bg-dark-surface-100"
              >
                <TypeBadge label={s.type} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-foreground">{s.title}</span>
                  {s.subtitle && (
                    <span className="block truncate text-xs text-surface-500 dark:text-dark-surface-600">{s.subtitle}</span>
                  )}
                </span>
              </button>
            ))}

            <button
              type="button"
              onClick={() => go("near me")}
              className="mt-1 flex w-full items-center gap-3 rounded-xl border-t border-outline-variant px-3 py-2.5 text-left transition-colors hover:bg-surface-100 dark:border-dark-surface-200 dark:hover:bg-dark-surface-100"
            >
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-orange-light text-brand-orange dark:bg-brand-orange-dark/20">
                <LocationIcon className="size-4" />
              </span>
              <span>
                <span className="block text-sm font-semibold text-foreground">Use my current location</span>
                <span className="block text-xs text-surface-500 dark:text-dark-surface-600">Show creators around you</span>
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
