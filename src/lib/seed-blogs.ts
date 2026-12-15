// Run with: npx tsx --env-file=.env src/lib/seed-blogs.ts
import type { Blog } from "../types/models";
import {
  closeDatabaseConnection,
  Collections,
  getCollection,
  initializeDatabase,
} from "./db";

const SAMPLE_BLOGS: Omit<Blog, "_id">[] = [
  {
    title: "Sample Article: Structuring Cached MongoDB Queries",
    slug: "sample-structuring-cached-mongodb-queries",
    summary:
      "Sample record demonstrating long-form technical notes with headings, fenced code blocks, and architecture tradeoffs.",
    content: [
      "## Overview",
      "",
      "Sample article seeded for Phase 1.4 blog verification. Replace with real technical writing in Phase 2.",
      "",
      "Centralizing database queries behind normalized read helpers keeps presentation components focused on layout while preventing raw driver errors from leaking to the UI.",
      "",
      "### Key Principles",
      "",
      "- Normalize documents into serializable view models at the data-access boundary.",
      "- Filter strictly for `published: true` on public routes.",
      "- Tag cached reads so future admin mutations can invalidate only affected entries.",
      "",
      "```ts",
      "export async function getPublishedRecord(slug: string) {",
      '  const normalized = slug.trim();',
      "  if (!normalized) return null;",
      "  return collection.findOne({ slug: normalized, published: true });",
      "}",
      "```",
      "",
      "> Keep database access predictable and easy to trace without hidden side effects.",
    ].join("\n"),
    tags: ["MongoDB", "Next.js", "Architecture"],
    projectIds: [],
    published: true,
    publishedAt: new Date("2026-03-10T09:00:00.000Z"),
    createdAt: new Date("2026-03-10T09:00:00.000Z"),
    updatedAt: new Date("2026-03-10T09:00:00.000Z"),
  },
  {
    title: "Sample Article: Safe Markdown Rendering Checklist",
    slug: "sample-safe-markdown-rendering-checklist",
    summary:
      "Sample record illustrating GitHub-Flavored Markdown tables, inline code, links, and safe HTML handling.",
    content: [
      "## Why Safe Rendering Matters",
      "",
      "Sample article seeded for Phase 1.4 blog verification. Replace with real technical writing in Phase 2.",
      "",
      "Rendering Markdown through a syntax tree avoids `dangerouslySetInnerHTML` and ensures untrusted raw HTML tags are omitted rather than executed.",
      "",
      "### Supported Elements",
      "",
      "| Feature | Status | Notes |",
      "| --- | --- | --- |",
      "| Headings & lists | Supported | Mapped to semantic elements |",
      "| Fenced code blocks | Supported | Horizontally scrollable on mobile |",
      "| GFM tables | Supported | Enabled via `remark-gfm` |",
      "| Unsafe URLs | Blocked | Filtered by `defaultUrlTransform` |",
      "",
      "1. Parse Markdown into an abstract syntax tree.",
      "2. Transform link and image URLs with an allowlist of safe protocols.",
      "3. Map nodes to accessible React components.",
    ].join("\n"),
    tags: ["Markdown", "Security", "React"],
    projectIds: [],
    published: true,
    publishedAt: new Date("2026-02-24T14:30:00.000Z"),
    createdAt: new Date("2026-02-24T14:30:00.000Z"),
    updatedAt: new Date("2026-02-26T10:15:00.000Z"),
  },
  {
    title: "Sample Article: Designing Focused Developer Tools",
    slug: "sample-designing-focused-developer-tools",
    summary:
      "Sample record outlining practical ergonomics for small CLI utilities, clear error reporting, and readable defaults.",
    content: [
      "## Clarity Over Configuration",
      "",
      "Sample article seeded for Phase 1.4 blog verification. Replace with real technical writing in Phase 2.",
      "",
      "Small developer tools succeed when common paths require minimal setup and failure states tell you exactly what went wrong.",
      "",
      "### Checklist for Practical Tooling",
      "",
      "- Fail fast at input boundaries with actionable messages.",
      "- Preserve deterministic exit codes for automation.",
      "- Keep terminal output scannable without noisy banners.",
      "",
      "Read more in the [Projects Archive](/projects) once linked write-ups are enabled.",
    ].join("\n"),
    tags: ["Developer Tooling", "TypeScript", "Design"],
    projectIds: [],
    published: true,
    publishedAt: new Date("2026-02-05T11:00:00.000Z"),
    createdAt: new Date("2026-02-05T11:00:00.000Z"),
    updatedAt: new Date("2026-02-05T11:00:00.000Z"),
  },
];

async function seedSampleBlogs(): Promise<void> {
  await initializeDatabase();
  const collection = await getCollection<Blog>(Collections.BLOGS);

  let insertedCount = 0;
  let existingCount = 0;

  for (const blog of SAMPLE_BLOGS) {
    const result = await collection.updateOne(
      { slug: blog.slug },
      { $setOnInsert: blog },
      { upsert: true },
    );

    if (result.upsertedCount > 0) {
      insertedCount += 1;
    } else {
      existingCount += 1;
    }
  }

  console.log(
    `Sample blogs ready: ${insertedCount} inserted, ${existingCount} already present.`,
  );
}

async function main(): Promise<void> {
  try {
    await seedSampleBlogs();
  } finally {
    await closeDatabaseConnection();
  }
}

main().catch((error: unknown) => {
  console.error("Failed to seed sample blogs:", error);
  process.exitCode = 1;
});
