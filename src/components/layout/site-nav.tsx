"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { buttonVariants } from "@/components/ui/button";

export interface NavItem {
  href: string;
  label: string;
}

function isRouteActive(pathname: string, href: string): boolean {
  if (href === "/") {
    return pathname === "/";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SiteNav({ items }: { items: readonly NavItem[] }) {
  const pathname = usePathname();
  // Scope open state to the current pathname so route changes close the menu without an effect
  const [openForPathname, setOpenForPathname] = useState<string | null>(null);
  const menuOpen = openForPathname === pathname;

  function toggleMenu(): void {
    setOpenForPathname(menuOpen ? null : pathname);
  }

  return (
    <>
      <nav aria-label="Primary navigation" className="hidden items-center gap-6 sm:flex">
        {items.map((item) => {
          const active = isRouteActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "text-sm font-medium transition-colors hover:text-foreground",
                active ? "text-foreground" : "text-muted-foreground",
              )}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>

      <button
        type="button"
        aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
        aria-expanded={menuOpen}
        aria-controls="mobile-primary-nav"
        onClick={toggleMenu}
        className={buttonVariants({ variant: "ghost", size: "sm", className: "sm:hidden px-2" })}
      >
        {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>

      {menuOpen && (
        <nav
          id="mobile-primary-nav"
          aria-label="Mobile navigation"
          className="absolute inset-x-0 top-16 border-b bg-background px-4 py-4 shadow-sm sm:hidden"
        >
          <ul className="flex flex-col gap-2">
            {items.map((item) => {
              const active = isRouteActive(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    onClick={() => setOpenForPathname(null)}
                    className={cn(
                      "block rounded-md px-3 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground",
                      active ? "bg-accent text-accent-foreground" : "text-muted-foreground",
                    )}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </>
  );
}
