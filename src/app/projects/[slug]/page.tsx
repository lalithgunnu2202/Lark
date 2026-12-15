import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, BookOpen, GitBranch, Globe } from "lucide-react";
import { BlogCard } from "@/components/blog/blog-card";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { RetryButton } from "@/components/ui/retry-button";
import { Skeleton } from "@/components/ui/skeleton";
import { BlogStorageError, getPublishedBlogsByProjectId } from "@/lib/blogs";
import { getPublishedProjectBySlug, ProjectStorageError } from "@/lib/projects";

interface ProjectRouteProps {
  params: Promise<{ slug: string }>;
}

const DATE_FORMATTER = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

function formatIsoDate(isoString: string): string | null {
  const timestamp = Date.parse(isoString);
  if (Number.isNaN(timestamp) || timestamp <= 0) {
    return null;
  }
  return DATE_FORMATTER.format(new Date(timestamp));
}

function isOptimizableImageSrc(src: string): boolean {
  if (src.startsWith("/") && !src.startsWith("//")) {
    return true;
  }
  try {
    const parsed = new URL(src);
    return parsed.protocol === "https:" && parsed.hostname === "res.cloudinary.com";
  } catch {
    return false;
  }
}

export async function generateMetadata({
  params,
}: ProjectRouteProps): Promise<Metadata> {
  const { slug } = await params;

  try {
    const project = await getPublishedProjectBySlug(slug);

    if (!project) {
      return {
        title: "Project Not Found — Lark Builds",
        description: "The requested project could not be found.",
      };
    }

    return {
      title: `${project.title} — Lark Builds`,
      description:
        project.summary || "Technical overview and implementation details.",
    };
  } catch {
    return {
      title: "Project Unavailable — Lark Builds",
      description: "Unable to load project details right now.",
    };
  }
}

function ProjectDetailSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading project details"
      className="space-y-8"
    >
      <div className="space-y-4 border-b pb-8">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-10 w-3/4 max-w-lg" />
        <Skeleton className="h-5 w-full max-w-2xl" />
        <div className="flex gap-2 pt-2">
          <Skeleton className="h-6 w-20" />
          <Skeleton className="h-6 w-20" />
          <Skeleton className="h-6 w-20" />
        </div>
      </div>
      <div className="space-y-3">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
        <Skeleton className="h-4 w-2/3" />
      </div>
    </div>
  );
}

