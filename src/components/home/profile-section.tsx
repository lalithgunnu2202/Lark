import { Code2, Compass } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface ProfileSectionProps {
  interests: string[];
  skills: string[];
}

export function ProfileSection({ interests, skills }: ProfileSectionProps) {
  return (
    <section
      aria-labelledby="technical-profile-heading"
      className="py-12 sm:py-16"
    >
      <div className="mx-auto w-full max-w-5xl px-4 sm:px-6">
        <div className="mb-8 max-w-2xl">
          <p className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
            Technical Profile
          </p>
          <h2
            id="technical-profile-heading"
            className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl"
          >
            Interests &amp; Core Capabilities
          </h2>
          <p className="mt-2 text-sm text-muted-foreground sm:text-base">
            Areas of engineering focus and the core technologies used across builds.
          </p>
        </div>

        <div className="grid gap-4 sm:gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <div className="mb-1 flex items-center gap-2 text-muted-foreground">
                <Compass className="h-4 w-4" aria-hidden="true" />
                <span className="font-mono text-xs uppercase tracking-wider">Focus</span>
              </div>
              <CardTitle>Technical Interests</CardTitle>
              <CardDescription>
                Topics, systems, and problem spaces explored in ongoing work.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2.5 text-sm">
                {interests.map((interest) => (
                  <li key={interest} className="flex items-start gap-2.5">
                    <span
                      className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-muted-foreground"
                      aria-hidden="true"
                    />
                    <span>{interest}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="mb-1 flex items-center gap-2 text-muted-foreground">
                <Code2 className="h-4 w-4" aria-hidden="true" />
                <span className="font-mono text-xs uppercase tracking-wider">Stack</span>
              </div>
              <CardTitle>Skills &amp; Technologies</CardTitle>
              <CardDescription>
                Languages, frameworks, and tools applied in day-to-day builds.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {skills.map((skill) => (
                  <Badge key={skill} variant="secondary">
                    {skill}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
}
