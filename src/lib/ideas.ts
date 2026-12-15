import { MongoError, ObjectId, type Collection } from "mongodb";
import { Collections, getCollection } from "@/lib/db";
import type { IdeaInput } from "@/lib/idea-schema";
import type { Idea, IdeaStatus } from "@/types/models";

export interface IdeaRecord {
  id: string;
  title: string;
  description?: string;
  tags: string[];
  status: IdeaStatus;
  priorityOrder: number;
  deletedAt?: string;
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

function toOptionalIsoTimestamp(value: unknown): string | undefined {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString();
  }
  return undefined;
}

function cleanPriorityOrder(value: unknown, fallbackTimestamp: number): number {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  return fallbackTimestamp;
}

function normalizeIdea(doc: Idea): IdeaRecord | null {
  const id = doc._id ? doc._id.toString() : "";
  const title = cleanText(doc.title);

  if (!id || !title) {
    return null;
  }

  const createdAt = toIsoTimestamp(doc.createdAt);
  const createdTimestamp = Date.parse(createdAt);
  const fallbackOrder = Number.isNaN(createdTimestamp) ? 0 : createdTimestamp;
  const deletedAt = toOptionalIsoTimestamp(doc.deletedAt);

  return {
    id,
    title,
    description: cleanOptionalText(doc.description),
    tags: cleanTags(doc.tags),
    status: cleanStatus(doc.status),
    priorityOrder: cleanPriorityOrder(doc.priorityOrder, fallbackOrder),
    ...(deletedAt ? { deletedAt } : {}),
    createdAt,
    updatedAt: toIsoTimestamp(doc.updatedAt),
  };
}

async function getMaxPriorityOrder(collection: Collection<Idea>): Promise<number> {
  const [topByPriorityDocs, topByCreatedDocs] = await Promise.all([
    collection
      .find(
        { priorityOrder: { $exists: true } },
        { projection: { priorityOrder: 1 } },
      )
      .sort({ priorityOrder: -1 })
      .limit(1)
      .toArray(),
    collection
      .find({}, { projection: { createdAt: 1 } })
      .sort({ createdAt: -1 })
      .limit(1)
      .toArray(),
  ]);

  const topPriority = topByPriorityDocs[0]?.priorityOrder;
  const maxPriority =
    typeof topPriority === "number" && Number.isFinite(topPriority)
      ? topPriority
      : 0;

  const topCreated = topByCreatedDocs[0]?.createdAt;
  const maxCreated =
    topCreated instanceof Date && !Number.isNaN(topCreated.getTime())
      ? topCreated.getTime()
      : 0;

  return Math.max(maxPriority, maxCreated);
}

function compareIdeasByPriority(left: IdeaRecord, right: IdeaRecord): number {
  if (right.priorityOrder !== left.priorityOrder) {
    return right.priorityOrder - left.priorityOrder;
  }
  const rightCreated = Date.parse(right.createdAt) || 0;
  const leftCreated = Date.parse(left.createdAt) || 0;
  if (rightCreated !== leftCreated) {
    return rightCreated - leftCreated;
  }
  return right.id.localeCompare(left.id);
}

export async function createIdea(input: IdeaInput): Promise<IdeaRecord> {
  if (!process.env.MONGODB_URI) {
    throw new IdeaStorageError("MONGODB_URI is not configured.");
  }

  try {
    const collection = await getCollection<Idea>(Collections.IDEAS);
    const now = new Date();
    const maxOrder = await getMaxPriorityOrder(collection);
    const priorityOrder = Math.max(now.getTime(), maxOrder + 1);
    const document: Idea = {
      title: input.title,
      ...(input.description ? { description: input.description } : {}),
      tags: input.tags,
      status: "not-started",
      priorityOrder,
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

    ideas.sort(compareIdeasByPriority);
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

export async function softDeleteIdea(id: string): Promise<IdeaRecord | null> {
  if (!process.env.MONGODB_URI) {
    throw new IdeaStorageError("MONGODB_URI is not configured.");
  }

  const objectId = parseIdeaObjectId(id);

  try {
    const collection = await getCollection<Idea>(Collections.IDEAS);
    const now = new Date();
    const updatedDoc = await collection.findOneAndUpdate(
      { _id: objectId },
      {
        $set: {
          deletedAt: now,
          updatedAt: now,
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
      console.error("Failed to delete idea in MongoDB:", error.message);
      throw new IdeaStorageError();
    }
    throw error;
  }
}

export async function restoreIdea(id: string): Promise<IdeaRecord | null> {
  if (!process.env.MONGODB_URI) {
    throw new IdeaStorageError("MONGODB_URI is not configured.");
  }

  const objectId = parseIdeaObjectId(id);

  try {
    const collection = await getCollection<Idea>(Collections.IDEAS);
    const now = new Date();
    const maxOrder = await getMaxPriorityOrder(collection);
    // Keep restored ideas at the top rather than dropping them down
    const topPriorityOrder = Math.max(now.getTime(), maxOrder + 1);

    const updatedDoc = await collection.findOneAndUpdate(
      { _id: objectId },
      {
        $unset: { deletedAt: "" },
        $set: {
          priorityOrder: topPriorityOrder,
          updatedAt: now,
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
      console.error("Failed to restore idea in MongoDB:", error.message);
      throw new IdeaStorageError();
    }
    throw error;
  }
}

export async function reorderIdeas(
  orderedIds: readonly string[],
): Promise<IdeaRecord[]> {
  if (!process.env.MONGODB_URI) {
    throw new IdeaStorageError("MONGODB_URI is not configured.");
  }

  const seen = new Set<string>();
  const objectIds: ObjectId[] = [];
  for (const rawId of orderedIds) {
    const objectId = parseIdeaObjectId(rawId);
    const key = objectId.toString();
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    objectIds.push(objectId);
  }

  if (objectIds.length === 0) {
    return getAllIdeas();
  }

  try {
    const collection = await getCollection<Idea>(Collections.IDEAS);
    const now = new Date();
    const maxOrder = await getMaxPriorityOrder(collection);
    const baseOrder = Math.max(now.getTime(), maxOrder) + objectIds.length;

    const operations = objectIds.map((objectId, index) => ({
      updateOne: {
        filter: { _id: objectId, deletedAt: { $exists: false } },
        update: {
          $set: {
            priorityOrder: baseOrder - index,
            updatedAt: now,
          },
        },
      },
    }));

    await collection.bulkWrite(operations, { ordered: false });
    return getAllIdeas();
  } catch (error: unknown) {
    if (error instanceof MongoError) {
      console.error("Failed to reorder ideas in MongoDB:", error.message);
      throw new IdeaStorageError();
    }
    throw error;
  }
}
