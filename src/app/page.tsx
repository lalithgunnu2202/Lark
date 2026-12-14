import Link from "next/link";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col">
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <h1 className="text-xl font-bold">Lark Builds</h1>
          <nav className="flex items-center gap-6">
            <Link href="/projects" className="text-sm font-medium transition-colors hover:text-primary">
              Projects
            </Link>
            <Link href="/blog" className="text-sm font-medium transition-colors hover:text-primary">
              Blog
            </Link>
          </nav>
        </div>
      </header>

      <section className="flex-1 flex items-center justify-center px-4 py-20">
        <div className="max-w-3xl text-center">
          <h2 className="mb-6 text-4xl font-bold tracking-tight sm:text-5xl md:text-6xl">
            Engineering Portfolio & Technical Blog
          </h2>
          <p className="mb-8 text-lg text-muted-foreground sm:text-xl">
            Documenting projects, experiments, and problem-solving across software engineering.
          </p>
          <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
            <Link
              href="/projects"
              className="rounded-md bg-primary px-6 py-3 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              View Projects
            </Link>
            <Link
              href="/blog"
              className="rounded-md border border-input bg-background px-6 py-3 text-sm font-medium hover:bg-accent"
            >
              Read Blog
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t py-8 px-4">
        <div className="container mx-auto flex flex-col items-center justify-between gap-4 text-sm text-muted-foreground sm:flex-row">
          <p>Lark Builds — Personal Engineering Portfolio</p>
          <div className="flex items-center gap-4">
            <a href="#" className="transition-colors hover:text-primary">
              GitHub
            </a>
            <a href="#" className="transition-colors hover:text-primary">
              LinkedIn
            </a>
            <a href="#" className="transition-colors hover:text-primary">
              Email
            </a>
          </div>
        </div>
      </footer>
    </main>
  );
}