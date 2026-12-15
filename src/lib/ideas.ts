import { MongoError, ObjectId } from "mongodb";
import { Collections, getCollection } from "@/lib/db";
import type { IdeaInput } from "@/lib/idea-schema";
import type { Idea, IdeaStatus } from "@/types/models";

export interface IdeaRecord {
  id: string;
  title: string;
  description?: string;
  tags: string[];
  status: IdeaStatus;
  createdAt: string;
  updatedAt: string;
}

export class IdeaStorageError extends Error {
  constructor(message = "Database storage is currently unavailable.") {
    super(message);
    this.name = "IdeaStorageError";
  }
}

export class InvalidIdeaIdError extends Error {
  constructor() {
    super("Invalid idea identifier.");
    this.name = "InvalidIdeaIdError";
  }
}

function parseIdeaObjectId(id: string): ObjectId {
  const trimmed = cleanText(id);
  if (!ObjectId.isValid(trimmed)) {
    throw new InvalidIdeaIdError();
  }
  return new ObjectId(trimmed);
}

function cleanText(value: unknown): string {
  if (typeof value !== "string") {
    return "";
  }
  return value.trim();
}

function cleanOptionalText(value: unknown): string | undefined {
  const trimmed = cleanText(value);
  return trimmed.length > 0 ? trimmed : undefined;
}

function cleanTags(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  const seen = new Set<string>();
  const cleaned: string[] = [];

  for (const item of value) {
    if (typeof item !== "string") {
      continue;
    }
    const trimmed = item.trim();
    const key = trimmed.toLowerCase();
    if (!trimmed || seen.has(key)) {
      continue;
    }
    seen.add(key);
    cleaned.push(trimmed);
  }

  return cleaned;
}

function cleanStatus(value: unknown): IdeaStatus {
  if (
    value === "not-started" ||
    value === "not-considering" ||
    value === "started" ||
    value === "done"
  ) {
    return value;
  }
  return "not-started";
}

function toIsoTimestamp(value: unknown): string {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString();
  }
  return new Date(0).toISOString();
}

function normalizeIdea(doc: Idea): IdeaRecord | null {
  const id = doc._id ? doc._id.toString() : "";
  const title = cleanText(doc.title);

  if (!id || !title) {
    return null;
  }

  return {
    id,
    title,
    description: cleanOptionalText(doc.description),
    tags: cleanTags(doc.tags),
    status: cleanStatus(doc.status),
    createdAt: toIsoTimestamp(doc.createdAt),
    updatedAt: toIsoTimestamp(doc.updatedAt),
  };
}

export async function createIdea(input: IdeaInput): Promise<IdeaRecord> {
  if (!process.env.MONGODB_URI) {
    throw new IdeaStorageError("MONGODB_URI is not configured.");
  }

  try {
    const collection = await getCollection<Idea>(Collections.IDEAS);
    const now = new Date();
    const document: Idea = {
      title: input.title,
      ...(input.description ? { description: input.description } : {}),
      tags: input.tags,
      status: "not-started",
      createdAt: now,
      updatedAt: now,
    };

    const result = await collection.insertOne(document);
    const created = normalizeIdea({
      ...document,
      _id: result.insertedId,
    });

    if (!created) {
      throw new IdeaStorageError("Failed to normalize saved idea.");
    }

    return created;
  } catch (error: unknown) {
    if (error instanceof IdeaStorageError) {
      throw error;
    }
    if (error instanceof MongoError) {
      console.error("Failed to create idea in MongoDB:", error.message);
      throw new IdeaStorageError();
    }
    throw error;
  }
}

export async function getAllIdeas(): Promise<IdeaRecord[]> {
  if (!process.env.MONGODB_URI) {
    throw new IdeaStorageError("MONGODB_URI is not configured.");
  }

  try {
    const collection = await getCollection<Idea>(Collections.IDEAS);
    const docs = await collection
      .find({})
      .sort({ createdAt: -1, updatedAt: -1 })
      .toArray();

    const ideas: IdeaRecord[] = [];
    for (const doc of docs) {
      const normalized = normalizeIdea(doc);
      if (normalized) {
        ideas.push(normalized);
      }
    }

    return ideas;
  } catch (error: unknown) {
    if (error instanceof MongoError) {
      console.error("Failed to fetch ideas from MongoDB:", error.message);
      throw new IdeaStorageError();
    }
    throw error;
  }
}

export async function updateIdeaStatus(
  id: string,
  status: IdeaStatus,
): Promise<IdeaRecord | null> {
  if (!process.env.MONGODB_URI) {
    throw new IdeaStorageError("MONGODB_URI is not configured.");
  }

  const objectId = parseIdeaObjectId(id);

  try {
    const collection = await getCollection<Idea>(Collections.IDEAS);
    const updatedDoc = await collection.findOneAndUpdate(
      { _id: objectId },
      {
        $set: {
          status,
          updatedAt: new Date(),
        },
      },
      { returnDocument: "after" },
    );

    if (!updatedDoc) {
      return null;
    }

    return normalizeIdea(updatedDoc);
  } catch (error: unknown) {
    if (error instanceof MongoError) {
      console.error("Failed to update idea status in MongoDB:", error.message);
      throw new IdeaStorageError();
    }
    throw error;
  }
}
