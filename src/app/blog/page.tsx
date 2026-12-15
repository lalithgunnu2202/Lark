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
import {
  buildTagCategoryMap,
  getTags,
  groupAvailableTags,
  TagStorageError,
} from "@/lib/tags";

export const metadata: Metadata = {
  title: "Blog — Lark Builds",
  description:
    "Technical articles on software engineering, design decisions, and problem-solving.",
};

function BlogFilterSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading blog archive"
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

export default async function BlogPage() {
  let blogs = null;
  let tags = null;
  let loadError: string | null = null;

  try {
    [blogs, tags] = await Promise.all([
      getPublishedBlogs(),
      getTags(),
    ]);
  } catch (error: unknown) {
    loadError =
      error instanceof BlogStorageError || error instanceof TagStorageError
        ? error.message
        : "Unable to load articles right now.";
  }

  if (loadError || !blogs || !tags) {
    return (
      <section
        aria-labelledby="blog-archive-heading"
        className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-12"
      >
        <div className="mb-6 max-w-2xl sm:mb-8">
          <p className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
            Writing
          </p>
          <h1
            id="blog-archive-heading"
            className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl"
          >
            Blog
          </h1>
          <p className="mt-2 text-muted-foreground">
            Technical write-ups on implementation experiences and problems solved.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Unable to load articles</CardTitle>
            <CardDescription>
              {loadError ?? "Unable to load articles right now."}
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
  const blogTags = blogs.flatMap((blog) => blog.tags);
  const groupedTags = groupAvailableTags(blogTags, categoryMap, "topic");

  return (
    <section
      aria-labelledby="blog-archive-heading"
      className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-12"
    >
      <div className="mb-6 max-w-2xl sm:mb-8">
        <p className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
          Writing
        </p>
        <h1
          id="blog-archive-heading"
          className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl"
        >
          Blog
        </h1>
        <p className="mt-2 text-muted-foreground">
          Technical write-ups on implementation experiences and problems solved.
        </p>
      </div>

      {blogs.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>No published articles yet</CardTitle>
            <CardDescription>
              Published technical articles will appear here once added to the log.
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
        <Suspense fallback={<BlogFilterSkeleton />}>
          <DiscoveryArchive
            mode="blog"
            blogs={blogs}
            groupedTags={groupedTags}
          />
        </Suspense>
      )}
    </section>
  );
}
