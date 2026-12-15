import type { Metadata } from "next";
import Link from "next/link";
import { BlogCard } from "@/components/blog/blog-card";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getPublishedBlogs } from "@/lib/blogs";

export const metadata: Metadata = {
  title: "Blog — Lark Builds",
  description:
    "Technical articles on software engineering, design decisions, and problem-solving.",
};

export default async function BlogPage() {
  const blogs = await getPublishedBlogs();

  return (
    <section
      aria-labelledby="blog-archive-heading"
      className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-6"
    >
      <div className="mb-8 max-w-2xl">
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
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {blogs.map((blog) => (
            <BlogCard key={blog.id} blog={blog} />
          ))}
        </div>
      )}
    </section>
  );
}
