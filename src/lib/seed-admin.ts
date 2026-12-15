// Run with: npx tsx --env-file=.env src/lib/seed-admin.ts --email admin@example.com --password "your-strong-password" --name "Admin"
import { z } from "zod";
import type { User } from "../types/models";
import {
  closeDatabaseConnection,
  Collections,
  getCollection,
  initializeDatabase,
} from "./db";
import { hashPassword } from "./password";

const AdminInputSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(8, "Password must be at least 8 characters"),
  name: z.string().trim().min(1).default("Admin"),
});

function readCliArg(flag: string): string | undefined {
  const index = process.argv.indexOf(flag);
  if (index === -1 || index + 1 >= process.argv.length) {
    return undefined;
  }
  return process.argv[index + 1];
}

async function seedAdminUser(): Promise<void> {
  const rawEmail = readCliArg("--email") ?? process.env.ADMIN_EMAIL;
  const rawPassword = readCliArg("--password") ?? process.env.ADMIN_PASSWORD;
  const rawName = readCliArg("--name") ?? process.env.ADMIN_NAME ?? "Admin";

  const parsed = AdminInputSchema.safeParse({
    email: rawEmail,
    password: rawPassword,
    name: rawName,
  });

  if (!parsed.success) {
    console.error("Invalid admin seed arguments:");
    for (const issue of parsed.error.issues) {
      console.error(`- ${issue.path.join(".") || "input"}: ${issue.message}`);
    }
    console.error(
      'Usage: npx tsx --env-file=.env src/lib/seed-admin.ts --email <email> --password "<min-8-chars>" [--name "<name>"]',
    );
    process.exitCode = 1;
    return;
  }

  await initializeDatabase();

  const users = await getCollection<User>(Collections.USERS);
  const passwordHash = await hashPassword(parsed.data.password);
  const now = new Date();

  const result = await users.updateOne(
    { email: parsed.data.email },
    {
      $set: {
        name: parsed.data.name,
        password: passwordHash,
        updatedAt: now,
      },
      $setOnInsert: {
        email: parsed.data.email,
        createdAt: now,
      },
    },
    { upsert: true },
  );

  if (result.upsertedCount > 0) {
    console.log(`Admin user created for ${parsed.data.email}`);
  } else {
    console.log(`Admin user updated for ${parsed.data.email}`);
  }
}

async function main(): Promise<void> {
  try {
    await seedAdminUser();
  } finally {
    await closeDatabaseConnection();
  }
}

main().catch((error: unknown) => {
  console.error("Failed to seed admin user:", error);
  process.exitCode = 1;
});
