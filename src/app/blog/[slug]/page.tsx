import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { ProjectCard } from "@/components/projects/project-card";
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
import {
  BlogStorageError,
  formatBlogDate,
  getPublishedBlogBySlug,
} from "@/lib/blogs";
import {
  getPublishedProjectsByBlogId,
  ProjectStorageError,
} from "@/lib/projects";

interface BlogRouteProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: BlogRouteProps): Promise<Metadata> {
  const { slug } = await params;

  try {
    const article = await getPublishedBlogBySlug(slug);

    if (!article) {
      return {
        title: "Article Not Found — Lark Builds",
        description: "The requested article could not be found.",
      };
    }

    return {
      title: `${article.title} — Lark Builds`,
      description:
        article.summary || "Technical article and implementation notes.",
    };
  } catch {
    return {
      title: "Article Unavailable — Lark Builds",
      description: "Unable to load article details right now.",
    };
  }
}

function BlogDetailSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading article"
      className="space-y-8"
    >
      <div className="space-y-4 border-b pb-8">
        <Skeleton className="h-4 w-36" />
        <Skeleton className="h-10 w-3/4 max-w-lg" />
        <Skeleton className="h-5 w-full max-w-2xl" />
        <div className="flex gap-2 pt-2">
          <Skeleton className="h-6 w-20" />
          <Skeleton className="h-6 w-20" />
          <Skeleton className="h-6 w-20" />
        </div>
      </div>
      <div className="max-w-3xl space-y-3">
        <Skeleton className="h-6 w-52" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
        <Skeleton className="h-4 w-2/3" />
      </div>
    </div>
  );
}

async function BlogDetailContent({ slug }: { slug: string }) {
  let article = null;
  let loadError: string | null = null;

  try {
    article = await getPublishedBlogBySlug(slug);
  } catch (error: unknown) {
    loadError =
      error instanceof BlogStorageError
        ? error.message
        : "Unable to load this article right now.";
  }

  if (loadError) {
    return (
      <Card className="max-w-xl">
        <CardHeader>
          <CardTitle>Unable to load article</CardTitle>
          <CardDescription>{loadError}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-2">
          <RetryButton />
          <Link
            href="/blog"
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            Browse articles
          </Link>
        </CardContent>
      </Card>
    );
  }

  if (!article) {
    notFound();
  }

  let relatedProjects = [] as Awaited<ReturnType<typeof getPublishedProjectsByBlogId>>;
  let relatedError: string | null = null;

  try {
    relatedProjects = await getPublishedProjectsByBlogId(article.id);
  } catch (error: unknown) {
    relatedError =
      error instanceof ProjectStorageError
        ? error.message
        : "Related projects are temporarily unavailable.";
  }

  const publishedLabel = formatBlogDate(article.publishedAt);
  const updatedLabel = formatBlogDate(article.updatedAt);
  const showUpdated =
    updatedLabel && publishedLabel && updatedLabel !== publishedLabel;

  return (
    <article className="min-w-0 space-y-8 sm:space-y-10">
      <header className="space-y-6 border-b pb-8">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-xs uppercase tracking-wider text-muted-foreground">
          <span>Article</span>
          {publishedLabel && (
            <time dateTime={article.publishedAt}>Published {publishedLabel}</time>
          )}
          {showUpdated && (
            <time dateTime={article.updatedAt}>Updated {updatedLabel}</time>
          )}
          <span>{article.readingTimeMinutes} min read</span>
        </div>

        <div className="max-w-3xl space-y-3">
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            {article.title}
          </h1>
          {article.summary && (
            <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
              {article.summary}
            </p>
          )}
        </div>

        {article.tags.length > 0 && (
          <ul
            aria-label={`Tags for ${article.title}`}
            className="flex flex-wrap gap-2"
          >
            {article.tags.map((tag) => (
              <li key={tag}>
                <Badge variant="secondary">{tag}</Badge>
              </li>
            ))}
          </ul>
        )}
      </header>

      <section
        aria-label="Article content"
        className="max-w-3xl"
      >
        {article.content ? (
          <MarkdownContent content={article.content} />
        ) : (
          <p className="text-sm text-muted-foreground">
            Article content has not been added yet.
          </p>
        )}
      </section>

      {(relatedError || relatedProjects.length > 0) && (
        <section
          aria-labelledby="related-projects-heading"
          className="border-t pt-10"
        >
          <div className="mb-4">
            <p className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
              Build Log
            </p>
            <h2
              id="related-projects-heading"
              className="mt-1 text-2xl font-semibold tracking-tight"
            >
              Related Projects
            </h2>
          </div>

          {relatedError ? (
            <Card>
              <CardHeader>
                <CardTitle>Related projects unavailable</CardTitle>
                <CardDescription>{relatedError}</CardDescription>
              </CardHeader>
            </Card>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {relatedProjects.map((project) => (
                <ProjectCard key={project.id} project={project} />
              ))}
            </div>
          )}
        </section>
      )}
    </article>
  );
}

export default function BlogDetailPage({ params }: BlogRouteProps) {
  return (
    <section className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-6 sm:mb-8">
        <Link
          href="/blog"
          className={buttonVariants({
            variant: "ghost",
            size: "sm",
            className: "-ml-3",
          })}
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to blog</span>
        </Link>
      </div>

      <Suspense fallback={<BlogDetailSkeleton />}>
        {params.then(({ slug }) => (
          <BlogDetailContent slug={slug} />
        ))}
      </Suspense>
    </section>
  );
}
