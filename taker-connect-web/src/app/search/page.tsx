import { Suspense } from "react";
import { SearchResults } from "@/components/search/search-results";

export const metadata = { title: "Find takers" };

export default function Page() {
  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <Suspense fallback={<div className="text-surface-500 dark:text-dark-surface-600">Loading search…</div>}>
        <SearchResults />
      </Suspense>
    </section>
  );
}
