import { z } from "zod";

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function stripMailtoPrefix(value: string): string {
  const trimmed = value.trim();
  if (trimmed.toLowerCase().startsWith("mailto:")) {
    return trimmed.slice("mailto:".length).trim();
  }
  return trimmed;
}

export function normalizeStringList(
  values: readonly string[],
  caseInsensitive = true,
): string[] {
  const seen = new Set<string>();
  const normalized: string[] = [];

  for (const rawValue of values) {
    const trimmed = rawValue.trim();
    if (!trimmed) {
      continue;
    }
    const key = caseInsensitive ? trimmed.toLowerCase() : trimmed;
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    normalized.push(trimmed);
  }

  return normalized;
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

const emailAddressValidator = z.string().email("Must be a valid email address.");

const optionalEmailSchema = z
  .string()
  .transform((value) => stripMailtoPrefix(value))
  .refine(
    (value) => value.length <= 254,
    "Email must be 254 characters or fewer.",
  )
  .refine(
    (value) => value === "" || emailAddressValidator.safeParse(value).success,
    "Must be a valid email address.",
  )
  .transform((value) => (value === "" ? undefined : value));

export const PortfolioInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters.")
    .max(100, "Name must be 100 characters or fewer."),
  headline: z
    .string()
    .trim()
    .min(5, "Headline must be at least 5 characters.")
    .max(160, "Headline must be 160 characters or fewer."),
  bio: z
    .string()
    .trim()
    .min(10, "Bio must be at least 10 characters.")
    .max(1000, "Bio must be 1,000 characters or fewer."),
  interests: z
    .array(
      z
        .string()
        .trim()
        .min(1, "Interest cannot be empty.")
        .max(80, "Each interest must be 80 characters or fewer."),
    )
    .transform((items) => normalizeStringList(items, true))
    .refine(
      (items) => items.length >= 1,
      "Add at least one technical interest.",
    )
    .refine(
      (items) => items.length <= 20,
      "Add up to 20 technical interests.",
    ),
  skills: z
    .array(
      z
        .string()
        .trim()
        .min(1, "Skill cannot be empty.")
        .max(50, "Each skill must be 50 characters or fewer."),
    )
    .transform((items) => normalizeStringList(items, true))
    .refine(
      (items) => items.length >= 1,
      "Add at least one skill or technology.",
    )
    .refine(
      (items) => items.length <= 30,
      "Add up to 30 skills or technologies.",
    ),
  journey: z
    .array(
      z
        .string()
        .trim()
        .min(5, "Each journey entry must be at least 5 characters.")
        .max(500, "Each journey entry must be 500 characters or fewer."),
    )
    .transform((items) => normalizeStringList(items, false))
    .refine(
      (items) => items.length >= 1,
      "Add at least one engineering journey milestone.",
    )
    .refine(
      (items) => items.length <= 20,
      "Add up to 20 journey milestones.",
    ),
  links: z.object({
    github: optionalHttpUrlSchema.optional(),
    linkedin: optionalHttpUrlSchema.optional(),
    twitter: optionalHttpUrlSchema.optional(),
    email: optionalEmailSchema.optional(),
  }),
});

export type PortfolioFormValues = z.input<typeof PortfolioInputSchema>;
export type PortfolioInput = z.output<typeof PortfolioInputSchema>;

export function extractPortfolioFieldErrors(
  issues: readonly { path: PropertyKey[]; message: string }[],
): Record<string, string> {
  const fieldErrors: Record<string, string> = {};

  for (const issue of issues) {
    let key = "form";
    if (issue.path.length > 0) {
      if (issue.path[0] === "links" && issue.path.length > 1) {
        key = `links.${String(issue.path[1])}`;
      } else {
        key = String(issue.path[0]);
      }
    }

    if (!fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }

  return fieldErrors;
}