async function ProjectDetailContent({ slug }: { slug: string }) {
  let project = null;
  let loadError: string | null = null;

  try {
    project = await getPublishedProjectBySlug(slug);
  } catch (error: unknown) {
    loadError =
      error instanceof ProjectStorageError
        ? error.message
        : "Unable to load this project right now.";
  }

  if (loadError) {
    return (
      <Card className="max-w-xl">
        <CardHeader>
          <CardTitle>Unable to load project</CardTitle>
          <CardDescription>{loadError}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-2">
          <RetryButton />
          <Link
            href="/projects"
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            Browse projects
          </Link>
        </CardContent>
      </Card>
    );
  }

  if (!project) {
    notFound();
  }

  let relatedArticles = [] as Awaited<ReturnType<typeof getPublishedBlogsByProjectId>>;
  let relatedError: string | null = null;

  try {
    relatedArticles = await getPublishedBlogsByProjectId(project.id);
  } catch (error: unknown) {
    relatedError =
      error instanceof BlogStorageError
        ? error.message
        : "Related articles are temporarily unavailable.";
  }

  const createdLabel = formatIsoDate(project.createdAt);
  const updatedLabel = formatIsoDate(project.updatedAt);
  const showUpdated =
    updatedLabel && createdLabel && updatedLabel !== createdLabel;

  return (
    <article className="min-w-0 space-y-10 sm:space-y-12">
      <header className="space-y-6 border-b pb-8">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-xs uppercase tracking-wider text-muted-foreground">
          <span>Project</span>
          {createdLabel && (
            <time dateTime={project.createdAt}>Published {createdLabel}</time>
          )}
          {showUpdated && (
            <time dateTime={project.updatedAt}>Updated {updatedLabel}</time>
          )}
        </div>

        <div className="max-w-3xl space-y-3">
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            {project.title}
          </h1>
          {project.summary && (
            <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
              {project.summary}
            </p>
          )}
        </div>

        {project.technologies.length > 0 && (
          <ul
            aria-label={`Technologies used in ${project.title}`}
            className="flex flex-wrap gap-2"
          >
            {project.technologies.map((tech) => (
              <li key={tech}>
                <Badge variant="secondary">{tech}</Badge>
              </li>
            ))}
          </ul>
        )}

        {(project.repositoryUrl || project.demoUrl) && (
          <div className="flex flex-wrap items-center gap-3 pt-1">
            {project.demoUrl && (
              <a
                href={project.demoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonVariants({ variant: "primary", size: "md" })}
              >
                <Globe className="h-4 w-4" aria-hidden="true" />
                <span>Live Demo</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
            )}
            {project.repositoryUrl && (
              <a
                href={project.repositoryUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonVariants({ variant: "outline", size: "md" })}
              >
                <GitBranch className="h-4 w-4" aria-hidden="true" />
                <span>Source Repository</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
            )}
          </div>
        )}
      </header>

      {project.imageUrl && (
        <section aria-labelledby="project-media-heading" className="space-y-4">
          <h2
            id="project-media-heading"
            className="font-mono text-xs uppercase tracking-wider text-muted-foreground"
          >
            Preview
          </h2>
          <figure className="overflow-hidden rounded-lg border bg-muted/40">
            <Image
              src={project.imageUrl}
              alt={`${project.title} preview`}
              width={1200}
              height={675}
              sizes="(max-width: 1024px) 100vw, 960px"
              loading="eager"
              unoptimized={!isOptimizableImageSrc(project.imageUrl)}
              className="max-h-[320px] w-full object-cover sm:max-h-[480px]"
            />
          </figure>
        </section>
      )}

      <section
        aria-labelledby="implementation-details-heading"
        className="max-w-3xl space-y-4"
      >
        <h2
          id="implementation-details-heading"
          className="font-mono text-xs uppercase tracking-wider text-muted-foreground"
        >
          Implementation Details
        </h2>
        {project.content ? (
          <MarkdownContent content={project.content} />
        ) : (
          <p className="text-sm text-muted-foreground">
            Detailed implementation notes for this project have not been added yet.
          </p>
        )}
      </section>

      <section
        aria-labelledby="related-articles-heading"
        className="border-t pt-10"
      >
        <div className="mb-4">
          <p className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
            Writing
          </p>
          <h2
            id="related-articles-heading"
            className="mt-1 text-2xl font-semibold tracking-tight"
          >
            Related Articles
          </h2>
        </div>

        {relatedError ? (
          <Card>
            <CardHeader>
              <CardTitle>Related articles unavailable</CardTitle>
              <CardDescription>{relatedError}</CardDescription>
            </CardHeader>
          </Card>
        ) : relatedArticles.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {relatedArticles.map((article) => (
              <BlogCard key={article.id} blog={article} />
            ))}
          </div>
        ) : (
          <Card>
            <CardHeader>
              <div className="mb-1 flex items-center gap-2 text-muted-foreground">
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                <span className="font-mono text-xs uppercase tracking-wider">
                  Reserved
                </span>
              </div>
              <CardTitle>No linked articles yet</CardTitle>
              <CardDescription>
                Technical write-ups associated with this project will appear here once articles are published and linked.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Link
                href="/blog"
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                Browse technical blog
              </Link>
            </CardContent>
          </Card>
        )}
      </section>
    </article>
  );
}

export default function ProjectDetailPage({ params }: ProjectRouteProps) {
  return (
    <section className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-6 sm:mb-8">
        <Link
          href="/projects"
          className={buttonVariants({ variant: "ghost", size: "sm", className: "-ml-3" })}
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to projects</span>
        </Link>
      </div>

      <Suspense fallback={<ProjectDetailSkeleton />}>
        {params.then(({ slug }) => (
          <ProjectDetailContent slug={slug} />
        ))}
      </Suspense>
    </section>
  );
}
