import { cacheLife, cacheTag } from "next/cache";
import { MongoError } from "mongodb";
import { Collections, getCollection } from "@/lib/db";
import type { Blog } from "@/types/models";

export interface BlogSummary {
  id: string;
  title: string;
  slug: string;
  summary: string;
  tags: string[];
  publishedAt: string;
  readingTimeMinutes: number;
}

export interface BlogDetail extends BlogSummary {
  content: string;
  updatedAt: string;
}

const DATE_FORMATTER = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

function cleanText(value: unknown): string {
  if (typeof value !== "string") {
    return "";
  }
  return value.trim();
}

function toIsoTimestamp(value: unknown): string {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString();
  }
  return new Date(0).toISOString();
}

function resolvePublishedAt(doc: Blog): string {
  if (doc.publishedAt instanceof Date && !Number.isNaN(doc.publishedAt.getTime())) {
    return doc.publishedAt.toISOString();
  }
  return toIsoTimestamp(doc.createdAt);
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
    if (!trimmed || seen.has(trimmed)) {
      continue;
    }
    seen.add(trimmed);
    cleaned.push(trimmed);
  }

  return cleaned;
}

function estimateReadingTimeMinutes(content: string): number {
  const words = content
    .trim()
    .split(/\s+/)
    .filter((word) => word.length > 0);
  if (words.length === 0) {
    return 1;
  }
  return Math.max(1, Math.ceil(words.length / 200));
}

function normalizeBlogSummary(doc: Blog): BlogSummary | null {
  const id = doc._id ? doc._id.toString() : "";
  const title = cleanText(doc.title);
  const slug = cleanText(doc.slug);
  const summary = cleanText(doc.summary);
  const content = cleanText(doc.content);

  if (!id || !title || !slug) {
    return null;
  }

  return {
    id,
    title,
    slug,
    summary,
    tags: cleanTags(doc.tags),
    publishedAt: resolvePublishedAt(doc),
    readingTimeMinutes: estimateReadingTimeMinutes(content),
  };
}

function normalizeBlogDetail(doc: Blog): BlogDetail | null {
  const base = normalizeBlogSummary(doc);
  if (!base) {
    return null;
  }

  return {
    ...base,
    content: cleanText(doc.content),
    updatedAt: toIsoTimestamp(doc.updatedAt),
  };
}

export function formatBlogDate(isoString: string): string | null {
  const timestamp = Date.parse(isoString);
  if (Number.isNaN(timestamp) || timestamp <= 0) {
    return null;
  }
  return DATE_FORMATTER.format(new Date(timestamp));
}

export async function getPublishedBlogs(): Promise<BlogSummary[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("blogs");

  if (!process.env.MONGODB_URI) {
    return [];
  }

  try {
    const collection = await getCollection<Blog>(Collections.BLOGS);
    const docs = await collection
      .find({ published: true })
      .sort({ publishedAt: -1, createdAt: -1 })
      .toArray();

    const blogs: BlogSummary[] = [];
    for (const doc of docs) {
      const normalized = normalizeBlogSummary(doc);
      if (normalized) {
        blogs.push(normalized);
      }
    }
    return blogs;
  } catch (error: unknown) {
    if (error instanceof MongoError) {
      console.error("Failed to fetch blogs from MongoDB:", error.message);
      return [];
    }
    throw error;
  }
}

export async function getPublishedBlogBySlug(
  slug: string,
): Promise<BlogDetail | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("blogs");

  const normalizedSlug = cleanText(slug);
  if (!normalizedSlug || !process.env.MONGODB_URI) {
    return null;
  }

  try {
    const collection = await getCollection<Blog>(Collections.BLOGS);
    const doc = await collection.findOne({
      slug: normalizedSlug,
      published: true,
    });

    if (!doc) {
      return null;
    }

    return normalizeBlogDetail(doc);
  } catch (error: unknown) {
    if (error instanceof MongoError) {
      console.error("Failed to fetch blog detail from MongoDB:", error.message);
      return null;
    }
    throw error;
  }
}
