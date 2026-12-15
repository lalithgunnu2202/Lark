import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { ProjectSummary } from "@/lib/projects";

interface ProjectCardProps {
  project: ProjectSummary;
}

export function ProjectCard({ project }: ProjectCardProps) {
  return (
    <article className="h-full">
      <Card className="flex h-full flex-col justify-between">
        <CardHeader>
          <CardTitle>{project.title}</CardTitle>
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
      </Card>
    </article>
  );
}
