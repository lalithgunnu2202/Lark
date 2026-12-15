import { z } from "zod";

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isValidProjectSlug(slug: string): boolean {
  const normalized = slug.trim();
  return (
    normalized.length >= 2 &&
    normalized.length <= 120 &&
    SLUG_PATTERN.test(normalized)
  );
}

export function slugifyProjectTitle(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function normalizeTechnologyList(values: readonly string[]): string[] {
  const seen = new Set<string>();
  const normalized: string[] = [];

  for (const rawValue of values) {
    const trimmed = rawValue.trim();
    const key = trimmed.toLowerCase();
    if (!trimmed || seen.has(key)) {
      continue;
    }
    seen.add(key);
    normalized.push(trimmed);
  }

  return normalized;
}

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

function isValidImageReference(value: string): boolean {
  if (value.startsWith("/") && !value.startsWith("//")) {
    return true;
  }
  return isValidHttpUrl(value);
}

const optionalHttpUrlSchema = z
  .string()
  .trim()
  .max(500, "URL must be 500 characters or fewer.")
  .refine(
    (value) => value === "" || isValidHttpUrl(value),
    "Must be a valid http:// or https:// URL.",
  )
  .transform((value) => (value === "" ? undefined : value));

const optionalImageReferenceSchema = z
  .string()
  .trim()
  .max(500, "Image URL must be 500 characters or fewer.")
  .refine(
    (value) => value === "" || isValidImageReference(value),
    "Must be an http(s) URL or a relative path starting with /.",
  )
  .transform((value) => (value === "" ? undefined : value));

export const ProjectInputSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "Title must be at least 2 characters.")
    .max(140, "Title must be 140 characters or fewer."),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2, "Slug must be at least 2 characters.")
    .max(120, "Slug must be 120 characters or fewer.")
    .regex(
      SLUG_PATTERN,
      "Slug may only contain lowercase letters, numbers, and single hyphens.",
    ),
  summary: z
    .string()
    .trim()
    .min(10, "Summary must be at least 10 characters.")
    .max(500, "Summary must be 500 characters or fewer."),
  content: z
    .string()
    .trim()
    .min(1, "Technical content is required.")
    .max(50000, "Technical content must be 50,000 characters or fewer."),
  technologies: z
    .array(
      z
        .string()
        .trim()
        .min(1, "Tag cannot be empty.")
        .max(50, "Each tag must be 50 characters or fewer."),
    )
    .max(20, "Select or add up to 20 tags.")
    .transform((items) => normalizeTechnologyList(items)),
  repositoryUrl: optionalHttpUrlSchema.optional(),
  demoUrl: optionalHttpUrlSchema.optional(),
  imageUrl: optionalImageReferenceSchema.optional(),
  published: z.boolean().default(false),
});

export type ProjectFormValues = z.input<typeof ProjectInputSchema>;
export type ProjectInput = z.output<typeof ProjectInputSchema>;

export function extractProjectFieldErrors(
  issues: readonly { path: PropertyKey[]; message: string }[],
): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of issues) {
    const key = issue.path.length > 0 ? String(issue.path[0]) : "form";
    if (!fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  return fieldErrors;
}
