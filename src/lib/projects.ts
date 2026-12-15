import { cacheLife, cacheTag } from "next/cache";
import { MongoError, ObjectId } from "mongodb";
import { Collections, getCollection } from "@/lib/db";
import { isValidProjectSlug, type ProjectInput } from "@/lib/project-schema";
import type { Blog, Project } from "@/types/models";

export interface ProjectSummary {
  id: string;
  title: string;
  slug: string;
  summary: string;
  technologies: string[];
  createdAt: string;
}

export interface ProjectDetail extends ProjectSummary {
  content: string;
  repositoryUrl?: string;
  demoUrl?: string;
  imageUrl?: string;
  updatedAt: string;
}

export interface AdminProjectRecord extends ProjectDetail {
  published: boolean;
}

export interface AdminProjectOption {
  id: string;
  title: string;
  slug: string;
  published: boolean;
}

const PROJECT_SUMMARY_PROJECTION = {
  title: 1,
  slug: 1,
  summary: 1,
  technologies: 1,
  createdAt: 1,
} as const;

export class DuplicateProjectSlugError extends Error {
  constructor(slug: string) {
    super(`A project with slug "${slug}" already exists.`);
    this.name = "DuplicateProjectSlugError";
  }
}

export class InvalidProjectIdError extends Error {
  constructor() {
    super("Invalid project identifier.");
    this.name = "InvalidProjectIdError";
  }
}

export class ProjectStorageError extends Error {
  constructor(message = "Database storage is currently unavailable.") {
    super(message);
    this.name = "ProjectStorageError";
  }
}

function cleanText(value: unknown): string {
  if (typeof value !== "string") {
    return "";
  }
  return value.trim();
}

function cleanOptionalUrl(value: unknown): string | undefined {
  const trimmed = cleanText(value);
  if (!trimmed) {
    return undefined;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
  } catch {
    return undefined;
  }

  return undefined;
}

function cleanOptionalImageUrl(value: unknown): string | undefined {
  const trimmed = cleanText(value);
  if (!trimmed) {
    return undefined;
  }

  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return trimmed;
  }

  return cleanOptionalUrl(trimmed);
}

function toIsoTimestamp(value: unknown): string {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString();
  }
  return new Date(0).toISOString();
}

function cleanTechnologies(value: unknown): string[] {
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

function normalizeProjectSummary(doc: Project): ProjectSummary | null {
  const id = doc._id ? doc._id.toString() : "";
  const title = cleanText(doc.title);
  const slug = cleanText(doc.slug);
  const summary = cleanText(doc.summary);

  if (!id || !title || !slug) {
    return null;
  }

  return {
    id,
    title,
    slug,
    summary,
    technologies: cleanTechnologies(doc.technologies),
    createdAt: toIsoTimestamp(doc.createdAt),
  };
}

function normalizeProjectDetail(doc: Project): ProjectDetail | null {
  const base = normalizeProjectSummary(doc);
  if (!base) {
    return null;
  }

  return {
    ...base,
    content: cleanText(doc.content),
    repositoryUrl: cleanOptionalUrl(doc.repositoryUrl),
    demoUrl: cleanOptionalUrl(doc.demoUrl),
    imageUrl: cleanOptionalImageUrl(doc.imageUrl),
    updatedAt: toIsoTimestamp(doc.updatedAt),
  };
}

function normalizeAdminProject(doc: Project): AdminProjectRecord | null {
  const detail = normalizeProjectDetail(doc);
  if (!detail) {
    return null;
  }

  return {
    ...detail,
    published: doc.published === true,
  };
}

function isDuplicateKeyError(error: unknown): boolean {
  return error instanceof MongoError && error.code === 11000;
}

function parseProjectObjectId(id: string): ObjectId {
  const trimmed = cleanText(id);
  if (!ObjectId.isValid(trimmed)) {
    throw new InvalidProjectIdError();
  }
  return new ObjectId(trimmed);
}

function buildOptionalSetAndUnset(input: ProjectInput): {
  setFields: Partial<Project>;
  unsetFields: Partial<Record<"repositoryUrl" | "demoUrl" | "imageUrl", "">>;
} {
  const setFields: Partial<Project> = {};
  const unsetFields: Partial<Record<"repositoryUrl" | "demoUrl" | "imageUrl", "">> = {};

  if (input.repositoryUrl) {
    setFields.repositoryUrl = input.repositoryUrl;
  } else {
    unsetFields.repositoryUrl = "";
  }

  if (input.demoUrl) {
    setFields.demoUrl = input.demoUrl;
  } else {
    unsetFields.demoUrl = "";
  }

  if (input.imageUrl) {
    setFields.imageUrl = input.imageUrl;
  } else {
    unsetFields.imageUrl = "";
  }

  return { setFields, unsetFields };
}

export async function getPublishedProjects(): Promise<ProjectSummary[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("projects");

  if (!process.env.MONGODB_URI) {
    return [];
  }

  try {
    const collection = await getCollection<Project>(Collections.PROJECTS);
    const docs = await collection
      .find({ published: true }, { projection: PROJECT_SUMMARY_PROJECTION })
      .sort({ createdAt: -1 })
      .toArray();

    const projects: ProjectSummary[] = [];
    for (const doc of docs) {
      const normalized = normalizeProjectSummary(doc);
      if (normalized) {
        projects.push(normalized);
      }
    }
    return projects;
  } catch (error: unknown) {
    if (error instanceof MongoError) {
      console.error("Failed to fetch projects from MongoDB:", error.message);
      throw new ProjectStorageError();
    }
    throw error;
  }
}

export async function getPublishedProjectBySlug(
  slug: string,
): Promise<ProjectDetail | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("projects");

  const normalizedSlug = cleanText(slug);
  if (!isValidProjectSlug(normalizedSlug) || !process.env.MONGODB_URI) {
    return null;
  }

  try {
    const collection = await getCollection<Project>(Collections.PROJECTS);
    const doc = await collection.findOne({
      slug: normalizedSlug,
      published: true,
    });

    if (!doc) {
      return null;
    }

    return normalizeProjectDetail(doc);
  } catch (error: unknown) {
    if (error instanceof MongoError) {
      console.error("Failed to fetch project detail from MongoDB:", error.message);
      throw new ProjectStorageError();
    }
    throw error;
  }
}

