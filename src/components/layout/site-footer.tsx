import Link from "next/link";
import { getPortfolio, getProfessionalLinks } from "@/lib/portfolio";

export async function SiteFooter() {
  const portfolio = await getPortfolio();
  const professionalLinks = getProfessionalLinks(portfolio.links);

  return (
    <footer className="border-t py-8">
      <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-4 px-4 text-center text-sm text-muted-foreground sm:flex-row sm:px-6 sm:text-left">
        <p>{portfolio.name} — Personal Engineering Portfolio</p>
        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
          <Link href="/projects" className="py-1 transition-colors hover:text-foreground">
            Projects
          </Link>
          <Link href="/blog" className="py-1 transition-colors hover:text-foreground">
            Blog
          </Link>
          <Link href="/search" className="py-1 transition-colors hover:text-foreground">
            Search
          </Link>
          {professionalLinks.map((item) => (
            <a
              key={item.key}
              href={item.href}
              target={item.external ? "_blank" : undefined}
              rel={item.external ? "noopener noreferrer" : undefined}
              className="py-1 transition-colors hover:text-foreground"
            >
              {item.label}
            </a>
          ))}
        </div>
      </div>
    </footer>
  );
}
