import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ProjectManager } from "@/components/admin/project-manager";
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
import { getAllAdminProjects, ProjectStorageError } from "@/lib/projects";
import { getTags, TagStorageError } from "@/lib/tags";

export const metadata: Metadata = {
  title: "Projects Admin — Lark Builds",
  description: "Project management workspace for Lark Builds.",
};

function AdminProjectsSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading project management workspace"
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

async function AdminProjectsContent() {
  await requireAdminPageSession("/admin/projects");

  let projects = null;
  let tags = null;
  let errorMessage: string | null = null;

  try {
    [projects, tags] = await Promise.all([getAllAdminProjects(), getTags()]);
  } catch (error: unknown) {
    if (error instanceof ProjectStorageError || error instanceof TagStorageError) {
      errorMessage = error.message;
    } else {
      errorMessage = "Unable to load projects right now.";
    }
  }

  if (errorMessage || !projects || !tags) {
    return (
      <Card className="max-w-xl">
        <CardHeader>
          <CardTitle>Unable to load projects</CardTitle>
          <CardDescription>
            {errorMessage ?? "Unable to load projects right now."}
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

  return <ProjectManager initialProjects={projects} availableTags={tags} />;
}

export default function AdminProjectsPage() {
  return (
    <section
      aria-label="Projects management"
      className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-12"
    >
      <Suspense fallback={<AdminProjectsSkeleton />}>
        <AdminProjectsContent />
      </Suspense>
    </section>
  );
}
