import { HOME_FILTER_TRUST_ANY, HOME_FILTER_TRUSTED } from "@/lib/search/copy";

export const RADIUS_OPTIONS = [10, 25, 50, 75, 100];
export const DEFAULT_RADIUS = 25;
export const MAX_RADIUS = 100;
export const MIN_RESULTS_BEFORE_STOP = 5;
export const RECENT_KEY = "tc_web_recent_searches";

export const TRUST_OPTIONS = [
  { value: "", label: HOME_FILTER_TRUST_ANY },
  { value: "verified", label: "Verified" },
  { value: "trusted", label: HOME_FILTER_TRUSTED },
  { value: "pro_verified", label: "Pro verified" },
];

export const SERVICE_LABELS: Record<string, string> = {
  wedding: "Wedding",
  portrait: "Portrait",
  events: "Event",
  studio: "Studio",
  corporate: "Corporate",
  "pre-wedding": "Pre-wedding",
  birthday: "Birthday",
  candid: "Candid",
  maternity: "Maternity",
  drone: "Drone",
  video: "Video",
  fashion: "Fashion",
  destination: "Destination",
  editorial: "Editorial",
};

export const SERVICE_KEYWORDS: Record<string, string[]> = {
  wedding: ["wedding"],
  portrait: ["portrait"],
  events: ["event", "events", "coverage"],
  studio: ["studio"],
  corporate: ["corporate"],
  "pre-wedding": ["pre-wedding", "pre wedding"],
  birthday: ["birthday"],
  candid: ["candid"],
  maternity: ["maternity"],
  drone: ["drone"],
  video: ["video", "videography"],
  fashion: ["fashion"],
  destination: ["destination"],
  editorial: ["editorial"],
};

export const KNOWN_CITIES: Record<string, string[]> = {
  Bengaluru: ["bengaluru", "bangalore"],
  Mumbai: ["mumbai", "bombay"],
  Pune: ["pune"],
  Jaipur: ["jaipur"],
  Delhi: ["delhi"],
  Chennai: ["chennai"],
  Kochi: ["kochi", "cochin", "ernakulam"],
  Hyderabad: ["hyderabad"],
  Chandigarh: ["chandigarh"],
};

const PLACE_ALIASES: Record<string, string> = {
  bangalore: "Bengaluru",
  bengaluru: "Bengaluru",
  bombay: "Mumbai",
  mumbai: "Mumbai",
  delhi: "Delhi",
  "new delhi": "Delhi",
  pune: "Pune",
  kolkata: "Kolkata",
  calcutta: "Kolkata",
  kochi: "Kochi",
  cochin: "Kochi",
  ernakulam: "Kochi",
  chennai: "Chennai",
  madras: "Chennai",
  hyderabad: "Hyderabad",
  secunderabad: "Secunderabad",
  jaipur: "Jaipur",
  chandigarh: "Chandigarh",
  ahmedabad: "Ahmedabad",
  lucknow: "Lucknow",
  guwahati: "Guwahati",
  bhopal: "Bhopal",
};

export function detectServiceTypes(query: string): Set<string> {
  const lower = query.toLowerCase();
  const found = new Set<string>();
  if (/(pre-?\s*wedding)/.test(lower)) found.add("pre-wedding");
  for (const [key, words] of Object.entries(SERVICE_KEYWORDS)) {
    if (found.has(key)) continue;
    if (words.some((word) => lower.includes(word))) found.add(key);
  }
  if (found.has("pre-wedding")) found.delete("wedding");
  return found;
}

export function detectLocation(query: string): string | null {
  const clean = query.trim().replace(/\s+/g, " ");
  const lower = clean.toLowerCase();
  if (lower === "near me") return "near me";
  const prep = /\b(?:in|at|near|around|from)\s+(.+)$/i.exec(clean);
  const candidate = prep?.[1]?.trim();
  if (candidate && candidate.length >= 2) {
    const city = Object.entries(KNOWN_CITIES).find(([, aliases]) =>
      aliases.some((alias) => candidate.toLowerCase().includes(alias)),
    )?.[0];
    return city ?? candidate;
  }
  const city = Object.entries(KNOWN_CITIES).find(([, aliases]) =>
    aliases.some((alias) => lower.includes(alias)),
  )?.[0];
  return city ?? null;
}

export function matchesLocation(
  taker: { city?: string | null; state?: string | null; pincode?: string | null; location?: string | null },
  location: string,
): boolean {
  const lower = location.toLowerCase();
  return [taker.city, taker.state, taker.pincode, taker.location]
    .filter(Boolean)
    .some((value) => value!.toLowerCase().includes(lower));
}

export function canonicalPlaceLookup(query: string): string {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return query.trim();
  return PLACE_ALIASES[normalized] ?? query.trim();
}

export function searchQueryVariants(query: string): string[] {
  const normalized = canonicalPlaceLookup(query).trim().toLowerCase();
  if (!normalized) return [];
  const variants = new Set([normalized]);
  for (const [alias, canonical] of Object.entries(PLACE_ALIASES)) {
    if (canonical.toLowerCase() === normalized) variants.add(alias);
  }
  return [...variants];
}

export function placeTextMatches(value: string, query: string): boolean {
  const cleanValue = value.trim().toLowerCase();
  const cleanQuery = query.trim().toLowerCase();
  if (!cleanValue || !cleanQuery) return false;
  return (
    cleanValue.startsWith(cleanQuery) ||
    cleanQuery.startsWith(cleanValue) ||
    cleanValue.includes(cleanQuery) ||
    cleanQuery.includes(cleanValue)
  );
}

export function readRecentSearches(): string[] {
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

export function saveRecentSearch(text: string) {
  if (typeof window === "undefined") return;
  const clean = text.trim();
  if (clean.length < 2) return;
  try {
    const next = [
      clean,
      ...readRecentSearches().filter((s) => s.toLowerCase() !== clean.toLowerCase()),
    ].slice(0, 6);
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
}
