import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PortfolioManager } from "@/components/admin/portfolio-manager";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { RetryButton } from "@/components/ui/retry-button";
import { Skeleton } from "@/components/ui/skeleton";
import { requireAdminPageSession } from "@/lib/auth";
import { getAdminPortfolio, PortfolioStorageError } from "@/lib/portfolio";

export const metadata: Metadata = {
  title: "Portfolio Admin — Lark Builds",
  description: "Portfolio content management workspace for Lark Builds.",
};

function AdminPortfolioSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading portfolio management workspace"
      className="space-y-8"
    >
      <div className="space-y-2">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-9 w-64" />
        <Skeleton className="h-5 w-full max-w-lg" />
      </div>
      <div className="space-y-4">
        <Skeleton className="h-56 w-full rounded-lg" />
        <Skeleton className="h-48 w-full rounded-lg" />
      </div>
    </div>
  );
}

async function AdminPortfolioContent() {
  await requireAdminPageSession("/admin/portfolio");

  let record = null;
  let errorMessage: string | null = null;

  try {
    record = await getAdminPortfolio();
  } catch (error: unknown) {
    errorMessage =
      error instanceof PortfolioStorageError
        ? error.message
        : "Unable to load portfolio content right now.";
  }

  if (errorMessage || !record) {
    return (
      <Card className="max-w-xl">
        <CardHeader>
          <CardTitle>Unable to load portfolio</CardTitle>
          <CardDescription>
            {errorMessage ?? "Unable to load portfolio content right now."}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-2">
          <RetryButton />
          <Link
            href="/admin"
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to dashboard</span>
          </Link>
        </CardContent>
      </Card>
    );
  }

  return <PortfolioManager initialRecord={record} />;
}

export default function AdminPortfolioPage() {
  return (
    <section
      aria-label="Portfolio management"
      className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-12"
    >
      <Suspense fallback={<AdminPortfolioSkeleton />}>
        <AdminPortfolioContent />
      </Suspense>
    </section>
  );
}
