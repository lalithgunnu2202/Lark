import type { Metadata } from "next";
import Link from "next/link";
import { ProjectCard } from "@/components/projects/project-card";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getPublishedProjects } from "@/lib/projects";

export const metadata: Metadata = {
  title: "Projects — Lark Builds",
  description: "Engineering projects, experiments, and implementation notes.",
};

export default async function ProjectsPage() {
  const projects = await getPublishedProjects();

  return (
    <section
      aria-labelledby="projects-archive-heading"
      className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-6"
    >
      <div className="mb-8 max-w-2xl">
        <p className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
          Archive
        </p>
        <h1
          id="projects-archive-heading"
          className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl"
        >
          Projects
        </h1>
        <p className="mt-2 text-muted-foreground">
          Selected software builds, technical experiments, and architectural notes.
        </p>
      </div>

      {projects.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>No published projects yet</CardTitle>
            <CardDescription>
              Published project records will appear here once added to the archive.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/" className={buttonVariants({ variant: "outline", size: "sm" })}>
              Back to home
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      )}
    </section>
  );
}
