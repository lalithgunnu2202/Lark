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
import { getPublishedProjects, ProjectStorageError } from "@/lib/projects";
import {
  buildTagCategoryMap,
  getTags,
  groupAvailableTags,
  TagStorageError,
} from "@/lib/tags";

export const metadata: Metadata = {
  title: "Projects — Lark Builds",
  description: "Engineering projects, experiments, and implementation notes.",
};

function ProjectsFilterSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading projects archive"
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

export default async function ProjectsPage() {
  let projects = null;
  let tags = null;
  let loadError: string | null = null;

  try {
    [projects, tags] = await Promise.all([
      getPublishedProjects(),
      getTags(),
    ]);
  } catch (error: unknown) {
    loadError =
      error instanceof ProjectStorageError || error instanceof TagStorageError
        ? error.message
        : "Unable to load projects right now.";
  }

  if (loadError || !projects || !tags) {
    return (
      <section
        aria-labelledby="projects-archive-heading"
        className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-12"
      >
        <div className="mb-6 max-w-2xl sm:mb-8">
          <p className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
            Archive
          </p>
          <h1
            id="projects-archive-heading"
            className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl"
          >
            Projects
          </h1>
          <p className="mt-2 text-muted-foreground">
            Selected software builds, technical experiments, and architectural notes.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Unable to load projects</CardTitle>
            <CardDescription>
              {loadError ?? "Unable to load projects right now."}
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
  const projectTags = projects.flatMap((project) => project.technologies);
  const groupedTags = groupAvailableTags(projectTags, categoryMap, "technology");

  return (
    <section
      aria-labelledby="projects-archive-heading"
      className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-12"
    >
      <div className="mb-6 max-w-2xl sm:mb-8">
        <p className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
          Archive
        </p>
        <h1
          id="projects-archive-heading"
          className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl"
        >
          Projects
        </h1>
        <p className="mt-2 text-muted-foreground">
          Selected software builds, technical experiments, and architectural notes.
        </p>
      </div>

      {projects.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>No published projects yet</CardTitle>
            <CardDescription>
              Published project records will appear here once added to the archive.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/" className={buttonVariants({ variant: "outline", size: "sm" })}>
              Back to home
            </Link>
          </CardContent>
        </Card>
      ) : (
        <Suspense fallback={<ProjectsFilterSkeleton />}>
          <DiscoveryArchive
            mode="projects"
            projects={projects}
            groupedTags={groupedTags}
          />
        </Suspense>
      )}
    </section>
  );
}
