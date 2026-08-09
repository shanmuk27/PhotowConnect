"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandMark } from "@/components/brand-mark";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { Button } from "@/components/ui/button";
import { NotificationBell } from "@/components/home/notification-bell";
import { cn } from "@/lib/utils";
import { useAuth } from "@/components/auth-provider";

const navLinks = [
  { href: "/", label: "Home" },
  { href: "/search", label: "Find Takers" },
  { href: "/events", label: "Events" },
  { href: "/help", label: "Help" },
];

export function AppHeader() {
  const pathname = usePathname();
  const { isAuthenticated, user } = useAuth();

  return (
    <header className="sticky top-0 z-40 border-b border-outline-variant/70 bg-surface-0/80 backdrop-blur-md dark:border-dark-surface-200 dark:bg-dark-surface-0/80">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-6 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 font-bold text-foreground" aria-label="TakerConnect home">
          <BrandMark className="size-8" />
          <span className="text-lg tracking-tight">
            Taker<span className="text-brand-orange">Connect</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                pathname === link.href
                  ? "text-brand-orange"
                  : "text-surface-500 hover:text-foreground dark:text-dark-surface-600 dark:hover:text-dark-surface-800",
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <NotificationBell />
          <ThemeToggle />
          {isAuthenticated && user ? (
            <Button size="sm" asChild>
              <Link href={user.role === "taker" ? "/taker/dashboard" : "/profile"}>{user.name?.split(" ")[0]}</Link>
            </Button>
          ) : (
            <>
              <Button size="sm" variant="ghost" asChild data-tour-id="tour-signin">
                <Link href="/login">Sign in</Link>
              </Button>
              <Button size="sm" asChild>
                <Link href="/register">Get started</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
