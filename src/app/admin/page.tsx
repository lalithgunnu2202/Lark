import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  FileText,
  FolderKanban,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import {
  ADMIN_MANAGEMENT_SECTIONS,
  type AdminManagementSection,
} from "@/components/admin/admin-sections";
import { LogoutButton } from "@/components/admin/logout-button";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { requireAdminPageSession } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Admin Dashboard — Lark Builds",
  description: "Centralized administration entry point for Lark Builds.",
};

const MANAGEMENT_ICONS: Record<
  AdminManagementSection["key"],
  typeof FolderKanban
> = {
  projects: FolderKanban,
  blog: FileText,
  portfolio: UserRound,
};

function AdminDashboardSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading admin dashboard"
      className="space-y-8"
    >
      <div className="space-y-2">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-9 w-64" />
        <Skeleton className="h-5 w-full max-w-lg" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Skeleton className="h-48 w-full rounded-lg" />
        <Skeleton className="h-48 w-full rounded-lg" />
        <Skeleton className="h-48 w-full rounded-lg" />
      </div>
      <Skeleton className="h-36 w-full max-w-xl rounded-lg" />
    </div>
  );
}

async function AdminDashboardContent() {
  const session = await requireAdminPageSession("/admin");

  return (
    <div className="space-y-8">
      <div className="max-w-2xl">
        <p className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
          Administration
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
          Admin Dashboard
        </h1>
        <p className="mt-2 text-muted-foreground">
          Centralized workspace for managing projects, technical articles, and
          portfolio content.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {ADMIN_MANAGEMENT_SECTIONS.map((section) => {
          const Icon = MANAGEMENT_ICONS[section.key];
          return (
            <Card key={section.key} className="flex flex-col justify-between">
              <CardHeader>
                <div className="mb-1 flex items-center justify-between gap-2">
                  <Icon
                    className="h-5 w-5 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Badge variant="outline">{section.roadmapModule}</Badge>
                </div>
                <CardTitle>{section.title}</CardTitle>
                <CardDescription>{section.description}</CardDescription>
              </CardHeader>
              <CardFooter>
                <Link
                  href={section.href}
                  className={buttonVariants({
                    variant: "outline",
                    size: "sm",
                    className: "w-full justify-between",
                  })}
                >
                  <span>{section.actionLabel}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </CardFooter>
            </Card>
          );
        })}
      </div>

      <Card className="max-w-xl">
        <CardHeader>
          <div className="mb-1 flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-muted-foreground">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <span>Authenticated Session</span>
          </div>
          <CardTitle>{session.name}</CardTitle>
          <CardDescription>{session.email}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-3">
          <LogoutButton />
          <Link
            href="/"
            className={buttonVariants({ variant: "ghost", size: "md" })}
          >
            View public site
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}

export default function AdminPage() {
  return (
    <section
      aria-label="Admin dashboard"
      className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-12"
    >
      <Suspense fallback={<AdminDashboardSkeleton />}>
        <AdminDashboardContent />
      </Suspense>
    </section>
  );
}
