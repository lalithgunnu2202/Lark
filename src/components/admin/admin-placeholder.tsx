import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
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

interface AdminPlaceholderProps {
  title: string;
  description: string;
  roadmapModule: string;
  callbackPath: string;
}

function AdminPlaceholderSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading admin section"
      className="space-y-6"
    >
      <div className="space-y-2">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-9 w-56" />
        <Skeleton className="h-5 w-full max-w-md" />
      </div>
      <Skeleton className="h-40 w-full max-w-xl rounded-lg" />
    </div>
  );
}

async function ProtectedPlaceholderContent({
  title,
  description,
  roadmapModule,
  callbackPath,
}: AdminPlaceholderProps) {
  await requireAdminPageSession(callbackPath);

  return (
    <div className="space-y-6">
      <div className="max-w-2xl">
        <div className="flex items-center gap-2">
          <p className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
            Administration
          </p>
          <Badge variant="outline">{roadmapModule}</Badge>
        </div>
        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
          {title}
        </h1>
        <p className="mt-2 text-muted-foreground">{description}</p>
      </div>

      <Card className="max-w-xl">
        <CardHeader>
          <CardTitle>Scheduled for {roadmapModule}</CardTitle>
          <CardDescription>
            This workspace route is wired into the admin navigation and
            protected by authentication. Editing workflows will be added in{" "}
            {roadmapModule}.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Link
            href="/admin"
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to dashboard</span>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}

export function AdminPlaceholder(props: AdminPlaceholderProps) {
  return (
    <section
      aria-label={props.title}
      className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-12"
    >
      <Suspense fallback={<AdminPlaceholderSkeleton />}>
        <ProtectedPlaceholderContent {...props} />
      </Suspense>
    </section>
  );
}
