import { cacheLife, cacheTag } from "next/cache";
import { MongoError } from "mongodb";
import { Collections, getCollection } from "@/lib/db";
import {
  stripMailtoPrefix,
  type PortfolioInput,
} from "@/lib/portfolio-schema";
import type { Portfolio } from "@/types/models";

export interface PortfolioLinks {
  github?: string;
  linkedin?: string;
  twitter?: string;
  email?: string;
}

export interface PortfolioData {
  name: string;
  headline: string;
  bio: string;
  interests: string[];
  skills: string[];
  journey: string[];
  links: PortfolioLinks;
}

export interface AdminPortfolioRecord {
  portfolio: PortfolioData;
  updatedAt: string | null;
  hasStoredRecord: boolean;
}

export class PortfolioStorageError extends Error {
  constructor(message = "Database storage is currently unavailable.") {
    super(message);
    this.name = "PortfolioStorageError";
  }
}

export interface ProfessionalLinkItem {
  key: keyof PortfolioLinks;
  label: string;
  href: string;
  external: boolean;
}

// Neutral fallback content used until a portfolio document exists in MongoDB (Phase 2.5)
export const DEFAULT_PORTFOLIO: PortfolioData = {
  name: "Lark Builds",
  headline: "Engineering Portfolio & Technical Log",
  bio: "A personal workspace documenting software projects, technical experiments, and practical engineering notes.",
  interests: [
    "Software Architecture",
    "Web Systems",
    "Developer Tooling",
    "Technical Writing",
  ],
  skills: [
    "TypeScript",
    "Next.js",
    "React",
    "Tailwind CSS",
    "Node.js",
    "MongoDB",
  ],
  journey: [
    "Established the core application architecture, database layer, and reusable UI foundation.",
    "Building the public portfolio, project archive, and technical writing sections.",
    "Preparing content administration and lightweight idea-capture workflows.",
  ],
  links: {},
};

function cleanText(value: unknown, fallback: string): string {
  if (typeof value !== "string") {
    return fallback;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : fallback;
}

function cleanList(value: unknown, fallback: string[]): string[] {
  if (!Array.isArray(value)) {
    return fallback;
  }
  const items = value
    .filter((entry): entry is string => typeof entry === "string")
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);
  return items.length > 0 ? items : fallback;
}

function cleanOptionalUrl(value: unknown): string | undefined {
  if (typeof value !== "string") {
    return undefined;
  }
  const trimmed = value.trim();
  if (!trimmed) {
    return undefined;
  }
  if (trimmed.startsWith("https://") || trimmed.startsWith("http://")) {
    return trimmed;
  }
  return undefined;
}

function cleanEmailLink(value: unknown): string | undefined {
  if (typeof value !== "string") {
    return undefined;
  }
  const trimmed = value.trim();
  if (!trimmed) {
    return undefined;
  }
  if (trimmed.startsWith("mailto:")) {
    return trimmed.length > "mailto:".length ? trimmed : undefined;
  }
  if (trimmed.includes("@")) {
    return `mailto:${trimmed}`;
  }
  return undefined;
}

function cleanAdminEmail(value: unknown): string | undefined {
  if (typeof value !== "string") {
    return undefined;
  }
  const cleaned = stripMailtoPrefix(value);
  if (!cleaned || !cleaned.includes("@")) {
    return undefined;
  }
  return cleaned;
}

function buildPortfolioData(
  doc: Portfolio | null,
  formatEmail: (value: unknown) => string | undefined,
): PortfolioData {
  if (!doc) {
    return DEFAULT_PORTFOLIO;
  }

  return {
    name: cleanText(doc.name, DEFAULT_PORTFOLIO.name),
    headline: cleanText(doc.headline, DEFAULT_PORTFOLIO.headline),
    bio: cleanText(doc.bio, DEFAULT_PORTFOLIO.bio),
    interests: cleanList(doc.interests, DEFAULT_PORTFOLIO.interests),
    skills: cleanList(doc.skills, DEFAULT_PORTFOLIO.skills),
    journey: cleanList(doc.journey, DEFAULT_PORTFOLIO.journey),
    links: {
      github: cleanOptionalUrl(doc.links?.github),
      linkedin: cleanOptionalUrl(doc.links?.linkedin),
      twitter: cleanOptionalUrl(doc.links?.twitter),
      email: formatEmail(doc.links?.email),
    },
  };
}

