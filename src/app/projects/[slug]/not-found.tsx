import type { Metadata } from "next";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Project Not Found — Lark Builds",
  description: "The requested project could not be found.",
};

export default function ProjectNotFound() {
  return (
    <section className="mx-auto flex w-full max-w-5xl flex-1 items-center justify-center px-4 py-16 sm:px-6">
      <Card className="w-full max-w-md">
        <CardHeader>
          <p className="font-mono text-sm text-muted-foreground">404</p>
          <CardTitle>Project not found</CardTitle>
          <CardDescription>
            This project does not exist, may have been unpublished, or its URL
            has changed.
          </CardDescription>
        </CardHeader>
        <CardFooter className="flex-wrap">
          <Link
            href="/projects"
            className={buttonVariants({ variant: "primary" })}
          >
            Browse projects
          </Link>
          <Link href="/" className={buttonVariants({ variant: "outline" })}>
            Return home
          </Link>
        </CardFooter>
      </Card>
    </section>
  );
}
