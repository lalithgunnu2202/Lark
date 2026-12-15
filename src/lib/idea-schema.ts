import { z } from "zod";

export function normalizeIdeaTagList(values: readonly string[]): string[] {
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

export const IdeaInputSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "Title must be at least 2 characters.")
    .max(140, "Title must be 140 characters or fewer."),
  description: z
    .string()
    .trim()
    .max(2000, "Description must be 2,000 characters or fewer.")
    .transform((value) => (value === "" ? undefined : value))
    .optional(),
  tags: z
    .array(
      z
        .string()
        .trim()
        .min(1, "Tag cannot be empty.")
        .max(50, "Each tag must be 50 characters or fewer."),
    )
    .max(15, "Add up to 15 tags.")
    .default([])
    .transform((items) => normalizeIdeaTagList(items)),
});

export type IdeaFormValues = z.input<typeof IdeaInputSchema>;
export type IdeaInput = z.output<typeof IdeaInputSchema>;

export const IdeaStatusUpdateSchema = z.object({
  status: z.enum(["not-started", "not-considering", "started", "done"]),
});

export const IdeaActionUpdateSchema = z.object({
  action: z.enum(["delete", "restore"]),
});

export const IdeaPatchSchema = z.union([
  IdeaStatusUpdateSchema,
  IdeaActionUpdateSchema,
]);

export const IdeaReorderSchema = z.object({
  orderedIds: z
    .array(z.string().trim().min(1, "Invalid idea identifier."))
    .min(1, "Provide at least one idea to reorder.")
    .max(500, "Too many ideas to reorder at once."),
});

export type IdeaStatusUpdateInput = z.output<typeof IdeaStatusUpdateSchema>;
export type IdeaPatchInput = z.output<typeof IdeaPatchSchema>;
export type IdeaReorderInput = z.output<typeof IdeaReorderSchema>;

export function extractIdeaFieldErrors(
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
