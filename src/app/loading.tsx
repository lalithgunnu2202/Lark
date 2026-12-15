import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <section
      aria-busy="true"
      aria-label="Loading page content"
      className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-6"
    >
      <div className="space-y-4">
        <Skeleton className="h-9 w-48" />
        <Skeleton className="h-5 w-full max-w-md" />
      </div>
      <div className="mt-8 grid gap-6 sm:grid-cols-2">
        <Skeleton className="h-44 w-full rounded-lg" />
        <Skeleton className="h-44 w-full rounded-lg" />
      </div>
    </section>
  );
}
