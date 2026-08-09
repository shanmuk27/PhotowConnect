"use client";

import * as React from "react";
import { useRouter, usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Rating } from "@/components/ui/rating";
import { useToast } from "@/components/ui/toast";
import { useAuth } from "@/components/auth-provider";
import {
  getAvailability,
  type TakerDetail,
  type TakerReview,
  type AvailabilitySlot,
} from "@/lib/data/taker-detail";
import { BookingDialog, formatDate } from "./booking-dialog";
import { ReviewDialog } from "./review-dialog";
import { ReportDialog } from "./report-dialog";
import { getPostsForTaker } from "@/lib/posts/demo-posts";
import { PostViewer as PostViewerDialog } from "@/components/posts/post-viewer";
import { addBookedEvent } from "@/lib/events/demo-events";

const HERO_GRADIENTS = [
  "linear-gradient(135deg,#0f172a 0%,#1d4ed8 60%,#7c3aed 100%)",
  "linear-gradient(135deg,#312e81 0%,#db2777 60%,#f97316 100%)",
  "linear-gradient(135deg,#064e3b 0%,#059669 55%,#0ea5e9 100%)",
];

const HERO_LABELS = ["Portfolio cover", "Recent shoots", "Featured work"];

const POST_GRADIENTS = [
  "linear-gradient(135deg,#7c3aed,#db2777)",
  "linear-gradient(135deg,#0ea5e9,#6366f1)",
  "linear-gradient(135deg,#f97316,#f43f5e)",
  "linear-gradient(135deg,#059669,#0ea5e9)",
  "linear-gradient(135deg,#f59e0b,#ef4444)",
  "linear-gradient(135deg,#8b5cf6,#06b6d4)",
  "linear-gradient(135deg,#ec4899,#f97316)",
  "linear-gradient(135deg,#22c55e,#84cc16)",
];

const POST_EMOJI = ["💍", "🎉", "📸", "🤵", "💐", "🏞️", "✨", "🎬"];

const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];

interface PortfolioPost {
  id: number;
  gradient: string;
  emoji: string;
  likes: number;
  liked: boolean;
  saved: boolean;
}

