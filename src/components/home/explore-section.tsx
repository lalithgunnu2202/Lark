import Link from "next/link";
import { ArrowRight, BookOpen, Layers } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function ExploreSection() {
  return (
    <section
      aria-labelledby="explore-work-heading"
      className="border-t py-12 sm:py-16"
    >
      <div className="mx-auto w-full max-w-5xl px-4 sm:px-6">
        <div className="mb-8 max-w-2xl">
          <p className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
            Navigation
          </p>
          <h2
            id="explore-work-heading"
            className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl"
          >
            Explore Projects &amp; Writing
          </h2>
          <p className="mt-2 text-sm text-muted-foreground sm:text-base">
            Browse documented software builds or read implementation notes and problem-solving write-ups.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 sm:gap-6">
          <Link href="/projects" className="group block rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background">
            <Card className="h-full transition-all duration-150 group-hover:-translate-y-0.5 group-hover:border-foreground/30 group-hover:shadow-sm group-active:translate-y-0">
              <CardHeader>
                <div className="mb-1 flex items-center justify-between text-muted-foreground">
                  <Layers className="h-4 w-4" aria-hidden="true" />
                  <ArrowRight
                    className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </div>
                <CardTitle>Projects Archive</CardTitle>
                <CardDescription>
                  Selected software builds, technical choices, architecture notes, and repository links.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <span className="text-xs font-medium text-foreground">
                  Open projects
                </span>
              </CardContent>
            </Card>
          </Link>

          <Link href="/blog" className="group block rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background">
            <Card className="h-full transition-all duration-150 group-hover:-translate-y-0.5 group-hover:border-foreground/30 group-hover:shadow-sm group-active:translate-y-0">
              <CardHeader>
                <div className="mb-1 flex items-center justify-between text-muted-foreground">
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                  <ArrowRight
                    className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </div>
                <CardTitle>Technical Blog</CardTitle>
                <CardDescription>
                  Long-form notes on implementation experiences, tradeoffs, and problems solved.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <span className="text-xs font-medium text-foreground">
                  Open blog
                </span>
              </CardContent>
            </Card>
          </Link>
        </div>
      </div>
    </section>
  );
}
