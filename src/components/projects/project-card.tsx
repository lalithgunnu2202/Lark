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
import type { ProjectSummary } from "@/lib/projects";

interface ProjectCardProps {
  project: ProjectSummary;
}

export function ProjectCard({ project }: ProjectCardProps) {
  return (
    <article className="h-full min-w-0">
      <Link
        href={`/projects/${encodeURIComponent(project.slug)}`}
        className="group block h-full rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        <Card className="flex h-full flex-col justify-between transition-all duration-150 group-hover:-translate-y-0.5 group-hover:border-foreground/30 group-hover:shadow-sm group-active:translate-y-0">
          <div>
            <CardHeader>
              <div className="flex items-start justify-between gap-2">
                <CardTitle>{project.title}</CardTitle>
                <ArrowRight
                  className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground"
                  aria-hidden="true"
                />
              </div>
              {project.summary && (
                <CardDescription className="leading-relaxed">
                  {project.summary}
                </CardDescription>
              )}
            </CardHeader>

            {project.technologies.length > 0 && (
              <CardContent>
                <ul
                  aria-label={`Technologies used in ${project.title}`}
                  className="flex flex-wrap gap-2"
                >
                  {project.technologies.map((tech) => (
                    <li key={tech}>
                      <Badge variant="secondary">{tech}</Badge>
                    </li>
                  ))}
                </ul>
              </CardContent>
            )}
          </div>

          <CardFooter className="pt-0">
            <span className="text-xs font-medium text-muted-foreground transition-colors group-hover:text-foreground">
              View project details
            </span>
          </CardFooter>
        </Card>
      </Link>
    </article>
  );
}
