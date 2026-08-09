/**
 * Seeded, deterministic Indian pincode dataset used by the registration
 * location step (stands in for the mobile app's pincode API).
 */

export interface PostOffice {
  city: string;
  state: string;
  pincode: string;
  district: string;
  branchType: string;
}

export const POST_OFFICES: PostOffice[] = [
  { city: "Bengaluru", state: "Karnataka", pincode: "560001", district: "Bengaluru Urban", branchType: "Head Post Office" },
  { city: "Mumbai", state: "Maharashtra", pincode: "400001", district: "Mumbai City", branchType: "Head Post Office" },
  { city: "New Delhi", state: "Delhi", pincode: "110001", district: "New Delhi", branchType: "Head Post Office" },
  { city: "Kolkata", state: "West Bengal", pincode: "700001", district: "Kolkata", branchType: "Head Post Office" },
  { city: "Chennai", state: "Tamil Nadu", pincode: "600001", district: "Chennai", branchType: "Head Post Office" },
  { city: "Hyderabad", state: "Telangana", pincode: "500001", district: "Hyderabad", branchType: "Head Post Office" },
  { city: "Pune", state: "Maharashtra", pincode: "411001", district: "Pune", branchType: "Head Post Office" },
  { city: "Ahmedabad", state: "Gujarat", pincode: "380001", district: "Ahmedabad", branchType: "Head Post Office" },
  { city: "Jaipur", state: "Rajasthan", pincode: "302001", district: "Jaipur", branchType: "Head Post Office" },
  { city: "Kochi", state: "Kerala", pincode: "682001", district: "Ernakulam", branchType: "Head Post Office" },
  { city: "Lucknow", state: "Uttar Pradesh", pincode: "226001", district: "Lucknow", branchType: "Head Post Office" },
  { city: "Chandigarh", state: "Chandigarh", pincode: "160001", district: "Chandigarh", branchType: "Head Post Office" },
  { city: "Guwahati", state: "Assam", pincode: "781001", district: "Kamrup", branchType: "Head Post Office" },
  { city: "Bhopal", state: "Madhya Pradesh", pincode: "462001", district: "Bhopal", branchType: "Head Post Office" },
];

export function lookupPincode(pincode: string): PostOffice[] {
  return POST_OFFICES.filter((po) => po.pincode === pincode);
}

/** Mirrors pickBestPostOffice from RegisterActivity.kt. */
export function pickBestPostOffice(offices: PostOffice[]): PostOffice {
  return (
    offices.find((o) => o.district.trim()) ??
    offices.find((o) => o.branchType.includes("Head")) ??
    offices[0]
  );
}

/** Mirrors cleanLocationSuggestions + locationChipText. */
export function searchPlaces(query: string): PostOffice[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const seen = new Set<string>();
  const matches: PostOffice[] = [];
  for (const po of POST_OFFICES) {
    const key = `${po.city}|${po.state}|${po.pincode}`.toLowerCase();
    if (seen.has(key)) continue;
    if (po.city.toLowerCase().includes(q) || po.state.toLowerCase().includes(q)) {
      seen.add(key);
      matches.push(po);
    }
    if (matches.length >= 6) break;
  }
  return matches;
}

export function locationChipText(po: PostOffice): string {
  return [po.city, po.state, po.pincode ? `PIN ${po.pincode}` : ""].filter(Boolean).join(" - ");
}
