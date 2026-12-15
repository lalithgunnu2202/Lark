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

const globalForMongo = globalThis as typeof globalThis & {
  _larkMongoClient?: MongoClient;
  _larkMongoClientPromise?: Promise<MongoClient>;
};

export async function getDatabase(): Promise<Db> {
  // Reuse one client and in-flight connection promise across concurrent requests and HMR reloads
  if (globalForMongo._larkMongoClient) {
    return globalForMongo._larkMongoClient.db(DB_NAME);
  }

  // Checked here so that importing this file does not fail during a build
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI environment variable is not defined");
  }

  if (!globalForMongo._larkMongoClientPromise) {
    const client = new MongoClient(uri, {
      serverSelectionTimeoutMS: 5000,
      connectTimeoutMS: 5000,
    });
    globalForMongo._larkMongoClientPromise = client
      .connect()
      .then((connectedClient) => {
        globalForMongo._larkMongoClient = connectedClient;
        return connectedClient;
      })
      .catch((error: unknown) => {
        globalForMongo._larkMongoClientPromise = undefined;
        throw error;
      });
  }

  const connectedClient = await globalForMongo._larkMongoClientPromise;
  return connectedClient.db(DB_NAME);
}

export async function getCollection<T extends Document>(
  name: CollectionName,
): Promise<Collection<T>> {
  const db = await getDatabase();
  return db.collection<T>(name);
}

export async function closeDatabaseConnection(): Promise<void> {
  const activeClient = globalForMongo._larkMongoClient;
  globalForMongo._larkMongoClient = undefined;
  globalForMongo._larkMongoClientPromise = undefined;

  if (!activeClient) {
    return;
  }

  await activeClient.close();
}

// MongoDB has no migrations here: creating an index that already exists does nothing
export async function initializeDatabase(): Promise<void> {
  const db = await getDatabase();

  const users = db.collection(Collections.USERS);
  await users.createIndex({ email: 1 }, { unique: true });

  const projects = db.collection(Collections.PROJECTS);
  await projects.createIndex({ slug: 1 }, { unique: true });
  await projects.createIndex({ published: 1 });
  await projects.createIndex({ published: 1, createdAt: -1 });
  await projects.createIndex({ updatedAt: -1, createdAt: -1 });
  await projects.createIndex({ technologies: 1 });

  const blogs = db.collection(Collections.BLOGS);
  await blogs.createIndex({ slug: 1 }, { unique: true });
  await blogs.createIndex({ published: 1 });
  await blogs.createIndex({ published: 1, publishedAt: -1, createdAt: -1 });
  await blogs.createIndex({ published: 1, projectIds: 1, publishedAt: -1, createdAt: -1 });
  await blogs.createIndex({ updatedAt: -1, createdAt: -1 });
  await blogs.createIndex({ tags: 1 });

  const tags = db.collection(Collections.TAGS);
  await tags.createIndex({ name: 1 }, { unique: true });

  const ideas = db.collection(Collections.IDEAS);
  await ideas.createIndex({ status: 1 });
  await ideas.createIndex({ createdAt: -1 });
  await ideas.createIndex({ priorityOrder: -1 });
  await ideas.createIndex({ deletedAt: 1 });
}
