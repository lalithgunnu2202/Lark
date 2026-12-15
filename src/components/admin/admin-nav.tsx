"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowUpRight,
  FileText,
  FolderKanban,
  LayoutDashboard,
  Lightbulb,
  Menu,
  UserRound,
  X,
} from "lucide-react";
import {
  ADMIN_NAV_ITEMS,
  type AdminSectionKey,
} from "@/components/admin/admin-sections";
import { LogoutButton } from "@/components/admin/logout-button";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/cn";

interface AdminNavProps {
  adminName: string;
  adminEmail: string;
}

const SECTION_ICONS: Record<AdminSectionKey, typeof LayoutDashboard> = {
  dashboard: LayoutDashboard,
  projects: FolderKanban,
  blog: FileText,
  portfolio: UserRound,
  ideas: Lightbulb,
};

function isAdminRouteActive(pathname: string, href: string): boolean {
  if (href === "/admin") {
    return pathname === "/admin";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AdminNav({ adminName, adminEmail }: AdminNavProps) {
  const pathname = usePathname();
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

  if (pathname === "/admin/login") {
    return null;
  }

  function toggleMenu(): void {
    setOpenForPathname(menuOpen ? null : pathname);
  }

  function closeMenu(): void {
    setOpenForPathname(null);
  }

  return (
    <div className="border-b bg-muted/30">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-2.5 sm:px-6">
        <div className="flex items-center gap-4 sm:gap-6">
          <span className="font-mono text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Admin
          </span>

          <nav
            aria-label="Admin navigation"
            className="hidden items-center gap-1 sm:flex"
          >
            {ADMIN_NAV_ITEMS.map((item) => {
              const active = isAdminRouteActive(pathname, item.href);
              const Icon = SECTION_ICONS[item.key];
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground",
                    active
                      ? "bg-accent text-accent-foreground"
                      : "text-muted-foreground",
                  )}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="hidden items-center gap-2 sm:flex">
          <span
            title={adminEmail}
            className="hidden text-xs text-muted-foreground md:inline"
          >
            {adminName}
          </span>
          <Link
            href="/"
            className={buttonVariants({ variant: "ghost", size: "sm" })}
          >
            <span>Public site</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
          <LogoutButton size="sm" />
        </div>

        <button
          ref={toggleButtonRef}
          type="button"
          aria-label={menuOpen ? "Close admin menu" : "Open admin menu"}
          aria-expanded={menuOpen}
          aria-controls="mobile-admin-nav"
          onClick={toggleMenu}
          className={buttonVariants({
            variant: "ghost",
            size: "sm",
            className: "h-9 w-9 px-0 sm:hidden",
          })}
        >
          {menuOpen ? (
            <X className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Menu className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>

      {menuOpen && (
        <nav
          id="mobile-admin-nav"
          aria-label="Mobile admin navigation"
          className="border-t bg-background px-4 py-3 sm:hidden"
        >
          <ul className="flex flex-col gap-1">
            {ADMIN_NAV_ITEMS.map((item) => {
              const active = isAdminRouteActive(pathname, item.href);
              const Icon = SECTION_ICONS[item.key];
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    onClick={closeMenu}
                    className={cn(
                      "flex min-h-10 items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground",
                      active
                        ? "bg-accent text-accent-foreground"
                        : "text-muted-foreground",
                    )}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    <span>{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t pt-3">
            <Link
              href="/"
              onClick={closeMenu}
              className={buttonVariants({ variant: "ghost", size: "sm" })}
            >
              <span>Public site</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <LogoutButton size="sm" />
          </div>
        </nav>
      )}
    </div>
  );
}
