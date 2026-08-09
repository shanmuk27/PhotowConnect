import { allTakers, type SearchTaker } from "./takers";

export interface TakerReview {
  id: number;
  clientName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface AvailabilitySlot {
  status: "Available" | "Booked" | "Not Available";
  dayPart: "Full Day" | "First Half" | "Second Half";
}

export interface TakerDetail extends SearchTaker {
  yearsExperience: number;
  languages: string[];
  phone: string;
  email: string;
  instagramUrl?: string;
  youtubeUrl?: string;
  portfolioUrl?: string;
  completedBookings: number;
  endorsementCount: number;
  identityVerified: boolean;
  portfolioVerified: boolean;
  heroSlides: number;
  reviews: TakerReview[];
}

export function getTakerById(id: number): SearchTaker | undefined {
  return allTakers.find((t) => t.id === id);
}

export function getAllTakerIds(): number[] {
  return allTakers.map((t) => t.id);
}

function seededRandom(seed: number): () => number {
  let s = Math.abs(seed) % 2147483646 + 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const CLIENT_NAMES = ["Ananya", "Rohan", "Kavya", "Aditya", "Pooja", "Siddharth", "Nisha", "Vivek", "Meghana", "Arun"];

const REVIEW_COMMENTS = [
  "Absolutely loved the shots! Very professional and punctual.",
  "Captured every moment beautifully. Highly recommend.",
  "Great eye for detail and very friendly to work with.",
  "The final album exceeded our expectations. Thank you!",
  "Very responsive and flexible with the schedule.",
  "Stunning photos, delivered on time. Will book again.",
  "Made the whole shoot relaxed and fun.",
  "Wonderful experience from booking to delivery.",
];

const LANGUAGE_POOL = ["English", "Hindi", "Kannada", "Tamil", "Telugu", "Marathi", "Malayalam", "Punjabi"];

const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, "");

export function getTakerDetail(id: number): TakerDetail | null {
  const base = getTakerById(id);
  if (!base) return null;

  const rand = seededRandom(id * 7919 + 13);
  const yearsExperience = 3 + Math.floor(rand() * 13);
  const completedBookings = 8 + Math.floor(rand() * 140);
  const endorsementCount = Math.floor(rand() * 40);
  const identityVerified = (base.trustBadge ?? "").toLowerCase() !== "unverified";
  const portfolioVerified = rand() > 0.25;
  const heroSlides = 3;

  const languageCount = rand() > 0.6 ? 3 : 2;
  const languages = Array.from(new Set(LANGUAGE_POOL.filter(() => rand() > 0.4))).slice(0, languageCount);
  if (languages.length < 2) languages.unshift("English");

  const basePhone = `98${String(10000000 + Math.floor(rand() * 89999999))}`;
  const phone = `+91 ${basePhone.slice(0, 2)} ${basePhone.slice(2)}`;
  const email = `${slug(base.name)}.photo@gmail.com`;
  const handle = slug(base.name);
  const instagramUrl = `https://instagram.com/${handle}`;
  const youtubeUrl = `https://youtube.com/@${handle}`;
  const portfolioUrl = `https://${handle}.portfolio.example.com`;

  const top = (base.rating ?? 5) >= 4.0 ? 5 : 4;
  const p = (base.rating ?? 5) - (top - 1);
  const reviewCount = 4 + (id % 3);
  const now = new Date();
  const reviews: TakerReview[] = Array.from({ length: reviewCount }, (_, i) => {
    const monthsAgo = i * 2 + 1 + Math.floor(rand() * 2);
    const d = new Date(now.getFullYear(), now.getMonth() - monthsAgo, 1 + Math.floor(rand() * 28));
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    return {
      id: id * 100 + i + 1,
      clientName: CLIENT_NAMES[(id * 3 + i * 5) % CLIENT_NAMES.length],
      rating: rand() < p ? top : top - 1,
      comment: REVIEW_COMMENTS[(id * 7 + i * 3) % REVIEW_COMMENTS.length],
      createdAt: iso,
    };
  });
  reviews.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));

  return {
    ...base,
    yearsExperience,
    languages,
    phone,
    email,
    instagramUrl,
    youtubeUrl,
    portfolioUrl,
    completedBookings,
    endorsementCount,
    identityVerified,
    portfolioVerified,
    heroSlides,
    reviews,
  };
}

export function getAvailability(takerId: number, isoDate: string): AvailabilitySlot {
  const [y, m, d] = isoDate.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (date < today) return { status: "Not Available", dayPart: "Full Day" };

  const seed = takerId * 10007 + y * 372 + m * 31 + d;
  const r = seededRandom(seed)();
  if (r < 0.1) return { status: "Booked", dayPart: "Full Day" };
  if (r < 0.17) return { status: "Not Available", dayPart: "Full Day" };
  if (r < 0.27) return { status: "Available", dayPart: "First Half" };
  if (r < 0.37) return { status: "Available", dayPart: "Second Half" };
  return { status: "Available", dayPart: "Full Day" };
}

export function dayPartLabel(dayPart: AvailabilitySlot["dayPart"]): string {
  return dayPart === "Full Day" ? "Full day" : dayPart === "First Half" ? "First half" : "Second half";
}

export function isDayPartAvailable(slot: AvailabilitySlot, requested: AvailabilitySlot["dayPart"]): boolean {
  if (slot.status !== "Available") return false;
  if (slot.dayPart === "Full Day") return true;
  return slot.dayPart === requested;
}

export const DAY_PART_OPTIONS: AvailabilitySlot["dayPart"][] = ["Full Day", "First Half", "Second Half"];
