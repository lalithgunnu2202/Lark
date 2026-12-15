import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import {
  BlogManager,
  type ProjectAssociationOption,
} from "@/components/admin/blog-manager";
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
import { BlogStorageError, getAllAdminBlogs } from "@/lib/blogs";
import { getAdminProjectOptions, ProjectStorageError } from "@/lib/projects";
import { getTags, TagStorageError } from "@/lib/tags";

export const metadata: Metadata = {
  title: "Blog Admin — Lark Builds",
  description: "Blog management workspace for Lark Builds.",
};

function AdminBlogSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading blog management workspace"
      className="space-y-8"
    >
      <div className="space-y-2">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-9 w-64" />
        <Skeleton className="h-5 w-full max-w-lg" />
      </div>
      <div className="space-y-4">
        <Skeleton className="h-36 w-full rounded-lg" />
        <Skeleton className="h-36 w-full rounded-lg" />
      </div>
    </div>
  );
}

async function AdminBlogContent() {
  await requireAdminPageSession("/admin/blog");

  let blogs = null;
  let tags = null;
  let projects: ProjectAssociationOption[] | null = null;
  let errorMessage: string | null = null;

  try {
    [blogs, tags, projects] = await Promise.all([
      getAllAdminBlogs(),
      getTags(),
      getAdminProjectOptions(),
    ]);
  } catch (error: unknown) {
    if (
      error instanceof BlogStorageError ||
      error instanceof ProjectStorageError ||
      error instanceof TagStorageError
    ) {
      errorMessage = error.message;
    } else {
      errorMessage = "Unable to load articles right now.";
    }
  }

  if (errorMessage || !blogs || !tags || !projects) {
    return (
      <Card className="max-w-xl">
        <CardHeader>
          <CardTitle>Unable to load articles</CardTitle>
          <CardDescription>
            {errorMessage ?? "Unable to load articles right now."}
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

  return (
    <BlogManager
      initialBlogs={blogs}
      availableTags={tags}
      availableProjects={projects}
    />
  );
}

export default function AdminBlogPage() {
  return (
    <section
      aria-label="Blog management"
      className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-12"
    >
      <Suspense fallback={<AdminBlogSkeleton />}>
        <AdminBlogContent />
      </Suspense>
    </section>
  );
}
