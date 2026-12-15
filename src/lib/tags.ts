import { cacheLife, cacheTag } from "next/cache";
import { MongoError } from "mongodb";
import { Collections, getCollection } from "@/lib/db";
import {
  TAG_CATEGORIES,
  TAG_CATEGORY_LABELS,
  type GroupedTags,
  type TagCategory,
  type TagItem,
} from "@/lib/discovery";
import type { Tag } from "@/types/models";

export {
  TAG_CATEGORIES,
  TAG_CATEGORY_LABELS,
  type GroupedTags,
  type TagCategory,
  type TagItem,
};

export class TagStorageError extends Error {
  constructor(message = "Database storage is currently unavailable.") {
    super(message);
    this.name = "TagStorageError";
  }
}

function cleanText(value: unknown): string {
  if (typeof value !== "string") {
    return "";
  }
  return value.trim();
}

function isTagCategory(value: unknown): value is TagCategory {
  return value === "technology" || value === "domain" || value === "topic";
}

function normalizeTag(doc: Tag): TagItem | null {
  const id = doc._id ? doc._id.toString() : "";
  const name = cleanText(doc.name);

  if (!id || !name || !isTagCategory(doc.category)) {
    return null;
  }

  return {
    id,
    name,
    category: doc.category,
  };
}

export async function getTags(): Promise<TagItem[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("tags");

  if (!process.env.MONGODB_URI) {
    return [];
  }

  try {
    const collection = await getCollection<Tag>(Collections.TAGS);
    const docs = await collection.find({}).sort({ name: 1 }).toArray();

    const tags: TagItem[] = [];
    for (const doc of docs) {
      const normalized = normalizeTag(doc);
      if (normalized) {
        tags.push(normalized);
      }
    }
    return tags;
  } catch (error: unknown) {
    if (error instanceof MongoError) {
      console.error("Failed to fetch tags from MongoDB:", error.message);
      throw new TagStorageError();
    }
    throw error;
  }
}

export function buildTagCategoryMap(
  tags: readonly TagItem[],
): Map<string, TagCategory> {
  const categoryMap = new Map<string, TagCategory>();
  for (const tag of tags) {
    categoryMap.set(tag.name.toLowerCase(), tag.category);
  }
  return categoryMap;
}

export function groupAvailableTags(
  tagNames: readonly string[],
  categoryMap: Map<string, TagCategory>,
  fallbackCategory: TagCategory,
): GroupedTags {
  const grouped: GroupedTags = {
    technology: [],
    domain: [],
    topic: [],
  };
  const seen = new Set<string>();

  for (const rawName of tagNames) {
    const name = rawName.trim();
    const key = name.toLowerCase();
    if (!name || seen.has(key)) {
      continue;
    }

    seen.add(key);
    const category = categoryMap.get(key) ?? fallbackCategory;
    grouped[category].push(name);
  }

  grouped.technology.sort((a, b) => a.localeCompare(b));
  grouped.domain.sort((a, b) => a.localeCompare(b));
  grouped.topic.sort((a, b) => a.localeCompare(b));

  return grouped;
}
