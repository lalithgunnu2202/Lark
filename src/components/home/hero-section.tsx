import Link from "next/link";
import { ArrowRight, ArrowUpRight, Mail } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import type { ProfessionalLinkItem } from "@/lib/portfolio";

interface HeroSectionProps {
  name: string;
  headline: string;
  bio: string;
  professionalLinks: ProfessionalLinkItem[];
}

export function HeroSection({
  name,
  headline,
  bio,
  professionalLinks,
}: HeroSectionProps) {
  return (
    <section
      aria-labelledby="landing-hero-heading"
      className="border-b py-12 sm:py-20"
    >
      <div className="mx-auto w-full max-w-5xl px-4 sm:px-6">
        <div className="max-w-3xl">
          <p className="mb-4 inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-muted-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-foreground" aria-hidden="true" />
            {name}
          </p>

          <h1
            id="landing-hero-heading"
            className="text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl"
          >
            {headline}
          </h1>

          <p className="mt-5 text-base leading-relaxed text-muted-foreground sm:text-lg">
            {bio}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href="/projects"
              className={buttonVariants({ variant: "primary", size: "lg" })}
            >
              View Projects
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/blog"
              className={buttonVariants({ variant: "outline", size: "lg" })}
            >
              Read Blog
            </Link>
          </div>

          {professionalLinks.length > 0 && (
            <ul
              aria-label="Professional links"
              className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 border-t pt-6 text-sm"
            >
              {professionalLinks.map((item) => (
                <li key={item.key}>
                  <a
                    href={item.href}
                    target={item.external ? "_blank" : undefined}
                    rel={item.external ? "noopener noreferrer" : undefined}
                    className="inline-flex items-center gap-1.5 font-medium text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {item.key === "email" ? (
                      <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : null}
                    <span>{item.label}</span>
                    {item.external ? (
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : null}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
