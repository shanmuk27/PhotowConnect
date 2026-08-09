import Link from "next/link";
import { Button } from "@/components/ui/button";
import { TakerCard } from "@/components/ui/taker-card";
import { Card, CardContent } from "@/components/ui/card";
import { Rating } from "@/components/ui/rating";
import { Badge } from "@/components/ui/badge";
import { HeroSearch } from "@/components/home/hero-search";
import { BrowseSection } from "@/components/home/browse-section";
import { CategoryFiltersProvider, CategoryChips, type Category } from "@/components/home/category-filters";
import { featuredTakers, browseTakers } from "@/lib/data/takers";

const categories: Category[] = [
  { label: "Wedding", icon: "💍" },
  { label: "Portrait", icon: "📷" },
  { label: "Event", icon: "🎉" },
  { label: "Studio", icon: "🏢" },
  { label: "Corporate", icon: "💼" },
  { label: "Pre-wedding", icon: "💕" },
  { label: "Birthday", icon: "🎂" },
];

const steps = [
  { step: "01", title: "Search", text: "Filter by place, date, and service type.", icon: (
    <svg className="size-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <circle cx="11" cy="11" r="7" /><path d="m21 21-4.35-4.35" strokeLinecap="round" />
    </svg>
  ) },
  { step: "02", title: "Review", text: "Compare portfolios, ratings, and trust badges.", icon: (
    <svg className="size-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <path d="M12 3 15 9l6.5.9-4.7 4.6 1.1 6.5L12 17.8l-5.9 3.2 1.1-6.5L2.5 9.9 9 9l3-6Z" strokeLinejoin="round" />
    </svg>
  ) },
  { step: "03", title: "Book", text: "Confirm your booking and pay securely.", icon: (
    <svg className="size-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <rect x="3" y="5" width="18" height="16" rx="2" /><path d="M8 3v4m8-4v4M3 10h18" strokeLinecap="round" />
    </svg>
  ) },
  { step: "04", title: "Relax", text: "Your photographer shows up. Moments captured.", icon: (
    <svg className="size-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <path d="M20 6 9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ) },
];

const stats = [
  { value: "2,400+", label: "Verified takers" },
  { value: "18,000+", label: "Bookings completed" },
  { value: "4.9/5", label: "Average rating" },
];

