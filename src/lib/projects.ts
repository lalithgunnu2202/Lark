import { cacheLife, cacheTag } from "next/cache";
import { MongoError } from "mongodb";
import { Collections, getCollection } from "@/lib/db";
import type { Project } from "@/types/models";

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
      .find({ published: true })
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
      return [];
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
  if (!normalizedSlug || !process.env.MONGODB_URI) {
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
      return null;
    }
    throw error;
  }
}
