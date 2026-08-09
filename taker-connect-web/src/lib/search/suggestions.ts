import { allTakers, type SearchTaker } from "@/lib/data/takers";
import { searchPlaces } from "@/lib/data/post-offices";
import {
  SERVICE_LABELS,
  SERVICE_KEYWORDS,
  detectServiceTypes,
  canonicalPlaceLookup,
  placeTextMatches,
  searchQueryVariants,
} from "./search-lib";
import {
  HOME_CURRENT_LOCATION_HINT,
  HOME_DID_YOU_MEAN,
  HOME_NEARBY_ALTERNATIVE_SUBTITLE,
  HOME_RECENT_SEARCHES,
  HOME_SEARCH_THIS_PLACE,
  HOME_SEARCH_THIS_PLACE_SUBTITLE,
  HOME_SERVICE_SUGGESTION_SUBTITLE,
  HOME_TRENDING_SEARCHES,
  HOME_USE_CURRENT_LOCATION,
  interpolate,
} from "./copy";

export type SuggestionAction = "search" | "current_location";

export interface SearchSuggestion {
  title: string;
  subtitle: string;
  typeLabel: string;
  query: string;
  action?: SuggestionAction;
  displayQuery?: string;
}

const TRENDING_SEEDS: Array<{ title: string; query: string }> = [
  { title: "Destination wedding", query: "destination wedding" },
  { title: "Maternity shoot", query: "maternity" },
  { title: "Event coverage", query: "event" },
  { title: "Corporate headshots", query: "corporate" },
  { title: "Pre-wedding photoshoot", query: "pre-wedding" },
  { title: "Candid wedding", query: "candid" },
];

const NEARBY_ALTERNATIVES: Array<{ title: string; query: string }> = [
  { title: "Mysuru", query: "Mysuru" },
  { title: "Navi Mumbai", query: "Navi Mumbai" },
  { title: "Coimbatore", query: "Coimbatore" },
  { title: "Goa", query: "Goa" },
  { title: "Surat", query: "Surat" },
  { title: "Amritsar", query: "Amritsar" },
];

const SERVICE_PHRASE_ORDER = [
  "pre-wedding",
  "drone",
  "wedding",
  "birthday",
  "video",
  "candid",
  "portrait",
  "events",
  "studio",
  "corporate",
  "maternity",
  "fashion",
  "destination",
  "editorial",
];

export function serviceSearchPhrase(serviceTypes: Set<string>): string {
  for (const key of SERVICE_PHRASE_ORDER) {
    if (serviceTypes.has(key)) return (SERVICE_LABELS[key] ?? key).toLowerCase();
  }
  return [...serviceTypes][0] ?? "service";
}

function countLabel(count: number): string {
  return `${count} creator${count === 1 ? "" : "s"}`;
}

function parseQueryLite(clean: string) {
  const lower = clean.toLowerCase();
  const serviceTypes = detectServiceTypes(lower);
  const prepMatch = /\b(?:at|in|near|around|from)\s+(.+)$/i.exec(clean);
  const suggestionLookupQuery = prepMatch
    ? canonicalPlaceLookup(prepMatch[1]!.trim())
    : serviceTypes.size === 0
      ? clean
      : "";
  return { serviceTypes, suggestionLookupQuery };
}

function groupByCity(takers: SearchTaker[]): Map<string, SearchTaker[]> {
  const groups = new Map<string, SearchTaker[]>();
  for (const taker of takers) {
    const key = taker.city.trim();
    if (!key) continue;
    const list = groups.get(key) ?? [];
    list.push(taker);
    groups.set(key, list);
  }
  return groups;
}

/**
 * Mirrors HomeFragment.buildSmartSearchSuggestions for the web's seeded data:
 * service / place / pincode / person suggestions, trending, nearby alternatives,
 * postal suggestions, "Did you mean" corrections, and a "Search this place" fallback.
 */
