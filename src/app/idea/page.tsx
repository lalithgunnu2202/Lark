import { Suspense } from "react";
import type { Metadata } from "next";
import { IdeaCaptureForm } from "@/components/ideas/idea-capture-form";
import { Skeleton } from "@/components/ui/skeleton";
import { requireAdminPageSession } from "@/lib/auth";
import type { TagItem } from "@/lib/discovery";
import { getTags, TagStorageError } from "@/lib/tags";

export const metadata: Metadata = {
  title: "Capture Idea — Lark Builds",
  description: "Quickly capture a new project idea.",
};

function IdeaCaptureSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading idea capture form"
      className="mx-auto w-full max-w-xl space-y-5 rounded-lg border p-6"
    >
      <div className="space-y-2">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-full max-w-sm" />
      </div>
      <div className="space-y-4">
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-11 w-32" />
      </div>
    </div>
  );
}

async function IdeaCaptureContent() {
  await requireAdminPageSession("/idea");

  let availableTags: TagItem[] = [];
  try {
    availableTags = await getTags();
  } catch (error: unknown) {
    if (!(error instanceof TagStorageError)) {
      throw error;
    }
  }

  return <IdeaCaptureForm availableTags={availableTags} />;
}

export default function IdeaCapturePage() {
  return (
    <section
      aria-label="Idea capture"
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-4 py-8 sm:px-6 sm:py-12"
    >
      <Suspense fallback={<IdeaCaptureSkeleton />}>
        <IdeaCaptureContent />
      </Suspense>
    </section>
  );
}
