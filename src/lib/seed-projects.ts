// Run with: npx tsx --env-file=.env src/lib/seed-projects.ts
import type { Project } from "../types/models";
import {
  closeDatabaseConnection,
  Collections,
  getCollection,
  initializeDatabase,
} from "./db";

const SAMPLE_PROJECTS: Omit<Project, "_id">[] = [
  {
    title: "Sample Project: CLI Task Runner",
    slug: "sample-cli-task-runner",
    summary:
      "Sample record demonstrating a lightweight command-line runner for local build checks and task automation.",
    content:
      "Sample project record seeded for Phase 1.2 archive verification. Replace with real project documentation in Phase 2.",
    technologies: ["TypeScript", "Node.js", "CLI"],
    published: true,
    createdAt: new Date("2026-03-01T10:00:00.000Z"),
    updatedAt: new Date("2026-03-01T10:00:00.000Z"),
  },
  {
    title: "Sample Project: Markdown Notes Viewer",
    slug: "sample-markdown-notes-viewer",
    summary:
      "Sample record illustrating a structured document reader with clean typography and tag organization.",
    content:
      "Sample project record seeded for Phase 1.2 archive verification. Replace with real project documentation in Phase 2.",
    technologies: ["Next.js", "React", "Tailwind CSS"],
    published: true,
    createdAt: new Date("2026-02-15T10:00:00.000Z"),
    updatedAt: new Date("2026-02-15T10:00:00.000Z"),
  },
  {
    title: "Sample Project: Service Health Monitor",
    slug: "sample-service-health-monitor",
    summary:
      "Sample record showing periodic endpoint checks, status persistence, and concise diagnostic reporting.",
    content:
      "Sample project record seeded for Phase 1.2 archive verification. Replace with real project documentation in Phase 2.",
    technologies: ["TypeScript", "MongoDB", "REST API"],
    published: true,
    createdAt: new Date("2026-01-20T10:00:00.000Z"),
    updatedAt: new Date("2026-01-20T10:00:00.000Z"),
  },
];

async function seedSampleProjects(): Promise<void> {
  await initializeDatabase();
  const collection = await getCollection<Project>(Collections.PROJECTS);

  let insertedCount = 0;
  let existingCount = 0;

  for (const project of SAMPLE_PROJECTS) {
    const result = await collection.updateOne(
      { slug: project.slug },
      { $setOnInsert: project },
      { upsert: true },
    );

    if (result.upsertedCount > 0) {
      insertedCount += 1;
    } else {
      existingCount += 1;
    }
  }

  console.log(
    `Sample projects ready: ${insertedCount} inserted, ${existingCount} already present.`,
  );
}

async function main(): Promise<void> {
  try {
    await seedSampleProjects();
  } finally {
    await closeDatabaseConnection();
  }
}

main().catch((error: unknown) => {
  console.error("Failed to seed sample projects:", error);
  process.exitCode = 1;
});
