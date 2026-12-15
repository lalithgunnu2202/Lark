import type { Metadata } from "next";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Blog — Lark Builds",
  description: "Technical articles on software engineering, design decisions, and problem-solving.",
};

export default function BlogPage() {
  return (
    <section className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Blog</h1>
        <p className="mt-2 text-muted-foreground">
          Technical write-ups on implementation experiences and problems solved.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Technical articles coming next</CardTitle>
          <CardDescription>
            This route is part of the application shell. Article listings and Markdown rendering will be added in Phase 1.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Link href="/" className={buttonVariants({ variant: "outline", size: "sm" })}>
            Back to home
          </Link>
        </CardContent>
      </Card>
    </section>
  );
}
