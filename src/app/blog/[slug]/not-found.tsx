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
  title: "Article Not Found — Lark Builds",
  description: "The requested article could not be found.",
};

export default function BlogNotFound() {
  return (
    <section className="mx-auto flex w-full max-w-5xl flex-1 items-center justify-center px-4 py-16 sm:px-6">
      <Card className="w-full max-w-md">
        <CardHeader>
          <p className="font-mono text-sm text-muted-foreground">404</p>
          <CardTitle>Article not found</CardTitle>
          <CardDescription>
            This article does not exist, may still be a draft, or its URL has
            changed.
          </CardDescription>
        </CardHeader>
        <CardFooter className="flex-wrap">
          <Link href="/blog" className={buttonVariants({ variant: "primary" })}>
            Browse articles
          </Link>
          <Link href="/" className={buttonVariants({ variant: "outline" })}>
            Return home
          </Link>
        </CardFooter>
      </Card>
    </section>
  );
}
