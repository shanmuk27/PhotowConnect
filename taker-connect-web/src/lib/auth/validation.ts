/**
 * Client-side validation mirroring the mobile app's utils:
 *   - isValidPhone: 10 digits starting with 6-9 (Indian mobile).
 *   - isValidEmail: basic pattern match (mirrors Patterns.EMAIL_ADDRESS).
 *   - normalizeForLoginIdentity: trim; keep as-is if it contains "@",
 *     otherwise strip non-digits.
 */

export function normalizeLoginIdentity(value: string): string {
  const t = value.trim();
  if (!t) return t;
  if (t.includes("@")) return t;
  return t.replace(/\D/g, "");
}

export function isValidPhone(value: string): boolean {
  const digits = value.replace(/\D/g, "");
  return digits.length === 10 && /[6-9]/.test(digits[0]);
}

export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

/** Demo identity → readable display name (no real accounts in this demo). */
export function identityDisplayName(identity: string): string {
  if (identity.includes("@")) {
    const local = identity.split("@")[0] ?? "Client";
    return local
      .replace(/[._-]+/g, " ")
      .trim()
      .replace(/\b\w/g, (c) => c.toUpperCase()) || "Demo Client";
  }
  return `Client ${identity.slice(-4)}`;
}
