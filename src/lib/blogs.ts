import { cacheLife, cacheTag } from "next/cache";
import { MongoError, ObjectId } from "mongodb";
import { isValidBlogSlug, type BlogInput } from "@/lib/blog-schema";
import { Collections, getCollection } from "@/lib/db";
import { formatBlogDate } from "@/lib/discovery";
import type { Blog, Project } from "@/types/models";

export { formatBlogDate };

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

export interface AdminBlogRecord extends BlogDetail {
  projectIds: string[];
  published: boolean;
  createdAt: string;
}

export class DuplicateBlogSlugError extends Error {
  constructor(slug: string) {
    super(`An article with slug "${slug}" already exists.`);
    this.name = "DuplicateBlogSlugError";
  }
}

export class InvalidBlogIdError extends Error {
  constructor() {
    super("Invalid article identifier.");
    this.name = "InvalidBlogIdError";
  }
}

export class InvalidAssociatedProjectError extends Error {
  constructor(message = "One or more selected projects do not exist.") {
    super(message);
    this.name = "InvalidAssociatedProjectError";
  }
}

export class BlogStorageError extends Error {
  constructor(message = "Database storage is currently unavailable.") {
    super(message);
    this.name = "BlogStorageError";
  }
}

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

const BLOG_SUMMARY_PROJECTION = {
  title: 1,
  slug: 1,
  summary: 1,
  tags: 1,
  publishedAt: 1,
  createdAt: 1,
  readingTimeMinutes: 1,
} as const;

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

function resolveReadingTimeMinutes(doc: Blog): number | null {
  if (
    typeof doc.readingTimeMinutes === "number" &&
    Number.isFinite(doc.readingTimeMinutes) &&
    doc.readingTimeMinutes >= 1
  ) {
    return Math.round(doc.readingTimeMinutes);
  }
  if (typeof doc.content === "string") {
    return estimateReadingTimeMinutes(cleanText(doc.content));
  }
  return null;
}

function normalizeBlogSummary(
  doc: Blog,
  fallbackReadingTime?: number,
): BlogSummary | null {
  const id = doc._id ? doc._id.toString() : "";
  const title = cleanText(doc.title);
  const slug = cleanText(doc.slug);
  const summary = cleanText(doc.summary);

  if (!id || !title || !slug) {
    return null;
  }

  const readingTimeMinutes =
    resolveReadingTimeMinutes(doc) ?? fallbackReadingTime ?? 1;

  return {
    id,
    title,
    slug,
    summary,
    tags: cleanTags(doc.tags),
    publishedAt: resolvePublishedAt(doc),
    readingTimeMinutes,
  };
}