function toIsoTimestampOrNull(value: unknown): string | null {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString();
  }
  return null;
}

export function getProfessionalLinks(links: PortfolioLinks): ProfessionalLinkItem[] {
  const candidates: Array<{
    key: keyof PortfolioLinks;
    label: string;
    href: string | undefined;
    external: boolean;
  }> = [
    { key: "github", label: "GitHub", href: links.github, external: true },
    { key: "linkedin", label: "LinkedIn", href: links.linkedin, external: true },
    { key: "twitter", label: "X / Twitter", href: links.twitter, external: true },
    { key: "email", label: "Email", href: links.email, external: false },
  ];

  return candidates.filter((item): item is ProfessionalLinkItem => Boolean(item.href));
}

export async function getPortfolio(): Promise<PortfolioData> {
  "use cache";
  cacheLife("hours");
  cacheTag("portfolio");

  if (!process.env.MONGODB_URI) {
    return DEFAULT_PORTFOLIO;
  }

  try {
    const collection = await getCollection<Portfolio>(Collections.PORTFOLIO);
    const doc = await collection.findOne({}, { sort: { updatedAt: -1 } });
    return buildPortfolioData(doc, cleanEmailLink);
  } catch (error: unknown) {
    if (error instanceof MongoError) {
      console.error("Failed to fetch portfolio from MongoDB:", error.message);
      return DEFAULT_PORTFOLIO;
    }
    throw error;
  }
}

export async function getAdminPortfolio(): Promise<AdminPortfolioRecord> {
  if (!process.env.MONGODB_URI) {
    throw new PortfolioStorageError("MONGODB_URI is not configured.");
  }

  try {
    const collection = await getCollection<Portfolio>(Collections.PORTFOLIO);
    const doc = await collection.findOne({}, { sort: { updatedAt: -1 } });
    return {
      portfolio: buildPortfolioData(doc, cleanAdminEmail),
      updatedAt: toIsoTimestampOrNull(doc?.updatedAt),
      hasStoredRecord: Boolean(doc),
    };
  } catch (error: unknown) {
    if (error instanceof MongoError) {
      console.error("Failed to fetch admin portfolio from MongoDB:", error.message);
      throw new PortfolioStorageError();
    }
    throw error;
  }
}

export async function updatePortfolio(
  input: PortfolioInput,
): Promise<AdminPortfolioRecord> {
  if (!process.env.MONGODB_URI) {
    throw new PortfolioStorageError("MONGODB_URI is not configured.");
  }

  const now = new Date();
  const links: Portfolio["links"] = {};
  if (input.links.github) {
    links.github = input.links.github;
  }
  if (input.links.linkedin) {
    links.linkedin = input.links.linkedin;
  }
  if (input.links.twitter) {
    links.twitter = input.links.twitter;
  }
  if (input.links.email) {
    links.email = input.links.email;
  }

  const document: Portfolio = {
    name: input.name,
    headline: input.headline,
    bio: input.bio,
    interests: input.interests,
    skills: input.skills,
    journey: input.journey,
    links,
    updatedAt: now,
  };

  try {
    const collection = await getCollection<Portfolio>(Collections.PORTFOLIO);
    const existing = await collection.findOne(
      {},
      { sort: { updatedAt: -1 }, projection: { _id: 1 } },
    );

    if (existing?._id) {
      await collection.replaceOne({ _id: existing._id }, document);
    } else {
      await collection.insertOne(document);
    }

    return {
      portfolio: buildPortfolioData(document, cleanAdminEmail),
      updatedAt: now.toISOString(),
      hasStoredRecord: true,
    };
  } catch (error: unknown) {
    if (error instanceof MongoError) {
      console.error("Failed to update portfolio in MongoDB:", error.message);
      throw new PortfolioStorageError();
    }
    throw error;
  }
}
