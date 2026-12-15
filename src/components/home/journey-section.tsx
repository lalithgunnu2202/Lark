interface JourneySectionProps {
  journey: string[];
}

export function JourneySection({ journey }: JourneySectionProps) {
  return (
    <section
      aria-labelledby="engineering-journey-heading"
      className="border-t bg-muted/30 py-12 sm:py-16"
    >
      <div className="mx-auto w-full max-w-5xl px-4 sm:px-6">
        <div className="mb-8 max-w-2xl">
          <p className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
            Engineering Journey
          </p>
          <h2
            id="engineering-journey-heading"
            className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl"
          >
            How the Work Evolves
          </h2>
          <p className="mt-2 text-sm text-muted-foreground sm:text-base">
            Key milestones and current direction across projects and technical writing.
          </p>
        </div>

        <ol className="ml-1.5 space-y-6 border-l pl-6 sm:ml-0">
          {journey.map((entry, index) => (
            <li key={`${index}-${entry}`} className="relative">
              <span
                className="absolute -left-[29px] top-1.5 h-2.5 w-2.5 rounded-full border bg-background"
                aria-hidden="true"
              />
              <p className="font-mono text-xs text-muted-foreground">
                {String(index + 1).padStart(2, "0")}
              </p>
              <p className="mt-1 max-w-2xl text-sm leading-relaxed sm:text-base">
                {entry}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
