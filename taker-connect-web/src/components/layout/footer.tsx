import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";

const columns = [
  {
    title: "Platform",
    links: [
      { href: "/search", label: "Find takers" },
      { href: "/events", label: "Events" },
      { href: "/register", label: "Become a creator" },
    ],
  },
  {
    title: "Support",
    links: [
      { href: "/help", label: "Help & support" },
      { href: "/help", label: "Report an issue" },
    ],
  },
];

export function AppFooter() {
  return (
    <footer className="border-t border-outline-variant bg-surface-100/60 dark:border-dark-surface-200 dark:bg-dark-surface-100">
      <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-10 sm:px-6 sm:grid-cols-3">
        <div>
          <div className="flex items-center gap-2.5 font-bold text-foreground">
            <BrandMark className="size-7" />
            <span>
              Taker<span className="text-brand-orange">Connect</span>
            </span>
          </div>
          <p className="mt-3 max-w-xs text-sm text-surface-500 dark:text-dark-surface-600">
            The trusted marketplace connecting clients with professional photographers and studios.
          </p>
        </div>
        {columns.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <h3 className="text-sm font-bold text-foreground">{col.title}</h3>
            <ul className="mt-3 space-y-2">
              {col.links.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="text-sm text-surface-500 transition-colors hover:text-brand-orange dark:text-dark-surface-600 dark:hover:text-brand-orange"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-outline-variant dark:border-dark-surface-200">
        <p className="mx-auto w-full max-w-6xl px-4 py-4 text-xs text-surface-500 dark:text-dark-surface-600 sm:px-6">
          © {new Date().getFullYear()} TakerConnect. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