async function normalizeBlogSummariesWithReadingTime(
  collection: Awaited<ReturnType<typeof getCollection<Blog>>>,
  docs: readonly Blog[],
): Promise<BlogSummary[]> {
  const missingContentIds: ObjectId[] = [];
  for (const doc of docs) {
    if (doc._id && resolveReadingTimeMinutes(doc) === null) {
      missingContentIds.push(doc._id);
    }
  }

  const fallbackById = new Map<string, number>();
  if (missingContentIds.length > 0) {
    const contentDocs = await collection
      .find(
        { _id: { $in: missingContentIds } },
        { projection: { content: 1 } },
      )
      .toArray();
    for (const contentDoc of contentDocs) {
      if (contentDoc._id) {
        fallbackById.set(
          contentDoc._id.toString(),
          estimateReadingTimeMinutes(cleanText(contentDoc.content)),
        );
      }
    }
  }

  const blogs: BlogSummary[] = [];
  for (const doc of docs) {
    const docId = doc._id ? doc._id.toString() : "";
    const normalized = normalizeBlogSummary(doc, fallbackById.get(docId));
    if (normalized) {
      blogs.push(normalized);
    }
  }
  return blogs;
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

function cleanProjectIds(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  const seen = new Set<string>();
  const cleaned: string[] = [];

  for (const item of value) {
    let id = "";
    if (item instanceof ObjectId) {
      id = item.toString();
    } else if (typeof item === "string" && ObjectId.isValid(item.trim())) {
      id = item.trim();
    }

    if (!id || seen.has(id)) {
      continue;
    }
    seen.add(id);
    cleaned.push(id);
  }

  return cleaned;
}

function normalizeAdminBlog(doc: Blog): AdminBlogRecord | null {
  const detail = normalizeBlogDetail(doc);
  if (!detail) {
    return null;
  }

  return {
    ...detail,
    projectIds: cleanProjectIds(doc.projectIds),
    published: doc.published === true,
    createdAt: toIsoTimestamp(doc.createdAt),
  };
}

function isDuplicateKeyError(error: unknown): boolean {
  return error instanceof MongoError && error.code === 11000;
}

function parseBlogObjectId(id: string): ObjectId {
  const trimmed = cleanText(id);
  if (!ObjectId.isValid(trimmed)) {
    throw new InvalidBlogIdError();
  }
  return new ObjectId(trimmed);
}

async function resolveVerifiedProjectObjectIds(
  projectIds: readonly string[],
): Promise<ObjectId[]> {
  if (projectIds.length === 0) {
    return [];
  }

  const objectIds: ObjectId[] = [];
  for (const id of projectIds) {
    if (!ObjectId.isValid(id)) {
      throw new InvalidAssociatedProjectError("Invalid project identifier.");
    }
    objectIds.push(new ObjectId(id));
  }

  const projectsCollection = await getCollection<Project>(Collections.PROJECTS);
  const existingProjects = await projectsCollection
    .find({ _id: { $in: objectIds } }, { projection: { _id: 1 } })
    .toArray();

  if (existingProjects.length !== objectIds.length) {
    throw new InvalidAssociatedProjectError();
  }

  return objectIds;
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
      .find({ published: true }, { projection: BLOG_SUMMARY_PROJECTION })
      .sort({ publishedAt: -1, createdAt: -1 })
      .toArray();

    return await normalizeBlogSummariesWithReadingTime(collection, docs);
  } catch (error: unknown) {
    if (error instanceof MongoError) {
      console.error("Failed to fetch blogs from MongoDB:", error.message);
      throw new BlogStorageError();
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
  if (!isValidBlogSlug(normalizedSlug) || !process.env.MONGODB_URI) {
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
      throw new BlogStorageError();
    }
    throw error;
  }
}

export async function getPublishedBlogsByProjectId(
  projectId: string,
): Promise<BlogSummary[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("blogs");

  const normalizedId = cleanText(projectId);
  if (
    !normalizedId ||
    !ObjectId.isValid(normalizedId) ||
    !process.env.MONGODB_URI
  ) {
    return [];
  }

  try {
    const collection = await getCollection<Blog>(Collections.BLOGS);
    const docs = await collection
      .find(
        {
          published: true,
          projectIds: new ObjectId(normalizedId),
        },
        { projection: BLOG_SUMMARY_PROJECTION },
      )
      .sort({ publishedAt: -1, createdAt: -1 })
      .toArray();

    return await normalizeBlogSummariesWithReadingTime(collection, docs);
  } catch (error: unknown) {
    if (error instanceof MongoError) {
      console.error("Failed to fetch related blogs from MongoDB:", error.message);
      throw new BlogStorageError();
    }
    throw error;
  }
}

export async function getAllAdminBlogs(): Promise<AdminBlogRecord[]> {
  if (!process.env.MONGODB_URI) {
    throw new BlogStorageError("MONGODB_URI is not configured.");
  }

  try {
    const collection = await getCollection<Blog>(Collections.BLOGS);
    const docs = await collection
      .find({})
      .sort({ updatedAt: -1, createdAt: -1 })
      .toArray();

    const blogs: AdminBlogRecord[] = [];
    for (const doc of docs) {
      const normalized = normalizeAdminBlog(doc);
      if (normalized) {
        blogs.push(normalized);
      }
    }
    return blogs;
  } catch (error: unknown) {
    if (error instanceof MongoError) {
      console.error("Failed to fetch admin blogs from MongoDB:", error.message);
      throw new BlogStorageError();
    }
    throw error;
  }
}

export async function getAdminBlogById(
  id: string,
): Promise<AdminBlogRecord | null> {
  if (!process.env.MONGODB_URI) {
    throw new BlogStorageError("MONGODB_URI is not configured.");
  }

  const objectId = parseBlogObjectId(id);

  try {
    const collection = await getCollection<Blog>(Collections.BLOGS);
    const doc = await collection.findOne({ _id: objectId });
    if (!doc) {
      return null;
    }
    return normalizeAdminBlog(doc);
  } catch (error: unknown) {
    if (error instanceof MongoError) {
      console.error("Failed to fetch admin blog from MongoDB:", error.message);
      throw new BlogStorageError();
    }
    throw error;
  }
}

export async function createBlog(input: BlogInput): Promise<AdminBlogRecord> {
  if (!process.env.MONGODB_URI) {
    throw new BlogStorageError("MONGODB_URI is not configured.");
  }

  try {
    const collection = await getCollection<Blog>(Collections.BLOGS);
    const existing = await collection.findOne(
      { slug: input.slug },
      { projection: { _id: 1 } },
    );
    if (existing) {
      throw new DuplicateBlogSlugError(input.slug);
    }

    const projectObjectIds = await resolveVerifiedProjectObjectIds(
      input.projectIds,
    );

    const now = new Date();
    const document: Blog = {
      title: input.title,
      slug: input.slug,
      summary: input.summary,
      content: input.content,
      tags: input.tags,
      projectIds: projectObjectIds,
      readingTimeMinutes: estimateReadingTimeMinutes(input.content),
      published: input.published,
      createdAt: now,
      updatedAt: now,
    };

    if (input.published) {
      document.publishedAt = now;
    }

    const result = await collection.insertOne(document);
    const created = normalizeAdminBlog({
      ...document,
      _id: result.insertedId,
    });

    if (!created) {
      throw new BlogStorageError("Created article record could not be normalized.");
    }

    return created;
  } catch (error: unknown) {
    if (isDuplicateKeyError(error)) {
      throw new DuplicateBlogSlugError(input.slug);
    }
    if (error instanceof MongoError) {
      console.error("Failed to create blog in MongoDB:", error.message);
      throw new BlogStorageError();
    }
    throw error;
  }
}

export async function updateBlog(
  id: string,
  input: BlogInput,
): Promise<AdminBlogRecord | null> {
  if (!process.env.MONGODB_URI) {
    throw new BlogStorageError("MONGODB_URI is not configured.");
  }

  const objectId = parseBlogObjectId(id);

  try {
    const collection = await getCollection<Blog>(Collections.BLOGS);
    const existing = await collection.findOne({ _id: objectId });
    if (!existing) {
      return null;
    }

    const conflicting = await collection.findOne(
      { slug: input.slug, _id: { $ne: objectId } },
      { projection: { _id: 1 } },
    );
    if (conflicting) {
      throw new DuplicateBlogSlugError(input.slug);
    }

    const projectObjectIds = await resolveVerifiedProjectObjectIds(
      input.projectIds,
    );

    const now = new Date();
    const setFields: Partial<Blog> = {
      title: input.title,
      slug: input.slug,
      summary: input.summary,
      content: input.content,
      tags: input.tags,
      projectIds: projectObjectIds,
      readingTimeMinutes: estimateReadingTimeMinutes(input.content),
      published: input.published,
      updatedAt: now,
    };

    // Preserve original publication timestamp across edits once published
    if (input.published) {
      const hasValidPublishedAt =
        existing.publishedAt instanceof Date &&
        !Number.isNaN(existing.publishedAt.getTime());
      setFields.publishedAt = hasValidPublishedAt ? existing.publishedAt : now;
    }

    const updatedDoc = await collection.findOneAndUpdate(
      { _id: objectId },
      { $set: setFields },
      { returnDocument: "after" },
    );

    if (!updatedDoc) {
      return null;
    }

    return normalizeAdminBlog(updatedDoc);
  } catch (error: unknown) {
    if (isDuplicateKeyError(error)) {
      throw new DuplicateBlogSlugError(input.slug);
    }
    if (error instanceof MongoError) {
      console.error("Failed to update blog in MongoDB:", error.message);
      throw new BlogStorageError();
    }
    throw error;
  }
}

export async function deleteBlog(id: string): Promise<boolean> {
  if (!process.env.MONGODB_URI) {
    throw new BlogStorageError("MONGODB_URI is not configured.");
  }

  const objectId = parseBlogObjectId(id);

  try {
    const collection = await getCollection<Blog>(Collections.BLOGS);
    const result = await collection.deleteOne({ _id: objectId });
    return result.deletedCount > 0;
  } catch (error: unknown) {
    if (error instanceof MongoError) {
      console.error("Failed to delete blog in MongoDB:", error.message);
      throw new BlogStorageError();
    }
    throw error;
  }
}