export default function HomePage() {
  return (
    <CategoryFiltersProvider>
      <div className="animate-fade-in">
      {/* ── Light, airy hero ── */}
      <section
        data-tour-id="tour-hero"
        className="relative overflow-hidden bg-gradient-to-b from-soft-blue/60 via-surface-50 to-surface-0 dark:from-dark-surface-100 dark:via-dark-surface-0 dark:to-dark-surface-0"
      >
        <div className="pointer-events-none absolute -right-32 -top-32 size-[28rem] rounded-full bg-brand-orange/10 blur-3xl" />
        <div className="pointer-events-none absolute -left-24 top-40 size-96 rounded-full bg-brand-navy/10 blur-3xl dark:bg-white/5" />

        <div className="mx-auto w-full max-w-6xl px-4 pb-16 pt-14 sm:px-6 sm:pt-20">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            {/* Copy + search */}
            <div>
              <Badge tone="orange" className="mb-5">
                <span className="size-1.5 rounded-full bg-brand-orange" />
                Trusted by 2,400+ professional photographers
              </Badge>

              <h1 className="text-4xl font-bold leading-tight tracking-tight text-foreground sm:text-5xl">
                Book trusted <span className="text-brand-orange">photographers</span> for every moment
              </h1>
              <p className="mt-4 max-w-lg text-lg text-surface-500 dark:text-dark-surface-600">
                Find, compare, and book verified photographers and studios near you — in minutes, not days.
              </p>

              {/* Search card */}
              <HeroSearch takers={[...featuredTakers, ...browseTakers]} />

              {/* Stats */}
              <dl className="mt-10 grid max-w-md grid-cols-3 gap-4">
                {stats.map((stat) => (
                  <div key={stat.label}>
                    <dt className="order-2 text-xs text-surface-500 dark:text-dark-surface-600">{stat.label}</dt>
                    <dd className="order-1 text-xl font-bold text-foreground">{stat.value}</dd>
                  </div>
                ))}
              </dl>
            </div>

            {/* Visual composition */}
            <div className="relative mx-auto w-full max-w-md">
              <div className="pointer-events-none absolute -inset-8 rounded-[3rem] bg-gradient-to-br from-brand-orange/20 via-transparent to-brand-navy/10 blur-2xl" />
              <Card className="relative overflow-hidden shadow-card-hover">
                <div className="gradient-mesh flex h-40 items-center justify-center">
                  <svg className="size-16 text-white/40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden>
                    <rect x="3" y="7" width="18" height="14" rx="3" />
                    <path d="M8.5 7 10 4h4l1.5 3" strokeLinecap="round" strokeLinejoin="round" />
                    <circle cx="12" cy="13" r="3.5" />
                  </svg>
                </div>
                <CardContent className="p-5">
                  <div className="flex items-center gap-3">
                        <span className="flex size-12 items-center justify-center rounded-full bg-brand-orange-light text-base font-bold text-brand-orange-dark dark:bg-brand-orange-dark/20 dark:text-brand-orange">
                          AM
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-bold text-foreground">Arjun Mehta</p>
                          <p className="flex items-center gap-1 text-xs text-surface-500 dark:text-dark-surface-600">
                            <svg className="size-3 text-brand-orange" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                              <path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z" strokeLinejoin="round" />
                              <circle cx="12" cy="10" r="3" />
                            </svg>
                            Bengaluru, KA
                          </p>
                        </div>
                        <Badge tone="navy" className="ml-auto">Pro verified</Badge>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-outline-variant pt-4 dark:border-dark-surface-200">
                    <div>
                      <Rating value={4.9} readOnly size="sm" showValue />
                      <p className="mt-1 text-xs text-surface-500 dark:text-dark-surface-600">128 reviews</p>
                    </div>
                    <Button size="sm" variant="tonal" asChild>
                      <Link href="/taker/1">Book now</Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Floating chips */}
              <div className="absolute -right-3 -top-4 rounded-2xl border border-outline-variant bg-surface-0 px-3 py-2 shadow-card animate-slide-up dark:border-dark-surface-200 dark:bg-dark-surface-0">
                <p className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                  <span className="size-2 rounded-full bg-available" />
                  Available today
                </p>
              </div>
              <div className="absolute -bottom-4 -left-3 rounded-2xl border border-outline-variant bg-surface-0 px-3 py-2 shadow-card animate-slide-up dark:border-dark-surface-200 dark:bg-dark-surface-0">
                <p className="text-xs font-bold text-foreground">
                  Starting at <span className="text-brand-orange">₹4,999</span>
                </p>
              </div>
            </div>
          </div>

          {/* Category chips (interactive, filter the browse list) */}
          <CategoryChips categories={categories} />
        </div>
      </section>

      {/* ── Featured takers ── */}
      <section className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Featured takers</h2>
            <p className="mt-1 text-sm text-surface-500 dark:text-dark-surface-600">
              Hand-picked creators our clients love the most.
            </p>
          </div>
          <Link href="/search" className="shrink-0 text-sm font-semibold text-brand-orange hover:underline">
            View all
          </Link>
        </div>
        <div data-tour-id="tour-takers" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {featuredTakers.map((taker) => (
            <TakerCard key={taker.id} taker={taker} href={`/taker/${taker.id}`} />
          ))}
        </div>
      </section>

      {/* ── Browse takers ── */}
      <section className="bg-surface-100/60 dark:bg-dark-surface-100">
        <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
          <BrowseSection takers={browseTakers} />
        </div>
      </section>

      {/* ── How it works ── */}
      <section className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">How it works</h2>
          <p className="mt-2 text-surface-500 dark:text-dark-surface-600">From search to shoot in four simple steps.</p>
        </div>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((item) => (
            <div
              key={item.step}
              className="rounded-2xl border border-outline-variant bg-surface-0 p-6 shadow-card transition-shadow hover:shadow-card-hover dark:border-dark-surface-200 dark:bg-dark-surface-0"
            >
              <div className="flex size-11 items-center justify-center rounded-xl bg-brand-orange-light text-brand-orange dark:bg-brand-orange-dark/20">
                {item.icon}
              </div>
              <p className="mt-4 text-xs font-bold uppercase tracking-widest text-surface-400">Step {item.step}</p>
              <h3 className="mt-1 text-lg font-bold text-foreground">{item.title}</h3>
              <p className="mt-1.5 text-sm text-surface-500 dark:text-dark-surface-600">{item.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Testimonial ── */}
      <section className="mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6">
        <Card className="relative overflow-hidden border-0 bg-brand-navy text-white shadow-card-hover dark:bg-dark-surface-0 dark:border dark:border-dark-surface-200">
          <div className="pointer-events-none absolute -right-16 -top-16 size-64 rounded-full bg-brand-orange/20 blur-3xl" />
          <CardContent className="p-8 sm:p-12">
            <svg className="size-8 text-brand-orange" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
              <path d="M10 8v6a4 4 0 0 1-4 4H5v-2h1a2 2 0 0 0 2-2v-1H4V8h6Zm10 0v6a4 4 0 0 1-4 4h-1v-2h1a2 2 0 0 0 2-2v-1h-4V8h6Z" />
            </svg>
            <blockquote className="mt-5 max-w-3xl text-xl font-medium leading-relaxed sm:text-2xl">
              &ldquo;I booked a photographer for my daughter&apos;s wedding through TakerConnect. The reviews were
              spot-on, the booking took minutes, and the photos were breathtaking.&rdquo;
            </blockquote>
            <div className="mt-6 flex items-center gap-3">
              <span className="flex size-11 items-center justify-center rounded-full bg-brand-orange/90 font-bold text-white">AM</span>
              <div>
                <p className="font-bold">Amina M.</p>
                <Rating value={5} readOnly size="sm" />
              </div>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* ── CTA ── */}
      <section className="mx-auto w-full max-w-6xl px-4 pb-20 sm:px-6">
        <div className="rounded-3xl border border-outline-variant bg-surface-0 p-8 text-center shadow-card dark:border-dark-surface-200 dark:bg-dark-surface-0 sm:p-12">
          <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Ready to book your next shoot?</h2>
          <p className="mx-auto mt-3 max-w-xl text-surface-500 dark:text-dark-surface-600">
            Join thousands of clients and creators who trust TakerConnect for every occasion.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button size="lg" variant="gradient" asChild>
              <Link href="/register">Create free account</Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link href="/search">Browse takers</Link>
            </Button>
          </div>
        </div>
      </section>
      </div>
    </CategoryFiltersProvider>
  );
}
