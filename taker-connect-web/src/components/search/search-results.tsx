"use client";

import * as React from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { TakerCard, type TakerCardData } from "@/components/ui/taker-card";
import { Chip } from "@/components/ui/chip";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { useAuth } from "@/components/auth-provider";
import { allTakers } from "@/lib/data/takers";
import { cn } from "@/lib/utils";
import {
  RADIUS_OPTIONS,
  DEFAULT_RADIUS,
  MAX_RADIUS,
  MIN_RESULTS_BEFORE_STOP,
  TRUST_OPTIONS,
  SERVICE_LABELS,
  SERVICE_KEYWORDS,
  detectServiceTypes,
  detectLocation,
  matchesLocation,
  readRecentSearches,
  saveRecentSearch,
} from "@/lib/search/search-lib";
import {
  SEARCH_HINT,
  HOME_BROWSE_SEARCH_TITLE,
  HOME_FILTER_AVAILABLE_ONLY,
  HOME_DATE_FILTER,
  HOME_CLEAR_DATE_FILTER,
  HOME_SEARCH_RADIUS_BUTTON,
  HOME_SEARCH_RADIUS_TITLE,
  HOME_FILTER_TRUST,
  HOME_FILTER_RESPONDS_FAST,
  HOME_FILTER_RESPONDS_FAST_ON,
  HOME_SAVE_SEARCH_ALERT,
  HOME_SEARCH_ALERT_SAVED,
  HOME_SEARCH_NO_RESULTS_RADIUS,
  HOME_NEARBY_ALTERNATIVE_SUBTITLE,
  NO_TAKERS_FOUND,
  interpolate,
} from "@/lib/search/copy";
import {
  buildSearchSuggestions,
  applySuggestionQuery,
  type SearchSuggestion,
} from "@/lib/search/suggestions";

function formatRadiusLabel(km: number): string {
  if (km < 1) return "1 km";
  if (km < 10) return `${Math.ceil(km)} km`;
  if (km < 100) return `${Math.ceil(km / 5) * 5} km`;
  return `${Math.ceil(km / 25) * 25} km`;
}

function formatShortDate(dateStr: string) {
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("en", { weekday: "short", day: "numeric", month: "short" });
}

function trustRankOf(taker: TakerCardData): number {
  const badge = (taker.trustBadge ?? "").toLowerCase();
  if (badge.includes("pro")) return 3;
  if (badge.includes("trusted")) return 2;
  if (badge.includes("verified")) return 1;
  return 0;
}

function TypeBadge({ label }: { label: string }) {
  return (
    <span className="inline-flex shrink-0 items-center justify-center rounded-md bg-brand-orange px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
      {label}
    </span>
  );
}

function serviceChipLabel(serviceTypes: Set<string>): string {
  const [first] = [...serviceTypes];
  return first ? SERVICE_LABELS[first] ?? first : "Filter";
}

