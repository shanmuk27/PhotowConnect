"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Chip } from "@/components/ui/chip";
import { TakerCard, type TakerCardData } from "@/components/ui/taker-card";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { useCategoryFilters } from "@/components/home/category-filters";
import { initials } from "@/lib/utils";
import { cn } from "@/lib/utils";

const radiusOptions = [10, 25, 50, 75, 100];
const trustOptions = ["Any trust level", "Verified", "Trusted", "Pro verified"];

function formatShortDate(dateStr: string) {
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("en", { weekday: "short", day: "numeric", month: "short" });
}

export function BrowseSection({ takers }: { takers: TakerCardData[] }) {
  const router = useRouter();
  const { toast } = useToast();
  const { selected: selectedCategory } = useCategoryFilters();

  const [date, setDate] = React.useState("");
  const [radius, setRadius] = React.useState(25);
  const [availableOnly, setAvailableOnly] = React.useState(false);
  const [trust, setTrust] = React.useState("Any trust level");
  const [respondsFast, setRespondsFast] = React.useState(false);
  const [compareMode, setCompareMode] = React.useState(false);
  const [compareIds, setCompareIds] = React.useState<number[]>([]);
  const [searching, setSearching] = React.useState(false);

  const [radiusOpen, setRadiusOpen] = React.useState(false);
  const [trustOpen, setTrustOpen] = React.useState(false);
  const popoverRef = React.useRef<HTMLDivElement>(null);
  const timeoutRef = React.useRef<ReturnType<typeof setTimeout>>(undefined);

  React.useEffect(() => {
    function onPointerDown(event: MouseEvent | TouchEvent) {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setRadiusOpen(false);
        setTrustOpen(false);
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  React.useEffect(() => () => clearTimeout(timeoutRef.current), []);

  const runSearch = (update?: () => void) => {
    update?.();
    setSearching(true);
    clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => setSearching(false), 550);
  };

  const trustMatches = (t: TakerCardData) => {
    if (trust === "Any trust level") return true;
    const badge = (t.trustBadge ?? "").toLowerCase();
    if (trust === "Verified") return badge.includes("verified");
    if (trust === "Trusted") return badge.includes("trusted") || badge.includes("verified");
    if (trust === "Pro verified") return badge.includes("pro");
    return true;
  };

  const respondsFastMatches = (t: TakerCardData) => {
    if (!respondsFast) return true;
    return (t.matchReason ?? "").toLowerCase().includes("fast");
  };

  const visible = takers.filter((t) => {
    if (selectedCategory) {
      const matchesCategory = (t.service ?? "").toLowerCase().includes(selectedCategory.toLowerCase());
      if (!matchesCategory) return false;
    }
    if (availableOnly && !t.available) return false;
    if (!trustMatches(t)) return false;
    if (!respondsFastMatches(t)) return false;
    return true;
  });

  const toggleCompare = (id: number) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 4) {
        toast({ title: "Compare limit", description: "You can compare up to 4 creators at once.", variant: "warning" });
        return prev;
      }
      return [...prev, id];
    });
  };

  const saveAlert = () => {
    toast({
      title: "Search alert saved",
      description: "You will get a daily digest when new creators match.",
      variant: "success",
    });
  };

  const canExpand = visible.length <= 2 && radius < 100;
  const expandTo = Math.min(radius + 25, 100);

  const selectedTakers = takers.filter((t) => compareIds.includes(t.id));

  return (
    <div ref={popoverRef} className="relative">
      {/* Browse header (reacts to selected category, like mobile) */}
      <div className="mb-2">
        <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          {selectedCategory ? `${selectedCategory} creators` : "Browse all takers"}
        </h2>
        <p className="mt-1 text-sm text-surface-500 dark:text-dark-surface-600">
          {selectedCategory
            ? `Showing ${visible.length} creator${visible.length === 1 ? "" : "s"} for this service. Search a place to limit results to ${radius} km.`
            : "Ranked by trust, rating, activity, and popularity."}
        </p>
      </div>

      <div className="scrollbar-none mb-6 flex gap-2 overflow-x-auto pb-1">
        {/* Date filter */}
        <label
          className={cn(
            "inline-flex h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-4 text-sm font-semibold transition-all",
            date
              ? "border-brand-orange bg-brand-orange-light text-brand-orange-dark dark:bg-brand-orange-dark/25 dark:text-brand-orange"
              : "border-outline-variant bg-surface-0 text-surface-600 hover:border-brand-orange hover:text-brand-orange dark:border-dark-surface-200 dark:bg-dark-surface-0 dark:text-dark-surface-600",
          )}
        >
          <svg className="size-4 text-brand-orange" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <rect x="3" y="5" width="18" height="16" rx="2" />
            <path d="M8 3v4m8-4v4M3 10h18" strokeLinecap="round" />
          </svg>
          <input
            type="date"
            value={date}
            onChange={(e) => runSearch(() => setDate(e.target.value))}
            className="w-28 bg-transparent text-sm focus:outline-none"
            aria-label="Filter by date"
          />
          {date && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                runSearch(() => setDate(""));
              }}
              className="text-surface-400 hover:text-booked"
              aria-label="Clear date filter"
            >
              <svg className="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 6 6 18M6 6l12 12" strokeLinecap="round" />
              </svg>
            </button>
          )}
        </label>

        {/* Radius filter */}
        <div className="relative">
          <Chip
            variant={radius !== 25 ? "tonal" : "outline"}
            onClick={() => {
              setTrustOpen(false);
              setRadiusOpen((o) => !o);
            }}
          >
            <svg className="size-4 text-brand-orange" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <circle cx="12" cy="12" r="9" />
              <circle cx="12" cy="12" r="4" />
            </svg>
            Radius: {radius} km
          </Chip>
          {radiusOpen && (
            <div className="absolute left-0 top-full z-30 mt-2 w-48 rounded-2xl border border-outline-variant bg-surface-0 p-2 shadow-card-hover animate-slide-up dark:border-dark-surface-200 dark:bg-dark-surface-0">
              <p className="px-3 pb-1 pt-2 text-xs font-bold uppercase tracking-wider text-surface-400">Search radius</p>
              {radiusOptions.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => {
                    runSearch(() => setRadius(r));
                    setRadiusOpen(false);
                  }}
                  className={cn(
                    "flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm transition-colors hover:bg-surface-100 dark:hover:bg-dark-surface-100",
                    radius === r ? "font-bold text-brand-orange" : "text-foreground",
                  )}
                >
                  {r} km
                  {radius === r && (
                    <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden>
                      <path d="M20 6 9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Available only */}
        <Chip
          variant={availableOnly ? "tonal" : "outline"}
          selected={availableOnly}
          onClick={() => runSearch(() => setAvailableOnly((v) => !v))}
        >
          <span className={cn("size-2 rounded-full", availableOnly ? "bg-available" : "bg-surface-400")} />
          Available only
        </Chip>

        {/* Trust filter */}
        <div className="relative">
          <Chip
            variant={trust !== "Any trust level" ? "tonal" : "outline"}
            onClick={() => {
              setRadiusOpen(false);
              setTrustOpen((o) => !o);
            }}
          >
            <svg className="size-4 text-brand-orange" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <path d="M12 3 15 9l6.5.9-4.7 4.6 1.1 6.5L12 17.8l-5.9 3.2 1.1-6.5L2.5 9.9 9 9l3-6Z" strokeLinejoin="round" />
            </svg>
            {trust === "Any trust level" ? "Trust" : trust}
          </Chip>
          {trustOpen && (
            <div className="absolute left-0 top-full z-30 mt-2 w-52 rounded-2xl border border-outline-variant bg-surface-0 p-2 shadow-card-hover animate-slide-up dark:border-dark-surface-200 dark:bg-dark-surface-0">
              {trustOptions.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    runSearch(() => setTrust(t));
                    setTrustOpen(false);
                  }}
                  className={cn(
                    "flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm transition-colors hover:bg-surface-100 dark:hover:bg-dark-surface-100",
                    trust === t ? "font-bold text-brand-orange" : "text-foreground",
                  )}
                >
                  {t}
                  {trust === t && (
                    <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden>
                      <path d="M20 6 9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Responds fast */}
        <Chip
          variant={respondsFast ? "tonal" : "outline"}
          selected={respondsFast}
          onClick={() => runSearch(() => setRespondsFast((v) => !v))}
        >
          <svg className="size-4 text-brand-orange" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <path d="M13 2 4.5 13.5H11l-1 8.5 8.5-11.5H12l1-8.5Z" strokeLinejoin="round" />
          </svg>
          Responds fast
        </Chip>

        {/* Compare */}
        <Chip
          variant={compareMode ? "tonal" : "outline"}
          selected={compareMode}
          onClick={() => setCompareMode((v) => !v)}
        >
          <svg className="size-4 text-brand-orange" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <path d="M8 3 4 7l4 4M4 7h16M16 21l4-4-4-4M20 17H4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {compareMode ? "Done comparing" : "Compare"}
        </Chip>

        {/* Save alert */}
        <Chip variant="outline" onClick={saveAlert}>
          <svg className="size-4 text-brand-orange" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Save alert
        </Chip>
      </div>

      {/* Search status pill */}
      {(date || availableOnly || trust !== "Any trust level" || respondsFast || radius !== 25) && (
        <p className="mb-5 flex flex-wrap items-center gap-2 text-xs text-surface-500 dark:text-dark-surface-600">
          {date && (
            <span className="rounded-full bg-available/10 px-2.5 py-1 font-semibold text-available">
              Available {formatShortDate(date)}
            </span>
          )}
          {availableOnly && (
            <span className="rounded-full bg-available/10 px-2.5 py-1 font-semibold text-available">Available only</span>
          )}
          {trust !== "Any trust level" && (
            <span className="rounded-full bg-brand-orange-light px-2.5 py-1 font-semibold text-brand-orange-dark dark:bg-brand-orange-dark/20 dark:text-brand-orange">
              {trust}
            </span>
          )}
          {respondsFast && (
            <span className="rounded-full bg-pending/10 px-2.5 py-1 font-semibold text-pending">Fast replies</span>
          )}
          <span>
            Showing {visible.length} creator{visible.length === 1 ? "" : "s"} within {radius} km, ranked by trust,
            rating, and popularity.
          </span>
        </p>
      )}

      {/* Results */}
      {searching ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i}>
              <Skeleton className="aspect-[4/3] rounded-b-none rounded-t-3xl" />
              <Skeleton className="mt-3 h-4 w-2/3" />
              <Skeleton className="mt-2 h-3 w-1/2" />
            </div>
          ))}
        </div>
      ) : visible.length > 0 ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((taker) => (
            <TakerCard
              key={taker.id}
              taker={{
                ...taker,
                availableOnDate: date ? formatShortDate(date) : taker.availableOnDate,
              }}
              href={`/taker/${taker.id}`}
              compareMode={compareMode}
              compareSelected={compareIds.includes(taker.id)}
              onCompareToggle={() => toggleCompare(taker.id)}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-3xl border border-dashed border-outline-variant bg-surface-0 px-6 py-14 text-center dark:border-dark-surface-300 dark:bg-dark-surface-0">
          <div className="mx-auto flex size-20 items-center justify-center rounded-full bg-brand-orange-light dark:bg-brand-orange-dark/20">
            <svg className="size-9 text-brand-orange" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
              <circle cx="11" cy="11" r="7" />
              <path d="m21 21-4.35-4.35" strokeLinecap="round" />
            </svg>
          </div>
          <p className="mt-5 text-xl font-bold text-foreground">No creators found</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-surface-500 dark:text-dark-surface-600">
            No creators found within {radius} km. Try a nearby place or another service.
          </p>
          {canExpand && (
            <button
              type="button"
              onClick={() => runSearch(() => setRadius(expandTo))}
              className="mt-5 rounded-full border border-brand-orange px-5 py-2.5 text-sm font-bold text-brand-orange transition-colors hover:bg-brand-orange hover:text-white"
            >
              Expand to {expandTo} km
            </button>
          )}
        </div>
      )}

      {/* Nearby alternatives */}
      {!searching && visible.length > 0 && visible.length <= 2 && (
        <div className="mt-6 flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-surface-400">Nearby alternative</span>
          {takers.slice(0, 3).map((t) => (
            <a
              key={t.id}
              href={`/taker/${t.id}`}
              className="rounded-full border border-outline-variant bg-surface-0 px-3.5 py-1.5 text-xs font-semibold text-foreground transition-colors hover:border-brand-orange hover:text-brand-orange dark:border-dark-surface-200 dark:bg-dark-surface-0"
            >
              {t.name}
            </a>
          ))}
        </div>
      )}

      {/* Expand radius CTA */}
      {!searching && canExpand && visible.length > 0 && (
        <button
          type="button"
          onClick={() => runSearch(() => setRadius(expandTo))}
          className="mt-6 w-full rounded-2xl border border-dashed border-brand-orange/50 bg-brand-orange-light/40 px-6 py-4 text-sm font-bold text-brand-orange-dark transition-colors hover:bg-brand-orange-light dark:bg-brand-orange-dark/10 dark:text-brand-orange"
        >
          Need more options? Expand the search area to {expandTo} km
        </button>
      )}

      {/* Compare tray */}
      {compareMode && (
        <div className="pointer-events-none fixed inset-x-0 bottom-5 z-50 flex justify-center px-4">
          <div className="pointer-events-auto w-full max-w-xl overflow-hidden rounded-2xl border border-outline-variant bg-surface-0/95 shadow-card-hover backdrop-blur-md animate-slide-up dark:border-dark-surface-200 dark:bg-dark-surface-0/95">
            <div className="border-b border-outline-variant px-4 py-3 dark:border-dark-surface-200">
              <div className="flex items-center justify-between">
                <p className="text-sm font-bold text-foreground">Compare creators</p>
                <button
                  type="button"
                  onClick={() => setCompareIds([])}
                  className="text-xs font-semibold text-surface-400 hover:text-booked"
                >
                  Clear compare
                </button>
              </div>
              <p className="mt-0.5 text-xs text-surface-500 dark:text-dark-surface-600">
                {selectedTakers.length === 0
                  ? "Tap creators to compare rating, trust, services, distance, and response speed."
                  : `${selectedTakers.length} selected · up to 4 creators at once`}
              </p>
            </div>
            <div className="flex items-center gap-3 px-4 py-3">
              <div className="flex flex-1 gap-2 overflow-x-auto">
                {selectedTakers.length === 0 ? (
                  <span className="text-sm text-surface-400">No creators selected yet</span>
                ) : (
                  selectedTakers.map((t) => (
                    <span
                      key={t.id}
                      className="flex shrink-0 items-center gap-1.5 rounded-full border border-brand-orange bg-brand-orange-light/50 py-1 pl-1 pr-2.5 dark:bg-brand-orange-dark/20"
                    >
                      <span className="flex size-6 items-center justify-center rounded-full bg-brand-orange text-[10px] font-bold text-white">
                        {initials(t.name)}
                      </span>
                      <span className="max-w-24 truncate text-xs font-semibold text-foreground">{t.name}</span>
                      <button
                        type="button"
                        onClick={() => toggleCompare(t.id)}
                        className="text-surface-400 hover:text-booked"
                        aria-label={`Remove ${t.name}`}
                      >
                        <svg className="size-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                          <path d="M18 6 6 18M6 6l12 12" strokeLinecap="round" />
                        </svg>
                      </button>
                    </span>
                  ))
                )}
              </div>
              <button
                type="button"
                disabled={selectedTakers.length < 2}
                onClick={() => router.push(`/search?compare=${compareIds.join(",")}`)}
                className="shrink-0 rounded-full bg-brand-orange px-5 py-2.5 text-sm font-bold text-white transition-opacity disabled:cursor-not-allowed disabled:opacity-40"
              >
                Compare
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
