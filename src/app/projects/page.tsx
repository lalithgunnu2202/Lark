import type { Metadata } from "next";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Projects — Lark Builds",
  description: "Engineering projects, experiments, and implementation notes.",
};

export default function ProjectsPage() {
  return (
    <section className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Projects</h1>
        <p className="mt-2 text-muted-foreground">
          Selected software builds, technical experiments, and architectural notes.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Projects archive coming next</CardTitle>
          <CardDescription>
            This route is part of the application shell. Project listings and detail pages will be added in Phase 1.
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
