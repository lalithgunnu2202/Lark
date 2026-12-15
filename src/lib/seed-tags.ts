// Run with: npx tsx --env-file=.env src/lib/seed-tags.ts
import type { Tag } from "../types/models";
import {
  closeDatabaseConnection,
  Collections,
  getCollection,
  initializeDatabase,
} from "./db";

const SAMPLE_TAGS: Omit<Tag, "_id">[] = [
  { name: "TypeScript", category: "technology", createdAt: new Date("2026-01-15T10:00:00.000Z") },
  { name: "Node.js", category: "technology", createdAt: new Date("2026-01-15T10:00:00.000Z") },
  { name: "Next.js", category: "technology", createdAt: new Date("2026-01-15T10:00:00.000Z") },
  { name: "React", category: "technology", createdAt: new Date("2026-01-15T10:00:00.000Z") },
  { name: "Tailwind CSS", category: "technology", createdAt: new Date("2026-01-15T10:00:00.000Z") },
  { name: "MongoDB", category: "technology", createdAt: new Date("2026-01-15T10:00:00.000Z") },
  { name: "Markdown", category: "technology", createdAt: new Date("2026-01-15T10:00:00.000Z") },
  { name: "CLI", category: "domain", createdAt: new Date("2026-01-15T10:00:00.000Z") },
  { name: "REST API", category: "domain", createdAt: new Date("2026-01-15T10:00:00.000Z") },
  { name: "Developer Tooling", category: "domain", createdAt: new Date("2026-01-15T10:00:00.000Z") },
  { name: "Architecture", category: "topic", createdAt: new Date("2026-01-15T10:00:00.000Z") },
  { name: "Security", category: "topic", createdAt: new Date("2026-01-15T10:00:00.000Z") },
  { name: "Design", category: "topic", createdAt: new Date("2026-01-15T10:00:00.000Z") },
];

async function seedSampleTags(): Promise<void> {
  await initializeDatabase();
  const collection = await getCollection<Tag>(Collections.TAGS);

  let insertedCount = 0;
  let existingCount = 0;

  for (const tag of SAMPLE_TAGS) {
    const result = await collection.updateOne(
      { name: tag.name },
      { $setOnInsert: tag },
      { upsert: true },
    );

    if (result.upsertedCount > 0) {
      insertedCount += 1;
    } else {
      existingCount += 1;
    }
  }

  console.log(
    `Sample tags ready: ${insertedCount} inserted, ${existingCount} already present.`,
  );
}

async function main(): Promise<void> {
  try {
    await seedSampleTags();
  } finally {
    await closeDatabaseConnection();
  }
}

main().catch((error: unknown) => {
  console.error("Failed to seed sample tags:", error);
  process.exitCode = 1;
});
