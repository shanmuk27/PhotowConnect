/**
 * Demo-only profile store for M4. Mirrors the mobile app's SessionManager +
 * TakerProfile data but persisted to localStorage so edits survive reloads
 * while the demo user is signed in. No backend involved.
 */
import type { User } from "@/lib/api/types";

export type DemoAvatarScope = "public" | "profile-only";

export interface DemoAddress {
  pincode: string;
  area: string;
  city: string;
  state: string;
}

export type DemoVerificationStatus = "not_submitted" | "pending" | "approved" | "rejected";

export interface DemoProfile {
  services: string[];
  years: number;
  languages: string;
  address: DemoAddress;
  socialLinks: string[];
  avatarDataUrl: string | null;
  avatarScope: DemoAvatarScope;
  verified: boolean;
  verificationStatus: DemoVerificationStatus;
}

export const defaultProfile = (): DemoProfile => ({
  services: [],
  years: 0,
  languages: "",
  address: { pincode: "", area: "", city: "", state: "" },
  socialLinks: [],
  avatarDataUrl: null,
  avatarScope: "public",
  verified: false,
  verificationStatus: "not_submitted",
});

const profileKey = (userId: number) => `pc_demo_profile_${userId}`;

export function loadDemoProfile(userId: number): DemoProfile {
  if (typeof window === "undefined") return defaultProfile();
  try {
    const raw = window.localStorage.getItem(profileKey(userId));
    if (!raw) return defaultProfile();
    const parsed = JSON.parse(raw) as Partial<DemoProfile>;
    return { ...defaultProfile(), ...parsed, address: { ...defaultProfile().address, ...parsed.address } };
  } catch {
    return defaultProfile();
  }
}

export function saveDemoProfile(userId: number, profile: DemoProfile) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(profileKey(userId), JSON.stringify(profile));
  } catch {
    // localStorage full (e.g. a very large avatar); keep in-memory only.
  }
}

/* ------------------------------------------------------------------ */
/* Verification drafts                                                  */
/* ------------------------------------------------------------------ */

export interface VerificationDraft {
  portfolio: string;
  maps: string;
  gst: string;
  aadhaarDone: boolean;
  businessDone: boolean;
}

export const emptyDraft = (): VerificationDraft => ({
  portfolio: "",
  maps: "",
  gst: "",
  aadhaarDone: false,
  businessDone: false,
});

const draftKey = (role: "taker" | "studio", userId: number) => `pc_verify_draft_${role}_${userId}`;

export function loadDraft(role: "taker" | "studio", userId: number): VerificationDraft {
  if (typeof window === "undefined") return emptyDraft();
  try {
    const raw = window.localStorage.getItem(draftKey(role, userId));
    if (!raw) return emptyDraft();
    return { ...emptyDraft(), ...(JSON.parse(raw) as Partial<VerificationDraft>) };
  } catch {
    return emptyDraft();
  }
}

export function saveDraft(role: "taker" | "studio", userId: number, draft: VerificationDraft) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(draftKey(role, userId), JSON.stringify(draft));
  } catch {
    // ignore storage failures
  }
}

export function clearDraft(role: "taker" | "studio", userId: number) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(draftKey(role, userId));
  } catch {
    // ignore
  }
}

/* ------------------------------------------------------------------ */
/* Validators                                                           */
/* ------------------------------------------------------------------ */

export const isValidGstin = (value: string): boolean =>
  /^[0-3][0-9][A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/i.test(value.trim());

export function socialSummary(urls: (string | null | undefined)[]): string {
  const labels = urls
    .map((url) => url?.trim() ?? "")
    .filter(Boolean)
    .map((clean) => {
      if (/instagram\./i.test(clean)) return "Instagram";
      if (/youtube\./i.test(clean) || /youtu\.be/i.test(clean)) return "YouTube";
      return "Website";
    })
    .filter((label, index, arr) => arr.indexOf(label) === index);
  return labels.length > 0 ? labels.join(", ") : "None";
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export function currentDemoProfile(user: User | null): DemoProfile {
  return user ? loadDemoProfile(user.id) : defaultProfile();
}
