import type { Metadata } from "next";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Page Not Found — Lark Builds",
  description: "The requested page could not be found.",
};

export default function NotFound() {
  return (
    <section className="mx-auto flex w-full max-w-5xl flex-1 items-center justify-center px-4 py-16 sm:px-6">
      <Card className="w-full max-w-md">
        <CardHeader>
          <p className="text-sm font-mono text-muted-foreground">404</p>
          <CardTitle>Page not found</CardTitle>
          <CardDescription>
            The page you are looking for does not exist or may have moved.
          </CardDescription>
        </CardHeader>
        <CardFooter className="flex-wrap">
          <Link href="/" className={buttonVariants({ variant: "primary" })}>
            Return home
          </Link>
          <Link href="/projects" className={buttonVariants({ variant: "outline" })}>
            Projects
          </Link>
          <Link href="/blog" className={buttonVariants({ variant: "outline" })}>
            Blog
          </Link>
        </CardFooter>
      </Card>
    </section>
  );
}