export async function getPublishedProjectsByBlogId(
  blogId: string,
): Promise<ProjectSummary[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("projects", "blogs");

  const normalizedId = cleanText(blogId);
  if (
    !normalizedId ||
    !ObjectId.isValid(normalizedId) ||
    !process.env.MONGODB_URI
  ) {
    return [];
  }

  try {
    const blogsCollection = await getCollection<Blog>(Collections.BLOGS);
    const blogDoc = await blogsCollection.findOne(
      { _id: new ObjectId(normalizedId), published: true },
      { projection: { projectIds: 1 } },
    );

    if (!blogDoc || !Array.isArray(blogDoc.projectIds) || blogDoc.projectIds.length === 0) {
      return [];
    }

    const projectObjectIds: ObjectId[] = [];
    const seen = new Set<string>();
    const rawIds: unknown[] = blogDoc.projectIds;
    for (const rawId of rawIds) {
      let idStr = "";
      if (rawId instanceof ObjectId) {
        idStr = rawId.toString();
      } else if (typeof rawId === "string" && ObjectId.isValid(rawId.trim())) {
        idStr = rawId.trim();
      }
      if (!idStr || seen.has(idStr)) {
        continue;
      }
      seen.add(idStr);
      projectObjectIds.push(new ObjectId(idStr));
    }

    if (projectObjectIds.length === 0) {
      return [];
    }

    const projectsCollection = await getCollection<Project>(Collections.PROJECTS);
    const docs = await projectsCollection
      .find(
        {
          _id: { $in: projectObjectIds },
          published: true,
        },
        { projection: PROJECT_SUMMARY_PROJECTION },
      )
      .sort({ createdAt: -1 })
      .toArray();

    const projects: ProjectSummary[] = [];
    for (const doc of docs) {
      const normalized = normalizeProjectSummary(doc);
      if (normalized) {
        projects.push(normalized);
      }
    }
    return projects;
  } catch (error: unknown) {
    if (error instanceof MongoError) {
      console.error("Failed to fetch related projects from MongoDB:", error.message);
      throw new ProjectStorageError();
    }
    throw error;
  }
}

export async function getAdminProjectOptions(): Promise<AdminProjectOption[]> {
  if (!process.env.MONGODB_URI) {
    throw new ProjectStorageError("MONGODB_URI is not configured.");
  }

  try {
    const collection = await getCollection<Project>(Collections.PROJECTS);
    const docs = await collection
      .find({}, { projection: { title: 1, slug: 1, published: 1 } })
      .sort({ updatedAt: -1, createdAt: -1 })
      .toArray();

    const options: AdminProjectOption[] = [];
    for (const doc of docs) {
      const id = doc._id ? doc._id.toString() : "";
      const title = cleanText(doc.title);
      const slug = cleanText(doc.slug);
      if (!id || !title || !slug) {
        continue;
      }
      options.push({
        id,
        title,
        slug,
        published: doc.published === true,
      });
    }
    return options;
  } catch (error: unknown) {
    if (error instanceof MongoError) {
      console.error("Failed to fetch admin project options from MongoDB:", error.message);
      throw new ProjectStorageError();
    }
    throw error;
  }
}

export async function getAllAdminProjects(): Promise<AdminProjectRecord[]> {
  if (!process.env.MONGODB_URI) {
    throw new ProjectStorageError("MONGODB_URI is not configured.");
  }

  try {
    const collection = await getCollection<Project>(Collections.PROJECTS);
    const docs = await collection.find({}).sort({ updatedAt: -1, createdAt: -1 }).toArray();

    const projects: AdminProjectRecord[] = [];
    for (const doc of docs) {
      const normalized = normalizeAdminProject(doc);
      if (normalized) {
        projects.push(normalized);
      }
    }
    return projects;
  } catch (error: unknown) {
    if (error instanceof MongoError) {
      console.error("Failed to fetch admin projects from MongoDB:", error.message);
      throw new ProjectStorageError();
    }
    throw error;
  }
}