export function buildSearchSuggestions(
  query: string,
  recents: string[],
  source: SearchTaker[] = allTakers,
): SearchSuggestion[] {
  const trimmed = query.trim().replace(/\s+/g, " ");
  const seen = new Set<string>();
  const out: SearchSuggestion[] = [];

  const add = (
    type: string,
    title: string,
    subtitle: string,
    queryText: string,
    displayQuery?: string,
    action?: SuggestionAction,
  ) => {
    const cleanTitle = title.trim();
    const cleanQuery = queryText.trim();
    if (!cleanTitle || !cleanQuery) return;
    const normalizedType =
      type.toLowerCase() === "place" || type.toLowerCase() === "pincode" || type.toLowerCase() === "fix"
        ? "place"
        : type.toLowerCase();
    const normalizedTitle = cleanTitle.replace(/^Search this place:\s*/i, "").toLowerCase();
    const key = `${normalizedType}|${normalizedTitle || cleanQuery.toLowerCase()}|${action ?? ""}`;
    if (seen.has(key)) return;
    seen.add(key);
    out.push({
      title: cleanTitle,
      subtitle: subtitle.trim(),
      typeLabel: type,
      query: cleanQuery,
      displayQuery: (displayQuery ?? queryText).trim(),
      action,
    });
  };

  if (trimmed.length === 0) {
    add("Nearby", HOME_USE_CURRENT_LOCATION, HOME_CURRENT_LOCATION_HINT, "near me", "", "current_location");
    TRENDING_SEEDS.slice(0, 4).forEach((t) => add("Trending", t.title, HOME_TRENDING_SEARCHES, t.query));
    recents.slice(0, 4).forEach((r) => add("Recent", r, HOME_RECENT_SEARCHES, r));
    return out.slice(0, 8);
  }

  const parsed = parseQueryLite(trimmed);
  const trieQuery = parsed.suggestionLookupQuery || trimmed;
  const trieVariants = searchQueryVariants(trieQuery);
  const digits = trimmed.replace(/\D/g, "");
  const typedPlace = parsed.suggestionLookupQuery.length >= 2 ? parsed.suggestionLookupQuery : "";
  const explicitTypedPlace = typedPlace || (parsed.serviceTypes.size === 0 && trimmed.length >= 2 ? trimmed : "");

  if (explicitTypedPlace.length >= 4) {
    const canonical = canonicalPlaceLookup(explicitTypedPlace);
    if (canonical !== explicitTypedPlace) {
      const display =
        parsed.serviceTypes.size > 0
          ? `${serviceSearchPhrase(parsed.serviceTypes)} at ${canonical}`
          : canonical;
      add("Fix", interpolate(HOME_DID_YOU_MEAN, [canonical]), display, canonical, display);
    }
  }

  for (const [key, label] of Object.entries(SERVICE_LABELS)) {
    const labelLower = label.toLowerCase();
    const words = SERVICE_KEYWORDS[key] ?? [];
    const matches = trieVariants.some(
      (variant) => placeTextMatches(labelLower, variant) || words.some((w) => placeTextMatches(w, variant)),
    );
    if (matches) add("Service", label, HOME_SERVICE_SUGGESTION_SUBTITLE, labelLower, label);
  }

  const placeRows = source.filter((taker) =>
    [taker.city, taker.state, taker.pincode ?? ""]
      .filter(Boolean)
      .some((value) => trieVariants.some((variant) => placeTextMatches(value, variant))),
  );

  [...groupByCity(placeRows).entries()]
    .sort((a, b) => b[1].length - a[1].length)
    .slice(0, 3)
    .forEach(([city, takers]) => {
      const first = takers[0]!;
      add("Place", city, `${first.state} - ${countLabel(takers.length)}`, city);
    });

  if (digits.length >= 2) {
    const pincodeGroups = new Map<string, SearchTaker[]>();
    for (const taker of source) {
      const pincode = taker.pincode ?? "";
      if (!pincode.startsWith(digits) && !pincode.includes(digits)) continue;
      const list = pincodeGroups.get(pincode) ?? [];
      list.push(taker);
      pincodeGroups.set(pincode, list);
    }
    [...pincodeGroups.entries()]
      .sort((a, b) => {
        const aStarts = a[0].startsWith(digits) ? 0 : 1;
        const bStarts = b[0].startsWith(digits) ? 0 : 1;
        return aStarts !== bStarts ? aStarts - bStarts : a[0].localeCompare(b[0]);
      })
      .slice(0, 3)
      .forEach(([pincode, takers]) => {
        const first = takers[0]!;
        add("Pincode", pincode, `${first.city}, ${first.state} - ${countLabel(takers.length)}`, pincode);
      });
  }

  if (parsed.serviceTypes.size === 0) {
    const personVariants = searchQueryVariants(trimmed);
    source
      .filter((taker) => personVariants.some((variant) => taker.name.toLowerCase().includes(variant)))
      .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0) || a.name.localeCompare(b.name))
      .slice(0, 5)
      .forEach((taker) => {
        add("Person", taker.name, [taker.city, taker.state].filter(Boolean).join(", "), taker.name);
      });
  }

  searchPlaces(trieQuery).forEach((po) => {
    add("Place", po.city, po.state, po.city);
  });

  TRENDING_SEEDS.filter((t) => trieVariants.some((variant) => placeTextMatches(t.title, variant)))
    .slice(0, 3)
    .forEach((t) => add("Trending", t.title, HOME_TRENDING_SEARCHES, t.query));

  NEARBY_ALTERNATIVES.filter((alt) => trieVariants.some((variant) => placeTextMatches(alt.title, variant)))
    .slice(0, 3)
    .forEach((alt) => add("Nearby", alt.title, HOME_NEARBY_ALTERNATIVE_SUBTITLE, alt.query));

  if (explicitTypedPlace.length >= 2) {
    const canonical = canonicalPlaceLookup(explicitTypedPlace);
    const phrase = serviceSearchPhrase(parsed.serviceTypes);
    const display = parsed.serviceTypes.size > 0 ? `${phrase} at ${canonical}` : canonical;
    add(
      "Place",
      parsed.serviceTypes.size > 0
        ? `${capitalizeFirst(phrase)} near ${canonical}`
        : `${HOME_SEARCH_THIS_PLACE}: ${canonical}`,
      HOME_SEARCH_THIS_PLACE_SUBTITLE,
      canonical,
      display,
    );
  }

  return out.slice(0, 10);
}

/**
 * Mirrors HomeFragment.buildQueryForSuggestion: when a Place/Pincode suggestion is
 * picked while a service is already in the query, compose "<service> at <place>".
 */
export function applySuggestionQuery(currentQuery: string, suggestion: SearchSuggestion): string {
  if (suggestion.action === "current_location") return "near me";
  const picked = (suggestion.displayQuery || suggestion.query).trim();
  if (!picked) return picked;
  const serviceTypes = detectServiceTypes(currentQuery.toLowerCase());
  if (suggestion.typeLabel === "Place" || suggestion.typeLabel === "Pincode") {
    if (serviceTypes.size > 0) return `${serviceSearchPhrase(serviceTypes)} at ${picked}`;
    return picked;
  }
  return picked;
}

function capitalizeFirst(text: string): string {
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : text;
}