function seeded(n: number): () => number {
  let s = (Math.abs(n) % 2147483646) + 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function isoFor(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function trustStageLabel(badge: string | null | undefined): string {
  const b = (badge ?? "").toLowerCase();
  if (b.includes("pro")) return "Pro Verified";
  if (b.includes("verified")) return "Verified";
  return "Unverified";
}

function plural(count: number, one: string, other: string): string {
  return count === 1 ? one : other;
}

export function TakerDetailScreen({ taker }: { taker: TakerDetail }) {
  const router = useRouter();
  const pathname = usePathname();
  const { toast } = useToast();
  const { isAuthenticated, user } = useAuth();

  const services = React.useMemo(() => taker.service?.split(" · ").filter(Boolean) ?? [], [taker.service]);

  const [heroIndex, setHeroIndex] = React.useState(0);
  const [favorite, setFavorite] = React.useState(false);
  const [endorsed, setEndorsed] = React.useState(false);
  const [selectedDate, setSelectedDate] = React.useState<string | null>(null);
  const [month, setMonth] = React.useState(() => {
    const now = new Date();
    return { y: now.getFullYear(), m: now.getMonth() };
  });
  const [bookingOpen, setBookingOpen] = React.useState(false);
  const [reviewOpen, setReviewOpen] = React.useState(false);
  const [reportOpen, setReportOpen] = React.useState(false);
  const [bookingProcessing, setBookingProcessing] = React.useState(false);
  const [reviewProcessing, setReviewProcessing] = React.useState(false);
  const [reviews, setReviews] = React.useState<TakerReview[]>(taker.reviews);
  const [ratingValue, setRatingValue] = React.useState(taker.rating ?? 0);
  const [posts, setPosts] = React.useState<PortfolioPost[]>(() =>
    Array.from({ length: 8 }, (_, i) => {
      const r = seeded(taker.id * 31 + i);
      return {
        id: taker.id * 100 + i + 1,
        gradient: POST_GRADIENTS[i % POST_GRADIENTS.length],
        emoji: POST_EMOJI[i % POST_EMOJI.length],
        likes: 12 + Math.floor(r() * 240),
        liked: false,
        saved: false,
      };
    }),
  );

  const viewer = isAuthenticated && user ? { role: user.role, id: user.id } : null;
  const [viewerIndex, setViewerIndex] = React.useState(-1);
  const viewerPosts = getPostsForTaker(taker.id, viewer);

  React.useEffect(() => {
    if (taker.heroSlides <= 1) return;
    const id = window.setInterval(() => {
      setHeroIndex((i) => (i + 1) % taker.heroSlides);
    }, 4200);
    return () => window.clearInterval(id);
  }, [taker.heroSlides]);

  const stage = trustStageLabel(taker.trustBadge);
  const isVerified = stage !== "Unverified";
  const canEndorse = taker.completedBookings > 0;
  const reviewCount = reviews.length;

  const trustMeta = React.useMemo(() => {
    const parts: string[] = [];
    if (taker.identityVerified) parts.push("Identity confirmed");
    if (taker.portfolioVerified) parts.push("Portfolio verified");
    parts.push(
      taker.completedBookings > 0
        ? `${taker.completedBookings} ${plural(taker.completedBookings, "booking completed", "bookings completed")}`
        : "No bookings yet",
    );
    parts.push(reviewCount > 0 ? `${ratingValue.toFixed(1)} (${reviewCount})` : "No reviews yet");
    parts.push(
      taker.endorsementCount > 0
        ? `${taker.endorsementCount} ${plural(taker.endorsementCount, "studio recommendation", "studio recommendations")}`
        : "No studio recommendations yet",
    );
    return parts.join(" | ");
  }, [taker, ratingValue, reviewCount]);

  const requireAuth = (message: string): boolean => {
    if (isAuthenticated) return true;
    toast({ title: message, variant: "default" });
    router.push(`/login?from=${encodeURIComponent(pathname)}`);
    return false;
  };

  const onToggleFavorite = () => {
    if (!requireAuth("Sign in to favorite creators")) return;
    setFavorite((f) => {
      toast({ title: f ? "Removed from favorites" : "Saved to favorites", variant: f ? "default" : "success" });
      return !f;
    });
  };

  const onReport = () => {
    if (!requireAuth("Please sign in")) return;
    setReportOpen(true);
  };

  const onBookClick = () => {
    if (!requireAuth("Please sign in to book")) return;
    if (!selectedDate) {
      toast({ title: "Tap a green (available) date on the calendar above, then book", variant: "default" });
      return;
    }
    setBookingOpen(true);
  };

  const onWriteReview = () => {
    if (!requireAuth("Sign in to review")) return;
    if (!canEndorse) {
      toast({ title: "Reviews unlock after a completed booking with this creator", variant: "default" });
      return;
    }
    setReviewOpen(true);
  };

  const onEndorse = () => {
    if (!requireAuth("Sign in with a studio profile to recommend this creator")) return;
    if (!canEndorse) {
      toast({ title: "You can recommend this creator after a completed booking", variant: "default" });
      return;
    }
    setEndorsed(true);
    toast({ title: "Recommendation saved", variant: "success" });
  };

  const onDayClick = (iso: string, slot: AvailabilitySlot | null, isPast: boolean) => {
    if (isPast) {
      toast({ title: "Choose today or a future date", variant: "default" });
      return;
    }
    if (slot?.status === "Available") {
      setSelectedDate((current) => (current === iso ? null : iso));
      return;
    }
    const message =
      slot?.status === "Booked"
        ? "This date is already booked"
        : slot?.status === "Not Available"
          ? "Not available for booking"
          : "No availability for this date. Pick a green (available) day";
    toast({ title: message, variant: "default" });
  };

  const onBookingConfirm = (
    service: string,
    dayPart: AvailabilitySlot["dayPart"],
    location: string,
    notes: string,
  ) => {
    if (!viewer || !selectedDate) return;
    const event = addBookedEvent(viewer.id, {
      takerName: taker.name,
      serviceType: service,
      eventDate: selectedDate,
      dayPart,
      location,
      notes,
    });
    setBookingProcessing(true);
    window.setTimeout(() => {
      setBookingProcessing(false);
      setBookingOpen(false);
      setSelectedDate(null);
      router.push(
        `/booking/confirmation?ref=${encodeURIComponent(event.ref)}&name=${encodeURIComponent(taker.name)}` +
          `&date=${encodeURIComponent(event.eventDate)}&service=${encodeURIComponent(service)}`,
      );
    }, 1200);
  };

  const onReviewSubmit = (rating: number, comment: string) => {
    setReviewProcessing(true);
    const now = new Date();
    const iso = isoFor(now.getFullYear(), now.getMonth(), now.getDate());
    window.setTimeout(() => {
      const newReview: TakerReview = {
        id: Date.now(),
        clientName: user?.name?.trim() || "Client",
        rating,
        comment: comment || "No comment added.",
        createdAt: iso,
      };
      setReviews((prev) => [newReview, ...prev]);
      setRatingValue((prev) => {
        const count = reviews.length;
        return ((prev * count) + rating) / (count + 1);
      });
      setReviewProcessing(false);
      setReviewOpen(false);
      toast({ title: "Review submitted!", variant: "success" });
    }, 900);
  };

  const selectedSlot = selectedDate ? getAvailability(taker.id, selectedDate) : null;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const monthTitle = new Date(month.y, month.m).toLocaleDateString("en-IN", { month: "long", year: "numeric" });
  const firstWeekday = new Date(month.y, month.m, 1).getDay();
  const daysInMonth = new Date(month.y, month.m + 1, 0).getDate();
  const cells: ({ iso: string; day: number; slot: AvailabilitySlot | null; isPast: boolean } | null)[] = [];
  for (let i = 0; i < firstWeekday; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    const iso = isoFor(month.y, month.m, d);
    const date = new Date(month.y, month.m, d);
    const isPast = date < today;
    cells.push({ iso, day: d, slot: isPast ? null : getAvailability(taker.id, iso), isPast });
  }
  while (cells.length % 7 !== 0) cells.push(null);

  const canPrevMonth = month.y > today.getFullYear() || (month.y === today.getFullYear() && month.m > today.getMonth());
  const togglePost = (id: number, field: "liked" | "saved") => {
    if (!requireAuth("Please sign in")) return;
    setPosts((prev) => prev.map((p) => (p.id === id ? { ...p, [field]: !p[field] } : p)));
  };

  return (
    <div className="mx-auto max-w-3xl">
      {/* Hero carousel */}
      <div className="relative h-[300px] w-full overflow-hidden">
        <div
          className="flex h-full transition-transform duration-700 ease-out"
          style={{ transform: `translateX(-${heroIndex * 100}%)` }}
        >
          {HERO_GRADIENTS.slice(0, taker.heroSlides).map((gradient, i) => (
            <div key={i} className="relative h-full w-full shrink-0" style={{ background: gradient }}>
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-white">
                <span className="text-6xl drop-shadow-lg" aria-hidden>
                  {taker.serviceIcon}
                </span>
                <p className="text-xl font-bold tracking-tight">{taker.name}</p>
                <p className="text-sm font-medium opacity-80">{HERO_LABELS[i % HERO_LABELS.length]}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/50 to-transparent" />
        <div className="absolute bottom-3 right-3 rounded-2xl bg-black/60 px-3 py-1.5 text-xs font-bold text-white">
          {heroIndex + 1}/{taker.heroSlides}
        </div>
        {taker.heroSlides > 1 && (
          <div className="absolute bottom-4 left-4 flex gap-1.5">
            {Array.from({ length: taker.heroSlides }, (_, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Go to slide ${i + 1}`}
                onClick={() => setHeroIndex(i)}
                className={cn(
                  "h-1.5 rounded-full transition-all",
                  i === heroIndex ? "w-5 bg-white" : "w-1.5 bg-white/50",
                )}
              />
            ))}
          </div>
        )}
        <button
          type="button"
          aria-label="Go back"
          onClick={() => (window.history.length > 1 ? router.back() : router.push("/search"))}
          className="absolute left-3 top-3 flex size-10 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-sm transition-colors hover:bg-black/65"
        >
          <svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <path d="M15 19l-7-7 7-7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <div className="absolute right-3 top-3 flex gap-2">
          <button
            type="button"
            aria-label="Report creator"
            onClick={onReport}
            className="flex size-10 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-sm transition-colors hover:bg-black/65"
          >
            <svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <path d="M4 4h16M5 4l1.5 15h11L19 4M10 9v6M14 9v6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <button
            type="button"
            aria-label={favorite ? "Remove from favorites" : "Save to favorites"}
            onClick={onToggleFavorite}
            className={cn(
              "flex size-10 items-center justify-center rounded-full backdrop-blur-sm transition-colors",
              favorite ? "bg-white/90 text-booked" : "bg-black/45 text-white hover:bg-black/65",
            )}
          >
            <svg
              className="size-5"
              viewBox="0 0 24 24"
              fill={favorite ? "currentColor" : "none"}
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden
            >
              <path
                d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21.2l7.8-7.7 1-1.1a5.5 5.5 0 0 0 0-7.8Z"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
      </div>

      {/* Content card */}
      <div className="relative z-10 -mt-8 rounded-t-3xl bg-surface-0 px-5 pb-28 pt-8 dark:bg-dark-surface-0 sm:px-8">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="flex flex-wrap items-center gap-2 text-3xl font-bold tracking-tight text-foreground">
              {taker.name}
              {isVerified && (
                <span className="text-available" title="Verified creator">
                  <svg className="size-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                    <path d="M12 2l2.4 2.4 3.3-.5.6 3.3 3.1 1.4-1 3.2 1 3.2-3.1 1.4-.6 3.3-3.3-.5L12 22l-2.4-2.4-3.3.5-.6-3.3-3.1-1.4 1-3.2-1-3.2 3.1-1.4.6-3.3 3.3.5L12 2zm-1.2 13.5l5-5-1.4-1.4-3.6 3.6-1.6-1.6-1.4 1.4 3 3z" />
                  </svg>
                </span>
              )}
            </h1>
            <p className="mt-1 text-base font-medium text-brand-orange">{taker.service}</p>
            <p className="mt-2 flex items-center gap-1.5 text-sm text-surface-500 dark:text-dark-surface-600">
              <svg className="size-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                <path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx="12" cy="10" r="3" />
              </svg>
              {taker.location}
            </p>
            <span
              className={cn(
                "mt-3 inline-flex rounded-md px-2.5 py-1 text-xs font-bold text-white",
                isVerified ? (stage === "Pro Verified" ? "bg-brand-navy" : "bg-available") : "bg-surface-400",
              )}
            >
              {stage}
            </span>
            <p className="mt-2 text-xs leading-relaxed text-surface-500 dark:text-dark-surface-600">{trustMeta}</p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1 pt-1">
            <span className="text-2xl font-bold tabular-nums text-foreground">
              {ratingValue > 0 ? ratingValue.toFixed(1) : "New"}
            </span>
            <Rating value={ratingValue} readOnly size="sm" />
            {reviewCount > 0 && (
              <span className="text-xs text-surface-500 dark:text-dark-surface-600">({reviewCount} reviews)</span>
            )}
          </div>
        </div>

        {/* Portfolio */}
        <h2 className="mt-8 text-xl font-bold text-foreground">Posts</h2>
        <div className="scrollbar-thin -mx-5 mt-3 flex gap-3 overflow-x-auto px-5 sm:-mx-8 sm:px-8">
          {posts.map((post, i) => (
            <div
              key={post.id}
              role="button"
              tabIndex={0}
              onClick={() => setViewerIndex(Math.min(i, viewerPosts.length - 1))}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") setViewerIndex(Math.min(i, viewerPosts.length - 1));
              }}
              className="relative aspect-square w-40 shrink-0 cursor-pointer overflow-hidden rounded-2xl"
              style={{ background: post.gradient }}
            >
              <span className="absolute inset-0 flex items-center justify-center text-4xl" aria-hidden>
                {post.emoji}
              </span>
              <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/60 to-transparent px-2.5 py-2 text-white">
                <button
                  type="button"
                  onClick={() => togglePost(post.id, "liked")}
                  className={cn("flex items-center gap-1 text-xs font-semibold", post.liked && "text-booked")}
                  aria-label={post.liked ? "Unlike post" : "Like post"}
                >
                  <svg
                    className="size-4"
                    viewBox="0 0 24 24"
                    fill={post.liked ? "currentColor" : "none"}
                    stroke="currentColor"
                    strokeWidth="2"
                    aria-hidden
                  >
                    <path
                      d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21.2l7.8-7.7 1-1.1a5.5 5.5 0 0 0 0-7.8Z"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  {post.likes + (post.liked ? 1 : 0)}
                </button>
                <button
                  type="button"
                  onClick={() => togglePost(post.id, "saved")}
                  className={cn("text-white", post.saved && "text-brand-orange")}
                  aria-label={post.saved ? "Remove saved post" : "Save post"}
                >
                  <svg
                    className="size-4"
                    viewBox="0 0 24 24"
                    fill={post.saved ? "currentColor" : "none"}
                    stroke="currentColor"
                    strokeWidth="2"
                    aria-hidden
                  >
                    <path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1Z" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Stats */}
        <div className="mt-8 grid grid-cols-2 gap-4">
          <div>
            <p className="text-sm text-surface-500 dark:text-dark-surface-600">Experience</p>
            <p className="mt-1 text-2xl font-bold tracking-tight text-foreground">{taker.yearsExperience} yrs exp</p>
          </div>
          <div>
            <p className="text-sm text-surface-500 dark:text-dark-surface-600">Languages</p>
            <p className="mt-1 text-2xl font-bold tracking-tight text-foreground">{taker.languages.join(", ")}</p>
          </div>
        </div>

        {/* Contact */}
        <div className="mt-5 grid grid-cols-2 gap-3">
          <Button asChild variant="tonal" className="h-14 rounded-2xl">
            <a href={`mailto:${taker.email}`}>
              <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                <path d="M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z" strokeLinecap="round" />
                <path d="m3 7 9 6 9-6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Mail
            </a>
          </Button>
          <Button asChild variant="tonal" className="h-14 rounded-2xl">
            <a href={`tel:${taker.phone.replace(/[^+\d]/g, "")}`}>
              <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                <path
                  d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              Call
            </a>
          </Button>
        </div>

        {/* Socials */}
        {(taker.instagramUrl || taker.youtubeUrl || taker.portfolioUrl) && (
          <div className="mt-4 flex items-center justify-center gap-2">
            {taker.instagramUrl && (
              <a
                href={taker.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Open Instagram"
                className="flex size-11 items-center justify-center rounded-full text-brand-orange transition-colors hover:bg-surface-100 dark:hover:bg-dark-surface-100"
              >
                <svg className="size-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                  <rect x="3" y="3" width="18" height="18" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.2" cy="6.8" r="1" fill="currentColor" stroke="none" />
                </svg>
              </a>
            )}
            {taker.youtubeUrl && (
              <a
                href={taker.youtubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Open YouTube"
                className="flex size-11 items-center justify-center rounded-full text-booked transition-colors hover:bg-surface-100 dark:hover:bg-dark-surface-100"
              >
                <svg className="size-6" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                  <path d="M21.6 7.2a2.8 2.8 0 0 0-2-2C17.9 4.8 12 4.8 12 4.8s-5.9 0-7.6.4a2.8 2.8 0 0 0-2 2A29.7 29.7 0 0 0 2 12a29.7 29.7 0 0 0 .4 4.8 2.8 2.8 0 0 0 2 2c1.7.4 7.6.4 7.6.4s5.9 0 7.6-.4a2.8 2.8 0 0 0 2-2A29.7 29.7 0 0 0 22 12a29.7 29.7 0 0 0-.4-4.8ZM10 15.5v-7l6 3.5-6 3.5Z" />
                </svg>
              </a>
            )}
            {taker.portfolioUrl && (
              <a
                href={taker.portfolioUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Open portfolio link"
                className="flex size-11 items-center justify-center rounded-full text-brand-orange transition-colors hover:bg-surface-100 dark:hover:bg-dark-surface-100"
              >
                <svg className="size-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                  <path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </a>
            )}
          </div>
        )}

        {/* Endorse */}
        <Button variant="tonal" className="mt-4 h-14 w-full rounded-2xl" disabled={endorsed} onClick={onEndorse}>
          <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <path d="M9 12l2 2 4-4m4 6a9 9 0 1 1-2.6-6.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {endorsed ? "Recommended" : "Recommend creator"}
        </Button>

        {/* Calendar */}
        <h2 className="mt-8 text-xl font-bold text-foreground">Pick your date</h2>
        <p className="mt-1 text-sm text-surface-500 dark:text-dark-surface-600">
          Choose a green (available) day, then tap Book this date. Your booking uses this calendar only.
        </p>

        <div className="mt-4 flex items-center justify-between">
          <button
            type="button"
            aria-label="Previous month"
            disabled={!canPrevMonth}
            onClick={() => setMonth(({ y, m }) => (m === 0 ? { y: y - 1, m: 11 } : { y, m: m - 1 }))}
            className="flex size-11 items-center justify-center rounded-full bg-brand-orange-light text-brand-orange-dark transition-colors hover:bg-[#ffdfc7] disabled:opacity-40 disabled:pointer-events-none"
          >
            <svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <path d="M15 19l-7-7 7-7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <p className="text-base font-semibold text-foreground">{monthTitle}</p>
          <button
            type="button"
            aria-label="Next month"
            onClick={() => setMonth(({ y, m }) => (m === 11 ? { y: y + 1, m: 0 } : { y, m: m + 1 }))}
            className="flex size-11 items-center justify-center rounded-full bg-brand-orange-light text-brand-orange-dark transition-colors hover:bg-[#ffdfc7]"
          >
            <svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <path d="M9 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>

        <div className="mt-3 rounded-3xl border border-outline-variant p-3 dark:border-dark-surface-300">
          <div className="grid grid-cols-7 text-center">
            {WEEKDAYS.map((w, i) => (
              <span key={i} className="py-1 text-xs font-bold text-surface-400">
                {w}
              </span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {cells.map((cell, i) => {
              if (!cell) return <div key={i} />;
              const { iso, day, slot, isPast } = cell;
              const selected = selectedDate === iso;
              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => onDayClick(iso, slot, isPast)}
                  className={cn(
                    "relative flex aspect-square flex-col items-center justify-center rounded-lg text-sm font-semibold transition-all",
                    slot?.status === "Available" && "bg-available text-white hover:brightness-105",
                    slot?.status === "Booked" && "bg-booked text-white hover:brightness-105",
                    slot?.status === "Not Available" && "bg-surface-100 text-surface-400 dark:bg-dark-surface-100 dark:text-dark-surface-600",
                    !slot && !isPast && "bg-surface-100 text-surface-400 dark:bg-dark-surface-100 dark:text-dark-surface-600",
                    isPast && "text-surface-300 dark:text-dark-surface-600",
                    selected && "ring-2 ring-brand-orange ring-offset-1",
                  )}
                  disabled={isPast}
                >
                  {day}
                  {slot?.status === "Available" && slot.dayPart !== "Full Day" && (
                    <span className="absolute right-0.5 top-0.5 rounded bg-white/25 px-1 text-[9px] font-bold leading-tight">
                      {slot.dayPart === "First Half" ? "1st" : "2nd"}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <div className="mt-3 flex items-center justify-center gap-4 text-xs text-surface-500 dark:text-dark-surface-600">
            <span className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-full bg-available" /> Available
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-full bg-booked" /> Booked
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-full bg-surface-300 dark:bg-dark-surface-500" /> Not available
            </span>
          </div>
        </div>

        {selectedSlot && (
          <div className="mt-3 flex items-center justify-between rounded-xl bg-available/10 px-4 py-3">
            <span className="text-sm font-semibold text-available">
              Available · {formatDate(selectedDate as string)}
            </span>
            <button
              type="button"
              onClick={() => setSelectedDate(null)}
              className="text-sm font-semibold text-foreground hover:text-booked"
            >
              Clear
            </button>
          </div>
        )}

        {/* Reviews */}
        <div className="mt-8 flex items-center justify-between gap-3">
          <h2 className="text-xl font-bold text-foreground">What clients say</h2>
          <Button variant="tonal" onClick={onWriteReview}>
            Write a review
          </Button>
        </div>

        {reviews.length === 0 ? (
          <p className="mt-4 text-sm text-surface-500 dark:text-dark-surface-600">
            No reviews yet. Be the first!
          </p>
        ) : (
          <ul className="mt-4 flex flex-col divide-y divide-outline-variant dark:divide-dark-surface-200">
            {reviews.map((review) => (
              <li key={review.id} className="flex flex-col gap-1.5 py-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-foreground">{review.clientName}</span>
                  <span className="text-sm font-semibold tabular-nums text-foreground">
                    {review.rating.toFixed(1)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <Rating value={review.rating} readOnly size="sm" />
                  <span className="text-xs text-surface-400">{formatDate(review.createdAt)}</span>
                </div>
                <p className="text-sm leading-relaxed text-surface-500 dark:text-dark-surface-600">{review.comment}</p>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Sticky book bar */}
      <div className="sticky bottom-0 z-30 border-t border-outline-variant/70 bg-surface-0/95 px-4 pb-4 pt-3 backdrop-blur-md dark:border-dark-surface-200 dark:bg-dark-surface-0/95">
        <Button className="h-14 w-full" onClick={onBookClick}>
          <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <rect x="3" y="5" width="18" height="16" rx="2" />
            <path d="M16 3v4M8 3v4M3 10h18" strokeLinecap="round" />
          </svg>
          Book this date
        </Button>
      </div>

      <BookingDialog
        key={bookingOpen ? `booking-${selectedDate}` : "booking-closed"}
        open={bookingOpen}
        onOpenChange={setBookingOpen}
        takerName={taker.name}
        services={services}
        date={selectedDate as string}
        slot={selectedSlot as AvailabilitySlot}
        processing={bookingProcessing}
        onConfirm={onBookingConfirm}
      />

      <ReviewDialog
        open={reviewOpen}
        onOpenChange={setReviewOpen}
        takerName={taker.name}
        processing={reviewProcessing}
        onSubmit={onReviewSubmit}
      />

      <ReportDialog
        open={reportOpen}
        onOpenChange={setReportOpen}
        takerName={taker.name}
        onSubmit={() => {
          toast({ title: "Report submitted. Admin will review it.", variant: "success" });
        }}
      />

      {/* Post viewer */}
      <PostViewerDialog
        open={viewerIndex >= 0}
        onOpenChange={(next) => {
          if (!next) setViewerIndex(-1);
        }}
        posts={viewerPosts}
        initialIndex={viewerIndex >= 0 ? viewerIndex : 0}
        takerName={taker.name}
        isOwner={viewer?.role === "taker" && user?.id === taker.id}
        viewer={viewer}
      />
    </div>
  );
}
