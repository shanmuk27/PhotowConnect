/**
 * Verbatim search-related strings from the Android app's res/values/strings.xml.
 * Placeholders use Android printf-style %1$s / %2$s; use interpolate() to fill them.
 */

export const SEARCH_HINT = "Search any place, pincode, service or creator...";

export const HOME_BROWSE_SEARCH_TITLE = "Results near %1$s";
export const HOME_FILTER_AVAILABLE_ONLY = "Only show available on selected date";
export const HOME_DATE_FILTER = "Date";
export const HOME_CLEAR_DATE_FILTER = "Clear";
export const HOME_RECENT_SEARCHES = "Recent";
export const HOME_USE_CURRENT_LOCATION = "Use my current location";
export const HOME_CURRENT_LOCATION_HINT = "Show creators around you";
export const HOME_SERVICE_SUGGESTION_SUBTITLE = "Filter creators by this service";
export const HOME_SEARCH_THIS_PLACE = "Search this place";
export const HOME_SEARCH_THIS_PLACE_SUBTITLE =
  "We will expand nearby if there are no creators exactly here";
export const HOME_DID_YOU_MEAN = "Did you mean %1$s?";
export const HOME_SEARCH_NO_RESULTS_RADIUS =
  "No creators found within %2$s of %1$s. Try a nearby place or another service.";
export const HOME_SEARCH_RADIUS_BUTTON = "Radius: %1$s";
export const HOME_SEARCH_RADIUS_TITLE = "Search radius";
export const HOME_FILTER_TRUST = "Trust";
export const HOME_FILTER_TRUST_ANY = "Any trust level";
export const HOME_FILTER_TRUSTED = "Trusted";
export const HOME_FILTER_RESPONDS_FAST = "Responds fast";
export const HOME_FILTER_RESPONDS_FAST_ON = "Fast replies";
export const HOME_SAVE_SEARCH_ALERT = "Save alert";
export const HOME_SEARCH_ALERT_SAVED =
  "Search alert saved. You will get a daily digest when new creators match.";
export const HOME_TRENDING_SEARCHES = "Trending search";
export const HOME_NEARBY_ALTERNATIVE_SUBTITLE = "Nearby alternative";
export const NO_TAKERS_FOUND = "No takers found.\nTry different filters.";

/** Fills Android printf-style placeholders (%1$s, %2$s, ...) in order. */
export function interpolate(template: string, args: string[]): string {
  return template.replace(/%(\d)\$s/g, (_match, index: string) => args[Number(index) - 1] ?? "");
}
