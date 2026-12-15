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

function cleanText(value: unknown): string {
  if (typeof value !== "string") {
    return "";
  }
  return value.trim();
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

  const createdAt =
    doc.createdAt instanceof Date && !Number.isNaN(doc.createdAt.getTime())
      ? doc.createdAt.toISOString()
      : new Date(0).toISOString();

  return {
    id,
    title,
    slug,
    summary,
    technologies: cleanTechnologies(doc.technologies),
    createdAt,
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