export async function getAdminProjectById(
  id: string,
): Promise<AdminProjectRecord | null> {
  if (!process.env.MONGODB_URI) {
    throw new ProjectStorageError("MONGODB_URI is not configured.");
  }

  const objectId = parseProjectObjectId(id);

  try {
    const collection = await getCollection<Project>(Collections.PROJECTS);
    const doc = await collection.findOne({ _id: objectId });
    if (!doc) {
      return null;
    }
    return normalizeAdminProject(doc);
  } catch (error: unknown) {
    if (error instanceof MongoError) {
      console.error("Failed to fetch admin project from MongoDB:", error.message);
      throw new ProjectStorageError();
    }
    throw error;
  }
}

export async function createProject(
  input: ProjectInput,
): Promise<AdminProjectRecord> {
  if (!process.env.MONGODB_URI) {
    throw new ProjectStorageError("MONGODB_URI is not configured.");
  }

  try {
    const collection = await getCollection<Project>(Collections.PROJECTS);
    const existing = await collection.findOne(
      { slug: input.slug },
      { projection: { _id: 1 } },
    );
    if (existing) {
      throw new DuplicateProjectSlugError(input.slug);
    }

    const now = new Date();
    const document: Project = {
      title: input.title,
      slug: input.slug,
      summary: input.summary,
      content: input.content,
      technologies: input.technologies,
      published: input.published,
      createdAt: now,
      updatedAt: now,
    };

    if (input.repositoryUrl) {
      document.repositoryUrl = input.repositoryUrl;
    }
    if (input.demoUrl) {
      document.demoUrl = input.demoUrl;
    }
    if (input.imageUrl) {
      document.imageUrl = input.imageUrl;
    }

    const result = await collection.insertOne(document);
    const created = normalizeAdminProject({
      ...document,
      _id: result.insertedId,
    });

    if (!created) {
      throw new ProjectStorageError("Created project record could not be normalized.");
    }

    return created;
  } catch (error: unknown) {
    if (isDuplicateKeyError(error)) {
      throw new DuplicateProjectSlugError(input.slug);
    }
    if (error instanceof MongoError) {
      console.error("Failed to create project in MongoDB:", error.message);
      throw new ProjectStorageError();
    }
    throw error;
  }
}

export async function updateProject(
  id: string,
  input: ProjectInput,
): Promise<AdminProjectRecord | null> {
  if (!process.env.MONGODB_URI) {
    throw new ProjectStorageError("MONGODB_URI is not configured.");
  }

  const objectId = parseProjectObjectId(id);

  try {
    const collection = await getCollection<Project>(Collections.PROJECTS);
    const conflicting = await collection.findOne(
      { slug: input.slug, _id: { $ne: objectId } },
      { projection: { _id: 1 } },
    );
    if (conflicting) {
      throw new DuplicateProjectSlugError(input.slug);
    }

    const { setFields, unsetFields } = buildOptionalSetAndUnset(input);
    const updateOperation: {
      $set: Partial<Project>;
      $unset?: Partial<Record<"repositoryUrl" | "demoUrl" | "imageUrl", "">>;
    } = {
      $set: {
        title: input.title,
        slug: input.slug,
        summary: input.summary,
        content: input.content,
        technologies: input.technologies,
        published: input.published,
        updatedAt: new Date(),
        ...setFields,
      },
    };

    if (Object.keys(unsetFields).length > 0) {
      updateOperation.$unset = unsetFields;
    }

    const updatedDoc = await collection.findOneAndUpdate(
      { _id: objectId },
      updateOperation,
      { returnDocument: "after" },
    );

    if (!updatedDoc) {
      return null;
    }

    return normalizeAdminProject(updatedDoc);
  } catch (error: unknown) {
    if (isDuplicateKeyError(error)) {
      throw new DuplicateProjectSlugError(input.slug);
    }
    if (error instanceof MongoError) {
      console.error("Failed to update project in MongoDB:", error.message);
      throw new ProjectStorageError();
    }
    throw error;
  }
}

export async function deleteProject(id: string): Promise<boolean> {
  if (!process.env.MONGODB_URI) {
    throw new ProjectStorageError("MONGODB_URI is not configured.");
  }

  const objectId = parseProjectObjectId(id);

  try {
    const collection = await getCollection<Project>(Collections.PROJECTS);
    const result = await collection.deleteOne({ _id: objectId });
    if (result.deletedCount === 0) {
      return false;
    }

    // Remove dangling project links from blog posts so future edits stay valid
    const blogsCollection = await getCollection<Blog>(Collections.BLOGS);
    await blogsCollection.updateMany(
      { projectIds: objectId },
      { $pull: { projectIds: objectId } },
    );

    return true;
  } catch (error: unknown) {
    if (error instanceof MongoError) {
      console.error("Failed to delete project in MongoDB:", error.message);
      throw new ProjectStorageError();
    }
    throw error;
  }
}
