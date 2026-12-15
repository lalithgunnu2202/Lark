import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { LogoutButton } from "@/components/admin/logout-button";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { requireAdminPageSession } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Admin — Lark Builds",
  description: "Authenticated administration workspace for Lark Builds.",
};

function AdminSessionSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading admin session"
      className="space-y-6"
    >
      <div className="space-y-2">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-9 w-56" />
      </div>
      <Skeleton className="h-44 w-full max-w-xl rounded-lg" />
    </div>
  );
}

async function AdminSessionPanel() {
  const session = await requireAdminPageSession("/admin");

  return (
    <div className="space-y-6">
      <div className="max-w-2xl">
        <p className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
          Administration
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
          Admin Session
        </h1>
        <p className="mt-2 text-muted-foreground">
          You are authenticated and authorized for protected administrative
          operations.
        </p>
      </div>

      <Card className="max-w-xl">
        <CardHeader>
          <div className="mb-1 flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-muted-foreground">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <span>Authenticated</span>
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
      aria-label="Admin area"
      className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-12"
    >
      <Suspense fallback={<AdminSessionSkeleton />}>
        <AdminSessionPanel />
      </Suspense>
    </section>
  );
}
