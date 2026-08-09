/**
 * Service types mirroring the mobile app's SERVICE_TYPES / SERVICE_LABELS
 * (see Extensions.kt) so the registration service picker stays in parity.
 */

export interface ServiceOption {
  key: string;
  label: string;
  icon: string;
}

export const SERVICES: ServiceOption[] = [
  { key: "candid_photography", label: "Candid Photography", icon: "CP" },
  { key: "candid_videography", label: "Candid Videography", icon: "CV" },
  { key: "traditional_photography", label: "Traditional Photography", icon: "TP" },
  { key: "traditional_videography", label: "Traditional Videography", icon: "TV" },
  { key: "wedding_photography", label: "Wedding Photography", icon: "WD" },
  { key: "pre_wedding", label: "Pre-Wedding Shoot", icon: "PW" },
  { key: "engagement_photography", label: "Engagement Photography", icon: "EG" },
  { key: "birthday_photography", label: "Birthday Photography", icon: "BD" },
  { key: "event_photography", label: "Event Photography", icon: "EV" },
  { key: "corporate_photography", label: "Corporate Photography", icon: "CO" },
  { key: "baby_shoot", label: "Baby Shoot", icon: "BB" },
  { key: "maternity_shoot", label: "Maternity Shoot", icon: "MT" },
  { key: "album_design", label: "Album Design", icon: "AL" },
  { key: "photo_editing", label: "Photo Editing", icon: "ED" },
  { key: "live_streaming", label: "Live Streaming", icon: "LS" },
  { key: "drone", label: "Drone Shots", icon: "DR" },
  { key: "led_wall", label: "LED Wall", icon: "LW" },
  { key: "other", label: "Other", icon: "OT" },
];

export function serviceLabel(key: string): string {
  const known = SERVICES.find((s) => s.key === key);
  if (known) return known.label;
  return key.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());
}

export function serviceSummary(keys: string[]): string {
  const labels = keys
    .filter((k) => k.trim())
    .map(serviceLabel)
    .filter((label, index, all) => all.indexOf(label) === index);
  return labels.length > 0 ? labels.join(", ") : "Services not selected";
}

/** Mirrors String.toCustomServiceSlug: lowercase, non-alphanumerics → _. */
export function customServiceSlug(input: string): string | null {
  const clean = input.trim();
  if (clean.length < 2) return null;
  const slug = clean
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 64);
  if (slug.length < 2 || slug === "other") return null;
  return slug;
}