export function SearchResults() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const { isAuthenticated } = useAuth();

  const [query, setQuery] = React.useState(() => searchParams.get("q") ?? "");
  const [searching, setSearching] = React.useState(false);
  const [expandStatus, setExpandStatus] = React.useState("");
  const [radiusOpen, setRadiusOpen] = React.useState(false);
  const [trustOpen, setTrustOpen] = React.useState(false);
  const [compareOpen, setCompareOpen] = React.useState(false);
  const [suggestionsOpen, setSuggestionsOpen] = React.useState(false);
  const [activeIndex, setActiveIndex] = React.useState(-1);
  const [suggestionsNonce, setSuggestionsNonce] = React.useState(0);
  const popoverRef = React.useRef<HTMLDivElement>(null);
  const timeoutRef = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const expandStatusTimerRef = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const autoExpandedKeys = React.useRef<Set<string>>(new Set());

  const date = searchParams.get("date") ?? "";
  const trust = searchParams.get("trust") ?? "";
  const respondsFast = searchParams.get("respondsFast") === "1";
  const availableOnly = searchParams.get("availableOnly") === "1";
  const compareMode = searchParams.get("compare") === "1";
  const compareIds = React.useMemo(
    () => (searchParams.get("ids") ?? "").split(",").map(Number).filter(Boolean),
    [searchParams],
  );
  const serviceParam = searchParams.get("service") ?? "";
  const rawRadius = Number(searchParams.get("radius"));
  const radius = Number.isFinite(rawRadius) && rawRadius > 0 ? Math.min(rawRadius, MAX_RADIUS) : DEFAULT_RADIUS;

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

  React.useEffect(() => {
    return () => {
      if (timeoutRef.current !== undefined) clearTimeout(timeoutRef.current);
      if (expandStatusTimerRef.current !== undefined) clearTimeout(expandStatusTimerRef.current);
    };
  }, []);

  const updateParams = React.useCallback(
    (overrides: Record<string, string | number | boolean | null>) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(overrides)) {
        if (value === null || value === "" || value === false) next.delete(key);
        else next.set(key, String(value));
      }
      const qs = next.toString();
      router.replace(qs ? `/search?${qs}` : "/search", { scroll: false });
    },
    [router, searchParams],
  );

  const apply = React.useCallback(
    (patch: Record<string, string | number | boolean | null>, message?: string) => {
      if (message) setExpandStatus(message);
      setSearching(true);
      if (timeoutRef.current !== undefined) clearTimeout(timeoutRef.current);
      timeoutRef.current = setTimeout(() => setSearching(false), 500);
      if (message) {
        if (expandStatusTimerRef.current !== undefined) clearTimeout(expandStatusTimerRef.current);
        expandStatusTimerRef.current = setTimeout(() => setExpandStatus(""), 1500);
      }
      updateParams(patch);
    },
    [updateParams],
  );

  const parsed = React.useMemo(() => {
    const serviceTypes = detectServiceTypes(query);
    if (serviceParam) serviceTypes.add(serviceParam);
    return { serviceTypes, location: detectLocation(query) };
  }, [query, serviceParam]);

  const { serviceTypes, location } = parsed;

  const recents = React.useMemo(() => {
    void suggestionsNonce;
    return readRecentSearches();
  }, [suggestionsNonce]);

  const suggestions = React.useMemo(
    () => buildSearchSuggestions(query, recents),
    [query, recents],
  );

  const applySuggestion = (suggestion: SearchSuggestion) => {
    const q = applySuggestionQuery(query, suggestion);
    setSuggestionsOpen(false);
    setActiveIndex(-1);
    saveRecentSearch(q);
    setSuggestionsNonce((n) => n + 1);
    setQuery(q);
    updateParams({ q: q || null });
  };

  const onInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      setSuggestionsOpen(false);
      setActiveIndex(-1);
      return;
    }
    if (suggestionsOpen && suggestions.length > 0 && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      e.preventDefault();
      const delta = e.key === "ArrowDown" ? 1 : -1;
      let next = activeIndex + delta;
      if (next >= suggestions.length) next = -1;
      if (next < -1) next = suggestions.length - 1;
      setActiveIndex(next);
      return;
    }
    if (e.key === "Enter") {
      if (suggestionsOpen && activeIndex >= 0 && activeIndex < suggestions.length) {
        e.preventDefault();
        applySuggestion(suggestions[activeIndex]!);
        return;
      }
      submitQuery(e.currentTarget.value);
    }
  };

  const results = React.useMemo(() => {
    let list = allTakers.filter((taker) => {
      if (serviceTypes.size > 0 && !taker.offeredServices.some((s) => serviceTypes.has(s))) return false;
      if (trust) {
        const want = trustRankOf(taker);
        const expected = trust === "pro_verified" ? 3 : trust === "trusted" ? 2 : trust === "verified" ? 1 : 0;
        if (want !== expected) return false;
      }
      if (respondsFast && !taker.respondsFast) return false;
      if (date && availableOnly && !taker.available) return false;
      return true;
    });

    let fallback = false;
    let exactCount = 0;
    if (location && location !== "near me") {
      const inCity = list.filter((taker) => matchesLocation(taker, location));
      exactCount = inCity.length;
      if (inCity.length > 0) {
        list = inCity;
      } else {
        list = list.filter((taker) => taker.distanceKm <= radius);
        fallback = true;
      }
    } else {
      list = list.filter((taker) => taker.distanceKm <= radius);
    }

    const ranked = [...list].sort((a, b) => {
      if (location) {
        const dist = a.distanceKm - b.distanceKm;
        return dist !== 0 ? dist : (b.rating ?? 0) - (a.rating ?? 0);
      }
      const trustDiff = trustRankOf(b) - trustRankOf(a);
      return trustDiff !== 0 ? trustDiff : (b.rating ?? 0) - (a.rating ?? 0);
    });

    return { list: ranked, fallback, exactCount };
  }, [serviceTypes, trust, respondsFast, date, availableOnly, location, radius]);

  const nextRadius = RADIUS_OPTIONS.find((r) => r > radius) ?? null;

  const expandSearchRadius = React.useCallback(() => {
    if (!nextRadius) return;
    apply({ radius: nextRadius });
  }, [nextRadius, apply]);

  React.useEffect(() => {
    if (
      !location ||
      location === "near me" ||
      !results.fallback ||
      results.list.length >= MIN_RESULTS_BEFORE_STOP ||
      !nextRadius
    ) {
      return;
    }
    const key = `${location}|${radius}|${results.list.length}`;
    if (autoExpandedKeys.current.has(key)) return;
    autoExpandedKeys.current.add(key);
    apply(
      { radius: nextRadius },
      `Only ${results.list.length} creator(s) found within ${formatRadiusLabel(radius)}. Expanding search to ${formatRadiusLabel(nextRadius)}.`,
    );
  }, [location, radius, nextRadius, results, apply]);

  const serviceLabel = serviceTypes.size > 0 ? serviceChipLabel(serviceTypes) : null;

  const headerTitle = location
    ? location === "near me"
      ? "Results near you"
      : interpolate(HOME_BROWSE_SEARCH_TITLE, [location])
    : serviceLabel
      ? `${serviceLabel} creators`
      : "Find takers";

  const headerSubtitle = location
    ? `Showing ${results.list.length} creator${results.list.length === 1 ? "" : "s"} within ${formatRadiusLabel(radius)}, ranked by distance, rating, and popularity.`
    : serviceLabel
      ? `Showing ${results.list.length} creator${results.list.length === 1 ? "" : "s"} for this service. Search a place to limit results to ${formatRadiusLabel(radius)}.`
      : "Recommended feed from all creators, ranked by trust, rating, activity, and popularity.";

  const statusText = (() => {
    if (!location) return "";
    if (location === "near me") return "";
    if (expandStatus) return expandStatus;
    if (results.list.length === 0) {
      return interpolate(HOME_SEARCH_NO_RESULTS_RADIUS, [location, formatRadiusLabel(radius)]);
    }
    if (results.fallback) {
      return `No exact match in ${location}. Showing the closest available creators.`;
    }
    if (results.list.length < MIN_RESULTS_BEFORE_STOP && nextRadius) {
      return "Need more options? Expand the search area up to 100 km.";
    }
    return `Searching around ${location}. Showing results within about ${formatRadiusLabel(radius)}.`;
  })();

  const showExpandButton = Boolean(location && location !== "near me" && nextRadius);

  const nearby = React.useMemo(() => {
    if (!location || location === "near me") return [];
    if (!results.fallback && results.exactCount > 2) return [];
    const counts = new Map<string, { count: number; minDist: number }>();
    for (const taker of allTakers) {
      if (matchesLocation(taker, location)) continue;
      const entry = counts.get(taker.city) ?? { count: 0, minDist: Infinity };
      entry.count += 1;
      entry.minDist = Math.min(entry.minDist, taker.distanceKm);
      counts.set(taker.city, entry);
    }
    return [...counts.entries()]
      .map(([city, entry]) => ({ city, count: entry.count, minDist: entry.minDist }))
      .sort((a, b) => a.minDist - b.minDist)
      .slice(0, 5);
  }, [location, results]);

  const comparedTakers = allTakers.filter((taker) => compareIds.includes(taker.id));
  const trayText = (() => {
    if (comparedTakers.length === 0) {
      return "Tap creators to compare rating, trust, services, distance, and response speed.";
    }
    if (comparedTakers.length === 1) {
      return `Selected: ${comparedTakers[0]!.name}. Choose one more creator.`;
    }
    return `${comparedTakers.length} selected: ${comparedTakers.map((t) => t.name).join(", ")}`;
  })();

  const toggleCompare = (takerId: number) => {
    if (compareIds.includes(takerId)) {
      const next = compareIds.filter((id) => id !== takerId);
      updateParams({ ids: next.length ? next.join(",") : null });
      return;
    }
    if (compareIds.length >= 4) {
      toast({ title: "Compare limit", description: "You can compare up to 4 creators at once.", variant: "warning" });
      return;
    }
    const next = [...compareIds, takerId];
    updateParams({ ids: next.join(",") });
    if (next.length >= 2) setCompareOpen(true);
  };

  const clearCompare = () => {
    updateParams({ ids: null });
  };

  const saveAlert = () => {
    if (!isAuthenticated) {
      toast({ title: "Sign in required", description: "Please sign in to save search alerts.", variant: "info" });
      const current = searchParams.toString();
      router.push(`/login?from=${encodeURIComponent(current ? `${pathname}?${current}` : pathname)}`);
      return;
    }
    toast({
      title: "Search alert saved",
      description: HOME_SEARCH_ALERT_SAVED,
      variant: "success",
    });
  };

  const submitQuery = (value: string) => {
    const next = value.trim().replace(/\s+/g, " ");
    if (!next) {
      setQuery("");
      updateParams({ q: null });
      return;
    }
    saveRecentSearch(next);
    setSuggestionsNonce((n) => n + 1);
    setQuery(next);
    updateParams({ q: next });
  };

  const removeService = () => {
    const words = [...serviceTypes].flatMap((key) => SERVICE_KEYWORDS[key] ?? []).slice(0, 2);
    const next = words.reduce((acc, word) => acc.replace(new RegExp(word, "ig"), " "), query).replace(/\s+/g, " ").trim();
    setQuery(next);
    updateParams({ service: null, q: next || null });
  };

  const removePlace = () => {
    const next = query.replace(/\b(?:in|at|near|around|from)\s+[^a-z]*[a-z]+.*$/i, "").replace(/\s+/g, " ").trim();
    setQuery(next);
    updateParams({ q: next || null });
  };

  const searchParts = [
    ...(serviceTypes.size > 0
      ? [{ label: serviceChipLabel(serviceTypes), onClose: () => removeService() }]
      : []),
    ...(location && location !== "near me" ? [{ label: location, onClose: () => removePlace() }] : []),
  ];

  const trustLabel = TRUST_OPTIONS.find((o) => o.value === trust)?.label ?? HOME_FILTER_TRUST;

  return (
    <div ref={popoverRef} className="animate-fade-in">
      {/* Search bar */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <svg
            className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-surface-400 dark:text-dark-surface-500"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m21 21-4.35-4.35" strokeLinecap="round" />
          </svg>
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSuggestionsOpen(true);
              setActiveIndex(-1);
            }}
            onFocus={() => {
              setSuggestionsOpen(true);
              setActiveIndex(-1);
            }}
            onBlur={() => {
              setSuggestionsOpen(false);
              setActiveIndex(-1);
            }}
            onKeyDown={onInputKeyDown}
            placeholder={SEARCH_HINT}
            aria-label="Search any place, pincode, service or creator"
            className="h-12 w-full rounded-full border border-outline-variant bg-surface-0 pl-12 pr-4 text-sm font-medium text-foreground outline-none transition-colors placeholder:text-surface-400 focus:border-brand-orange dark:border-dark-surface-200 dark:bg-dark-surface-0 dark:placeholder:text-dark-surface-500"
          />

          {suggestionsOpen && suggestions.length > 0 && (
            <div
              onMouseDown={(e) => e.preventDefault()}
              className="absolute inset-x-0 top-full z-40 mt-2 overflow-hidden rounded-2xl border border-outline-variant bg-surface-0 shadow-card-hover animate-slide-up dark:border-dark-surface-200 dark:bg-dark-surface-0"
            >
              <div className="max-h-80 overflow-y-auto p-2">
                {suggestions.map((suggestion, index) => (
                  <button
                    key={`${suggestion.typeLabel}|${suggestion.title}|${index}`}
                    type="button"
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => applySuggestion(suggestion)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors",
                      index === activeIndex
                        ? "bg-surface-100 dark:bg-dark-surface-100"
                        : "hover:bg-surface-100 dark:hover:bg-dark-surface-100",
                    )}
                  >
                    <TypeBadge label={suggestion.typeLabel} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-foreground">{suggestion.title}</span>
                      {suggestion.subtitle && (
                        <span className="block truncate text-xs text-surface-500 dark:text-dark-surface-600">
                          {suggestion.subtitle}
                        </span>
                      )}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
        <Button onClick={() => submitQuery(query)}>Search</Button>
      </div>

      {/* Removable search parts */}
      {searchParts.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {searchParts.map((part) => (
            <span
              key={part.label}
              className="inline-flex items-center gap-1.5 rounded-full bg-brand-orange-light px-3 py-1.5 text-sm font-semibold text-brand-orange-dark dark:bg-brand-orange-dark/20 dark:text-brand-orange"
            >
              {part.label}
              <button
                type="button"
                aria-label={`Remove ${part.label}`}
                onClick={part.onClose}
                className="grid size-4 place-items-center rounded-full hover:bg-brand-orange/20"
              >
                <svg className="size-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden>
                  <path d="M18 6 6 18M6 6l12 12" strokeLinecap="round" />
                </svg>
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Browse header */}
      <div className="mb-6 mt-8">
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">{headerTitle}</h1>
        <p className="mt-1 text-sm text-surface-500 dark:text-dark-surface-600">{headerSubtitle}</p>
      </div>

      {/* Filter chips */}
      <div className="scrollbar-none mb-6 flex gap-2 overflow-x-auto pb-1">
        {/* Date */}
        <Chip
          variant={date ? "tonal" : "outline"}
          onClick={() => (document.getElementById("search-date-input") as HTMLInputElement | null)?.showPicker()}
        >
          <svg className="size-4 text-brand-orange" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <rect x="3" y="5" width="18" height="16" rx="2" />
            <path d="M8 3v4m8-4v4M3 10h18" strokeLinecap="round" />
          </svg>
          {date ? formatShortDate(date) : HOME_DATE_FILTER}
        </Chip>
        {date && (
          <Chip variant="outline" onClick={() => apply({ date: null, availableOnly: null })}>
            {HOME_CLEAR_DATE_FILTER}
          </Chip>
        )}
        <input
          id="search-date-input"
          type="date"
          min={new Date().toISOString().slice(0, 10)}
          value={date}
          onChange={(e) => apply({ date: e.target.value || null })}
          className="sr-only"
          tabIndex={-1}
          aria-hidden
        />

        {/* Radius (only for location searches) */}
        {location && (
          <Chip variant="outline" onClick={() => setRadiusOpen((v) => !v)}>
            <svg className="size-4 text-brand-orange" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <circle cx="12" cy="12" r="9" />
              <circle cx="12" cy="12" r="4" />
              <path d="M12 3v3m0 12v3M3 12h3m12 0h3" strokeLinecap="round" />
            </svg>
            {interpolate(HOME_SEARCH_RADIUS_BUTTON, [formatRadiusLabel(radius)])}
          </Chip>
        )}

        {/* Trust */}
        <Chip variant={trust ? "tonal" : "outline"} onClick={() => setTrustOpen((v) => !v)}>
          <svg className="size-4 text-brand-orange" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <path d="M12 3 15 9l6.5.9-4.7 4.6 1.1 6.5L12 17.8l-5.9 3.2 1.1-6.5L2.5 9.9 9 9l3-6Z" strokeLinejoin="round" />
          </svg>
          {trustLabel}
        </Chip>

        {/* Responds fast */}
        <Chip variant={respondsFast ? "tonal" : "outline"} onClick={() => apply({ respondsFast: !respondsFast })}>
          <svg className="size-4 text-brand-orange" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <path d="M13 2 4.5 13.5H11l-1 8.5 8.5-11.5H12l1-8.5Z" strokeLinejoin="round" />
          </svg>
          {respondsFast ? HOME_FILTER_RESPONDS_FAST_ON : HOME_FILTER_RESPONDS_FAST}
        </Chip>

        {/* Available only (visible when a date is picked) */}
        {date && (
          <Chip variant={availableOnly ? "tonal" : "outline"} onClick={() => apply({ availableOnly: !availableOnly })}>
            <svg className="size-4 text-brand-orange" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <circle cx="12" cy="12" r="9" />
              <path d="m8.5 12 2.5 2.5 5-5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {HOME_FILTER_AVAILABLE_ONLY}
          </Chip>
        )}

        {/* Compare */}
        <Chip variant={compareMode ? "tonal" : "outline"} onClick={() => updateParams({ compare: compareMode ? null : "1" })}>
          <svg className="size-4 text-brand-orange" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <path d="M8 3 4 7l4 4M4 7h16M16 21l4-4-4-4M20 17H4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {compareMode ? "Done comparing" : "Compare"}
        </Chip>

        {/* Save alert (visible for location or service searches) */}
        {(location || serviceTypes.size > 0) && (
          <Chip variant="outline" onClick={saveAlert}>
            <svg className="size-4 text-brand-orange" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {HOME_SAVE_SEARCH_ALERT}
          </Chip>
        )}
      </div>

      {/* Radius popover */}
      {radiusOpen && (
        <div className="absolute z-30 mt-1 w-56 rounded-2xl border border-outline-variant bg-surface-0 p-2 shadow-card-hover dark:border-dark-surface-200 dark:bg-dark-surface-0">
          <p className="px-3 pb-1 pt-2 text-xs font-bold uppercase tracking-widest text-surface-400">{HOME_SEARCH_RADIUS_TITLE}</p>
          {RADIUS_OPTIONS.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => {
                setRadiusOpen(false);
                apply({ radius: option });
              }}
              className={cn(
                "flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm font-semibold transition-colors",
                radius === option
                  ? "bg-brand-orange-light text-brand-orange-dark dark:bg-brand-orange-dark/20 dark:text-brand-orange"
                  : "text-foreground hover:bg-surface-100 dark:hover:bg-dark-surface-100",
              )}
            >
              {formatRadiusLabel(option)}
              {radius === option && (
                <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
                  <path d="m5 13 4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </button>
          ))}
        </div>
      )}

      {/* Trust popover */}
      {trustOpen && (
        <div className="absolute z-30 mt-1 w-60 rounded-2xl border border-outline-variant bg-surface-0 p-2 shadow-card-hover dark:border-dark-surface-200 dark:bg-dark-surface-0">
          <p className="px-3 pb-1 pt-2 text-xs font-bold uppercase tracking-widest text-surface-400">{HOME_FILTER_TRUST}</p>
          {TRUST_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => {
                setTrustOpen(false);
                apply({ trust: option.value || null });
              }}
              className={cn(
                "flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm font-semibold transition-colors",
                trust === option.value
                  ? "bg-brand-orange-light text-brand-orange-dark dark:bg-brand-orange-dark/20 dark:text-brand-orange"
                  : "text-foreground hover:bg-surface-100 dark:hover:bg-dark-surface-100",
              )}
            >
              {option.label}
              {trust === option.value && (
                <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
                  <path d="m5 13 4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </button>
          ))}
        </div>
      )}

      {/* Search status pill */}
      {statusText && (
        <div className="mb-5 flex flex-wrap items-center gap-3 rounded-2xl bg-surface-100 px-4 py-3 dark:bg-dark-surface-100">
          <p className="min-w-0 flex-1 text-sm font-medium text-surface-600 dark:text-dark-surface-500">{statusText}</p>
          {showExpandButton && (
            <button
              type="button"
              onClick={expandSearchRadius}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-brand-orange-light px-4 py-2 text-sm font-bold text-brand-orange-dark transition-colors hover:bg-brand-orange hover:text-white dark:bg-brand-orange-dark/20 dark:text-brand-orange"
            >
              <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                <circle cx="12" cy="12" r="9" />
                <circle cx="12" cy="12" r="4" />
                <path d="M12 3v3m0 12v3M3 12h3m12 0h3" strokeLinecap="round" />
              </svg>
              Expand to {formatRadiusLabel(nextRadius!)}
            </button>
          )}
        </div>
      )}

      {/* Nearby alternatives */}
      {nearby.length > 0 && (
        <div className="mb-5">
          <p className="mb-2 text-xs font-bold uppercase tracking-widest text-surface-400">{HOME_NEARBY_ALTERNATIVE_SUBTITLE}</p>
          <div className="flex flex-wrap gap-2">
            {nearby.map((alt) => (
              <Chip
                key={alt.city}
                variant="outline"
                onClick={() => {
                  saveRecentSearch(alt.city);
                  setQuery(alt.city);
                  updateParams({ q: alt.city });
                }}
              >
                {alt.city} • {formatRadiusLabel(alt.minDist)} • {alt.count}
              </Chip>
            ))}
          </div>
        </div>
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
      ) : results.list.length > 0 ? (
        <>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {results.list.map((taker) => (
              <TakerCard
                key={taker.id}
                taker={{
                  ...taker,
                  availableOnDate: date ? formatShortDate(date) : taker.availableOnDate,
                }}
                href={`/taker/${taker.id}`}
                compareMode={compareMode || compareIds.length > 0}
                compareSelected={compareIds.includes(taker.id)}
                onCompareToggle={() => toggleCompare(taker.id)}
              />
            ))}
          </div>
        </>
      ) : location ? (
        <div className="rounded-3xl border border-dashed border-outline-variant bg-surface-0 px-6 py-12 text-center dark:border-dark-surface-300 dark:bg-dark-surface-0">
          <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-brand-orange-light dark:bg-brand-orange-dark/20">
            <svg className="size-7 text-brand-orange" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
              <circle cx="11" cy="11" r="7" />
              <path d="m21 21-4.35-4.35" strokeLinecap="round" />
            </svg>
          </div>
          <p className="mt-4 text-lg font-bold text-foreground">No creators found</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-surface-500 dark:text-dark-surface-600">
            Try a nearby place or another service.
          </p>
        </div>
      ) : (
        <div className="rounded-3xl border border-dashed border-outline-variant bg-surface-0 px-6 py-14 text-center dark:border-dark-surface-300 dark:bg-dark-surface-0">
          <div className="mx-auto flex size-20 items-center justify-center rounded-full bg-brand-orange-light dark:bg-brand-orange-dark/20">
            <svg className="size-9 text-brand-orange" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
              <circle cx="11" cy="11" r="7" />
              <path d="m21 21-4.35-4.35" strokeLinecap="round" />
            </svg>
          </div>
          <p className="mt-5 text-xl font-bold text-foreground">{NO_TAKERS_FOUND.split("\n")[0]}</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-surface-500 dark:text-dark-surface-600">
            {NO_TAKERS_FOUND.split("\n")[1]}
          </p>
        </div>
      )}

      {/* Compare tray */}
      {(compareMode || comparedTakers.length > 0) && (
        <div className="fixed bottom-4 left-1/2 z-40 w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 rounded-2xl border border-outline-variant bg-surface-0/95 px-5 py-3 shadow-card-hover backdrop-blur dark:border-dark-surface-200 dark:bg-dark-surface-0/95">
          <div className="flex items-center gap-3">
            <p className="min-w-0 flex-1 truncate text-sm font-semibold text-surface-500 dark:text-dark-surface-600">
              {trayText}
            </p>
            {comparedTakers.length > 0 && (
              <>
                <Button variant="ghost" size="sm" onClick={clearCompare}>
                  Clear compare
                </Button>
                <Button size="sm" onClick={() => setCompareOpen(true)} disabled={comparedTakers.length < 2}>
                  Compare
                </Button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Compare dialog */}
      <Dialog
        open={compareOpen}
        onOpenChange={setCompareOpen}
        title="Compare creators"
        footer={
          comparedTakers.length > 0 ? (
            <Button variant="outline" onClick={clearCompare}>
              Clear compare
            </Button>
          ) : undefined
        }
      >
        <div className="space-y-4">
          {comparedTakers.length === 0 && (
            <p className="text-sm text-surface-500 dark:text-dark-surface-600">
              Tap creators to compare rating, trust, services, distance, and response speed.
            </p>
          )}
          {comparedTakers.map((taker) => {
            const services = taker.offeredServices.slice(0, 3).map((s) => SERVICE_LABELS[s] ?? s).join(", ");
            const details = [
              taker.trustBadge,
              `${formatRadiusLabel(taker.distanceKm)} away`,
              taker.respondsFast ? "Responds fast" : null,
              (taker.rating ?? 0) > 0 ? `${(taker.rating ?? 0).toFixed(1)} rating` : null,
              services || null,
            ]
              .filter(Boolean)
              .join(" | ");
            return (
              <div key={taker.id} className="rounded-2xl border border-outline-variant bg-surface-0 p-4 dark:border-dark-surface-200 dark:bg-dark-surface-0">
                <p className="font-bold text-foreground">{taker.name}</p>
                <p className="mt-0.5 text-sm text-surface-500 dark:text-dark-surface-600">{details}</p>
              </div>
            );
          })}
        </div>
      </Dialog>
    </div>
  );
}
