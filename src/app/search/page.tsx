import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { DiscoveryArchive } from "@/components/discovery/content-filter-bar";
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
import { BlogStorageError, getPublishedBlogs } from "@/lib/blogs";
import { collectCombinedGroupedTags } from "@/lib/discovery";
import { getPublishedProjects, ProjectStorageError } from "@/lib/projects";
import { buildTagCategoryMap, getTags, TagStorageError } from "@/lib/tags";

export const metadata: Metadata = {
  title: "Search — Lark Builds",
  description:
    "Search and filter projects and technical articles by technology, domain, and topic.",
};

function SearchArchiveSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading search filters"
      className="space-y-8"
    >
      <div className="space-y-4 rounded-lg border p-4 sm:p-5">
        <Skeleton className="h-10 w-full" />
        <div className="flex flex-wrap gap-2">
          <Skeleton className="h-6 w-20" />
          <Skeleton className="h-6 w-24" />
          <Skeleton className="h-6 w-16" />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
        <Skeleton className="h-44 w-full rounded-lg" />
        <Skeleton className="h-44 w-full rounded-lg" />
        <Skeleton className="h-44 w-full rounded-lg" />
      </div>
    </div>
  );
}

export default async function SearchPage() {
  let projects = null;
  let blogs = null;
  let tags = null;
  let loadError: string | null = null;

  try {
    [projects, blogs, tags] = await Promise.all([
      getPublishedProjects(),
      getPublishedBlogs(),
      getTags(),
    ]);
  } catch (error: unknown) {
    loadError =
      error instanceof ProjectStorageError ||
      error instanceof BlogStorageError ||
      error instanceof TagStorageError
        ? error.message
        : "Unable to load search content right now.";
  }

  if (loadError || !projects || !blogs || !tags) {
    return (
      <section
        aria-labelledby="search-discovery-heading"
        className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-12"
      >
        <div className="mb-6 max-w-2xl sm:mb-8">
          <p className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
            Discovery
          </p>
          <h1
            id="search-discovery-heading"
            className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl"
          >
            Search
          </h1>
          <p className="mt-2 text-muted-foreground">
            Search across published projects and technical articles by keyword,
            technology, domain, and topic.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Unable to load search</CardTitle>
            <CardDescription>
              {loadError ?? "Unable to load search content right now."}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center gap-2">
            <RetryButton />
            <Link
              href="/"
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              Return home
            </Link>
          </CardContent>
        </Card>
      </section>
    );
  }

  const categoryMap = buildTagCategoryMap(tags);
  const groupedTags = collectCombinedGroupedTags(projects, blogs, categoryMap);
  const hasContent = projects.length > 0 || blogs.length > 0;

  return (
    <section
      aria-labelledby="search-discovery-heading"
      className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-12"
    >
      <div className="mb-6 max-w-2xl sm:mb-8">
        <p className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
          Discovery
        </p>
        <h1
          id="search-discovery-heading"
          className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl"
        >
          Search
        </h1>
        <p className="mt-2 text-muted-foreground">
          Search across published projects and technical articles by keyword,
          technology, domain, and topic.
        </p>
      </div>

      {!hasContent ? (
        <Card>
          <CardHeader>
            <CardTitle>No published content yet</CardTitle>
            <CardDescription>
              Published projects and technical articles will become searchable
              here once added.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link
              href="/"
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              Back to home
            </Link>
          </CardContent>
        </Card>
      ) : (
        <Suspense fallback={<SearchArchiveSkeleton />}>
          <DiscoveryArchive
            mode="all"
            projects={projects}
            blogs={blogs}
            groupedTags={groupedTags}
          />
        </Suspense>
      )}
    </section>
  );
}
