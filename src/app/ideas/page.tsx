import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { IdeaDashboard } from "@/components/ideas/idea-dashboard";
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
import { getAllIdeas, IdeaStorageError } from "@/lib/ideas";

export const metadata: Metadata = {
  title: "Idea Dashboard — Lark Builds",
  description: "Review and manage captured project ideas.",
};

function IdeaDashboardSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading idea dashboard"
      className="space-y-6"
    >
      <div className="space-y-2">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-9 w-56" />
        <Skeleton className="h-5 w-full max-w-lg" />
      </div>
      <div className="flex flex-wrap gap-2">
        <Skeleton className="h-8 w-20" />
        <Skeleton className="h-8 w-28" />
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-8 w-24" />
        <Skeleton className="h-8 w-20" />
      </div>
      <div className="space-y-4">
        <Skeleton className="h-36 w-full rounded-lg" />
        <Skeleton className="h-36 w-full rounded-lg" />
      </div>
    </div>
  );
}

async function IdeaDashboardContent() {
  await requireAdminPageSession("/ideas");

  let ideas = null;
  let errorMessage: string | null = null;

  try {
    ideas = await getAllIdeas();
  } catch (error: unknown) {
    errorMessage =
      error instanceof IdeaStorageError
        ? error.message
        : "Unable to load ideas right now.";
  }

  if (errorMessage || !ideas) {
    return (
      <Card className="max-w-xl">
        <CardHeader>
          <CardTitle>Unable to load ideas</CardTitle>
          <CardDescription>
            {errorMessage ?? "Unable to load ideas right now."}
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

  return <IdeaDashboard initialIdeas={ideas} />;
}

export default function IdeasDashboardPage() {
  return (
    <section
      aria-label="Idea dashboard"
      className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-12"
    >
      <Suspense fallback={<IdeaDashboardSkeleton />}>
        <IdeaDashboardContent />
      </Suspense>
    </section>
  );
}
