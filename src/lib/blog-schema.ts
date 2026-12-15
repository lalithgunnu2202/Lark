import { z } from "zod";

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const OBJECT_ID_PATTERN = /^[a-f0-9]{24}$/i;

export function isValidBlogSlug(slug: string): boolean {
  const normalized = slug.trim();
  return (
    normalized.length >= 2 &&
    normalized.length <= 120 &&
    SLUG_PATTERN.test(normalized)
  );
}

export function slugifyBlogTitle(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function normalizeBlogTagList(values: readonly string[]): string[] {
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

export function normalizeProjectIdList(values: readonly string[]): string[] {
  const seen = new Set<string>();
  const normalized: string[] = [];

  for (const rawValue of values) {
    const trimmed = rawValue.trim();
    if (!trimmed || seen.has(trimmed)) {
      continue;
    }
    seen.add(trimmed);
    normalized.push(trimmed);
  }

  return normalized;
}

export const BlogInputSchema = z.object({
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
    .min(1, "Article content is required.")
    .max(100000, "Article content must be 100,000 characters or fewer."),
  tags: z
    .array(
      z
        .string()
        .trim()
        .min(1, "Tag cannot be empty.")
        .max(50, "Each tag must be 50 characters or fewer."),
    )
    .max(20, "Select or add up to 20 tags.")
    .transform((items) => normalizeBlogTagList(items)),
  projectIds: z
    .array(
      z
        .string()
        .trim()
        .regex(OBJECT_ID_PATTERN, "Invalid project identifier."),
    )
    .max(20, "Associate up to 20 projects.")
    .transform((items) => normalizeProjectIdList(items)),
  published: z.boolean().default(false),
});

export type BlogFormValues = z.input<typeof BlogInputSchema>;
export type BlogInput = z.output<typeof BlogInputSchema>;

export function extractBlogFieldErrors(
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
