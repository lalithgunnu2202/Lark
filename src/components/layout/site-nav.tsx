"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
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
  const toggleButtonRef = useRef<HTMLButtonElement | null>(null);
  const menuOpen = openForPathname === pathname;

  useEffect(() => {
    if (!menuOpen) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key === "Escape") {
        setOpenForPathname(null);
        toggleButtonRef.current?.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  function toggleMenu(): void {
    setOpenForPathname(menuOpen ? null : pathname);
  }

  function closeMenu(): void {
    setOpenForPathname(null);
  }

  return (
    <>
      <nav
        aria-label="Primary navigation"
        className="order-1 hidden items-center gap-6 sm:flex"
      >
        {items.map((item) => {
          const active = isRouteActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative py-1 text-sm font-medium transition-colors hover:text-foreground",
                active ? "text-foreground" : "text-muted-foreground",
              )}
            >
              {item.label}
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 -bottom-0.5 h-px bg-foreground"
                />
              )}
            </Link>
          );
        })}
      </nav>

      <button
        ref={toggleButtonRef}
        type="button"
        aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
        aria-expanded={menuOpen}
        aria-controls="mobile-primary-nav"
        onClick={toggleMenu}
        className={buttonVariants({
          variant: "ghost",
          size: "sm",
          className: "order-2 h-9 w-9 px-0 sm:hidden",
        })}
      >
        {menuOpen ? (
          <X className="h-5 w-5" aria-hidden="true" />
        ) : (
          <Menu className="h-5 w-5" aria-hidden="true" />
        )}
      </button>

      <AnimatePresence>
        {menuOpen && (
          <>
            <motion.div
              key="mobile-nav-backdrop"
              aria-hidden="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15, ease: "easeOut" }}
              onClick={closeMenu}
              className="absolute inset-x-0 top-16 z-40 h-[calc(100dvh-4rem)] bg-background/70 backdrop-blur-xs sm:hidden"
            />
            <motion.nav
              key="mobile-nav-panel"
              id="mobile-primary-nav"
              aria-label="Mobile navigation"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
              className="absolute inset-x-0 top-16 z-50 border-b bg-background px-4 py-4 shadow-sm sm:hidden"
            >
              <ul className="flex flex-col gap-1.5">
                {items.map((item) => {
                  const active = isRouteActive(pathname, item.href);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                        onClick={closeMenu}
                        className={cn(
                          "flex min-h-11 items-center justify-between rounded-md px-3 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground",
                          active
                            ? "bg-accent text-accent-foreground"
                            : "text-muted-foreground",
                        )}
                      >
                        <span>{item.label}</span>
                        {active && (
                          <span
                            aria-hidden="true"
                            className="h-1.5 w-1.5 rounded-full bg-foreground"
                          />
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </motion.nav>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
