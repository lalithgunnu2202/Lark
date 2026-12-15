import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function Home() {
  return (
    <section className="mx-auto flex w-full max-w-5xl flex-1 items-center justify-center px-4 py-20 sm:px-6">
      <div className="max-w-3xl text-center">
        <h1 className="mb-6 text-4xl font-bold tracking-tight sm:text-5xl md:text-6xl">
          Engineering Portfolio & Technical Blog
        </h1>
        <p className="mb-8 text-lg text-muted-foreground sm:text-xl">
          Documenting projects, experiments, and problem-solving across software engineering.
        </p>
        <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
          <Link href="/projects" className={buttonVariants({ variant: "primary", size: "lg" })}>
            View Projects
          </Link>
          <Link href="/blog" className={buttonVariants({ variant: "outline", size: "lg" })}>
            Read Blog
          </Link>
        </div>
      </div>
    </section>
  );
}