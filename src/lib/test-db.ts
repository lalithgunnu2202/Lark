// Run with: npx tsx --env-file=.env src/lib/test-db.ts
import { closeDatabaseConnection, getDatabase, initializeDatabase } from "./db";

async function checkDatabase(): Promise<void> {
  await initializeDatabase();
  console.log("Indexes are in place");

  // A separate collection keeps test records away from real content
  const db = await getDatabase();
  const checks = db.collection("healthchecks");

  const inserted = await checks.insertOne({ createdAt: new Date() });
  const found = await checks.findOne({ _id: inserted.insertedId });
  await checks.deleteOne({ _id: inserted.insertedId });

  if (!found) {
    throw new Error("The test record was written but could not be read back");
  }
  console.log("Stored, read and removed a test record");
}

async function main(): Promise<void> {
  try {
    await checkDatabase();
  } finally {
    await closeDatabaseConnection();
  }
}

main().catch((error: unknown) => {
  console.error("Database check failed:", error);
  process.exitCode = 1;
});
