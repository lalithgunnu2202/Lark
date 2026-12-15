import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { BlogSummary } from "@/lib/blogs";
import { formatBlogDate } from "@/lib/discovery";

interface BlogCardProps {
  blog: BlogSummary;
}

export function BlogCard({ blog }: BlogCardProps) {
  const publishedLabel = formatBlogDate(blog.publishedAt);

  return (
    <article className="h-full min-w-0">
      <Link
        href={`/blog/${encodeURIComponent(blog.slug)}`}
        className="group block h-full rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        <Card className="flex h-full flex-col justify-between transition-all duration-150 group-hover:-translate-y-0.5 group-hover:border-foreground/30 group-hover:shadow-sm group-active:translate-y-0">
          <div>
            <CardHeader>
              <div className="mb-1 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs text-muted-foreground">
                {publishedLabel && (
                  <time dateTime={blog.publishedAt}>{publishedLabel}</time>
                )}
                <span>{blog.readingTimeMinutes} min read</span>
              </div>
              <div className="flex items-start justify-between gap-2">
                <CardTitle>{blog.title}</CardTitle>
                <ArrowRight
                  className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground"
                  aria-hidden="true"
                />
              </div>
              {blog.summary && (
                <CardDescription className="leading-relaxed">
                  {blog.summary}
                </CardDescription>
              )}
            </CardHeader>

            {blog.tags.length > 0 && (
              <CardContent>
                <ul
                  aria-label={`Tags for ${blog.title}`}
                  className="flex flex-wrap gap-2"
                >
                  {blog.tags.map((tag) => (
                    <li key={tag}>
                      <Badge variant="secondary">{tag}</Badge>
                    </li>
                  ))}
                </ul>
              </CardContent>
            )}
          </div>

          <CardFooter className="pt-0">
            <span className="text-xs font-medium text-muted-foreground transition-colors group-hover:text-foreground">
              Read article
            </span>
          </CardFooter>
        </Card>
      </Link>
    </article>
  );
}
