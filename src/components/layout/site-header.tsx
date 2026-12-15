import { Suspense } from "react";
import Link from "next/link";
import { SiteNav, type NavItem } from "@/components/layout/site-nav";
import { ThemeToggle } from "@/components/layout/theme-toggle";

const PRIMARY_NAV_ITEMS: readonly NavItem[] = [
  { href: "/", label: "Home" },
  { href: "/projects", label: "Projects" },
  { href: "/blog", label: "Blog" },
  { href: "/search", label: "Search" },
];

function NavFallback() {
  return (
    <nav aria-label="Primary navigation" className="hidden items-center gap-6 sm:flex">
      {PRIMARY_NAV_ITEMS.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="relative mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          className="text-lg font-semibold tracking-tight transition-colors hover:text-primary/80"
        >
          Lark Builds
        </Link>

        <div className="flex items-center gap-1.5 sm:gap-5">
          {/* Suspense keeps layout prerenderable when cacheComponents is enabled */}
          <Suspense fallback={<NavFallback />}>
            <SiteNav items={PRIMARY_NAV_ITEMS} />
          </Suspense>
          <div className="order-1 sm:order-2">
            <ThemeToggle />
          </div>
        </div>
      </div>
    </header>
  );
}
