import { MongoClient, type Collection, type Db, type Document } from "mongodb";

const DB_NAME = "lark";

export const Collections = {
  USERS: "users",
  PROJECTS: "projects",
  BLOGS: "blogs",
  TAGS: "tags",
  IDEAS: "ideas",
  PORTFOLIO: "portfolio",
} as const;

export type CollectionName = (typeof Collections)[keyof typeof Collections];

let cachedClient: MongoClient | null = null;

export async function getDatabase(): Promise<Db> {
  // Reuse one connection so each request does not open a new one
  if (cachedClient) {
    return cachedClient.db(DB_NAME);
  }

  // Checked here so that importing this file does not fail during a build
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI environment variable is not defined");
  }

  const client = new MongoClient(uri);
  await client.connect();
  cachedClient = client;

  return client.db(DB_NAME);
}

export async function getCollection<T extends Document>(
  name: CollectionName,
): Promise<Collection<T>> {
  const db = await getDatabase();
  return db.collection<T>(name);
}

export async function closeDatabaseConnection(): Promise<void> {
  if (!cachedClient) {
    return;
  }

  await cachedClient.close();
  cachedClient = null;
}

// MongoDB has no migrations here: creating an index that already exists does nothing
export async function initializeDatabase(): Promise<void> {
  const db = await getDatabase();

  const users = db.collection(Collections.USERS);
  await users.createIndex({ email: 1 }, { unique: true });

  const projects = db.collection(Collections.PROJECTS);
  await projects.createIndex({ slug: 1 }, { unique: true });
  await projects.createIndex({ published: 1 });
  await projects.createIndex({ technologies: 1 });

  const blogs = db.collection(Collections.BLOGS);
  await blogs.createIndex({ slug: 1 }, { unique: true });
  await blogs.createIndex({ published: 1 });
  await blogs.createIndex({ tags: 1 });

  const tags = db.collection(Collections.TAGS);
  await tags.createIndex({ name: 1 }, { unique: true });

  const ideas = db.collection(Collections.IDEAS);
  await ideas.createIndex({ status: 1 });
  await ideas.createIndex({ createdAt: -1 });
  await ideas.createIndex({ priorityOrder: -1 });
  await ideas.createIndex({ deletedAt: 1 });
}
