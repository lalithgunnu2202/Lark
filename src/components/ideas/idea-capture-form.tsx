"use client";

import { useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { useForm, useWatch } from "react-hook-form";
import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  Lightbulb,
  Loader2,
  Plus,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { TagItem } from "@/lib/discovery";
import {
  IdeaInputSchema,
  normalizeIdeaTagList,
  type IdeaFormValues,
} from "@/lib/idea-schema";
import type { IdeaRecord } from "@/lib/ideas";

interface IdeaCaptureFormProps {
  availableTags: TagItem[];
}

const INPUT_CLASS =
  "flex h-11 sm:h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base sm:text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50";

const TEXTAREA_CLASS =
  "w-full rounded-md border border-input bg-background px-3 py-2 text-base sm:text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50";

const EMPTY_FORM_VALUES: IdeaFormValues = {
  title: "",
  description: "",
  tags: [],
};

function parseTagInput(rawText: string): string[] {
  return rawText
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
}

export function IdeaCaptureForm({ availableTags }: IdeaCaptureFormProps) {
  const [tagDraft, setTagDraft] = useState("");
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    setError,
    clearErrors,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<IdeaFormValues>({
    defaultValues: EMPTY_FORM_VALUES,
  });

  const watchedTags = useWatch({ control, name: "tags" }) ?? [];

  const selectedTagKeys = new Set(
    watchedTags.map((tag) => tag.trim().toLowerCase()),
  );
  const unselectedAvailableTags = availableTags.filter(
    (tag) => !selectedTagKeys.has(tag.name.toLowerCase()),
  );

  function addTags(newTags: readonly string[]): void {
    const nextList = normalizeIdeaTagList([...watchedTags, ...newTags]);
    setValue("tags", nextList, { shouldValidate: true });
  }

  function handleAddTagDraft(): void {
    const additions = parseTagInput(tagDraft);
    if (additions.length === 0) {
      return;
    }
    addTags(additions);
    setTagDraft("");
  }

  function handleTagInputKeyDown(event: KeyboardEvent<HTMLInputElement>): void {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      handleAddTagDraft();
    }
  }

  function removeTag(target: string): void {
    const targetKey = target.trim().toLowerCase();
    const nextList = watchedTags.filter(
      (item) => item.trim().toLowerCase() !== targetKey,
    );
    setValue("tags", nextList, { shouldValidate: true });
  }

  async function onSubmit(values: IdeaFormValues): Promise<void> {
    clearErrors();
    setFeedback(null);

    const pendingTags = parseTagInput(tagDraft);
    const mergedTags = normalizeIdeaTagList([
      ...(values.tags ?? []),
      ...pendingTags,
    ]);

    if (pendingTags.length > 0) {
      setValue("tags", mergedTags);
      setTagDraft("");
    }

    const parsed = IdeaInputSchema.safeParse({
      ...values,
      tags: mergedTags,
    });

    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (typeof field === "string") {
          setError(field as keyof IdeaFormValues, {
            message: issue.message,
          });
        }
      }
      setFeedback({
        type: "error",
        text: "Please check the highlighted fields before saving.",
      });
      return;
    }

    try {
      const response = await fetch("/api/ideas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        idea?: IdeaRecord;
        error?: string;
        fieldErrors?: Record<string, string>;
      };

      if (!response.ok || !payload.idea) {
        if (payload.fieldErrors) {
          for (const [field, message] of Object.entries(payload.fieldErrors)) {
            setError(field as keyof IdeaFormValues, { message });
          }
        }
        setFeedback({
          type: "error",
          text:
            payload.error ??
            (response.status === 401
              ? "Your session expired. Sign in again and retry."
              : "Unable to save idea right now. Please try again."),
        });
        return;
      }

      const savedTitle = payload.idea.title;
      reset(EMPTY_FORM_VALUES);
      setTagDraft("");
      setFeedback({
        type: "success",
        text: `Saved "${savedTitle}". Ready for your next idea.`,
      });
      setFocus("title");
    } catch {
      setFeedback({
        type: "error",
        text: "Network error while saving idea. Your draft is still here—please try again.",
      });
    }
  }

  return (
    <Card className="mx-auto w-full max-w-xl">
      <CardHeader>
        <div className="mb-1 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-muted-foreground">
            <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Quick Capture</span>
          </div>
          <Link
            href="/ideas"
            className="inline-flex min-h-9 items-center gap-1 rounded-md px-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            <span>Idea dashboard</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
        <CardTitle className="text-2xl">Capture an Idea</CardTitle>
        <CardDescription>
          Jot down a title and optional notes or tags while the thought is
          fresh.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
          {feedback && (
            <div
              role={feedback.type === "error" ? "alert" : "status"}
              aria-live="polite"
              className={
                feedback.type === "error"
                  ? "flex items-start gap-2.5 rounded-md border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
                  : "flex items-start gap-2.5 rounded-md border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2.5 text-sm text-emerald-700 dark:text-emerald-300"
              }
            >
              {feedback.type === "error" ? (
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
              ) : (
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="idea-title" className="block text-sm font-medium">
              Idea title{" "}
              <span className="text-destructive" aria-hidden="true">
                *
              </span>
            </label>
            <input
              id="idea-title"
              type="text"
              autoFocus
              autoComplete="off"
              required
              disabled={isSubmitting}
              aria-invalid={errors.title ? "true" : undefined}
              aria-describedby={errors.title ? "idea-title-error" : undefined}
              placeholder="e.g. Local-first markdown snippet CLI"
              className={INPUT_CLASS}
              {...register("title")}
            />
            {errors.title && (
              <p id="idea-title-error" className="text-xs text-destructive">
                {errors.title.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-2">
              <label
                htmlFor="idea-description"
                className="block text-sm font-medium"
              >
                Notes or description
              </label>
              <span className="text-xs text-muted-foreground">Optional</span>
            </div>
            <textarea
              id="idea-description"
              rows={4}
              disabled={isSubmitting}
              aria-invalid={errors.description ? "true" : undefined}
              aria-describedby={
                errors.description ? "idea-description-error" : undefined
              }
              placeholder="What problem does it solve, or what do you want to explore?"
              className={TEXTAREA_CLASS}
              {...register("description")}
            />
            {errors.description && (
              <p
                id="idea-description-error"
                className="text-xs text-destructive"
              >
                {errors.description.message}
              </p>
            )}
          </div>

          <div className="space-y-2.5">
            <div className="flex items-baseline justify-between gap-2">
              <label htmlFor="idea-tag-input" className="block text-sm font-medium">
                Tags
              </label>
              <span className="text-xs text-muted-foreground">Optional</span>
            </div>

            <div className="flex gap-2">
              <input
                id="idea-tag-input"
                type="text"
                autoComplete="off"
                disabled={isSubmitting}
                value={tagDraft}
                onChange={(event) => setTagDraft(event.target.value)}
                onKeyDown={handleTagInputKeyDown}
                placeholder="Type a tag and press Enter"
                className={INPUT_CLASS}
              />
              <Button
                type="button"
                variant="outline"
                disabled={isSubmitting || tagDraft.trim().length === 0}
                onClick={handleAddTagDraft}
                className="h-11 shrink-0 px-3.5 sm:h-10"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Add</span>
              </Button>
            </div>

            {watchedTags.length > 0 && (
              <ul
                aria-label="Selected idea tags"
                className="flex flex-wrap gap-2"
              >
                {watchedTags.map((tag) => (
                  <li key={tag}>
                    <span className="inline-flex items-center gap-1.5 rounded-md border bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground">
                      <span>{tag}</span>
                      <button
                        type="button"
                        aria-label={`Remove ${tag}`}
                        disabled={isSubmitting}
                        onClick={() => removeTag(tag)}
                        className="rounded p-0.5 text-muted-foreground hover:text-foreground"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </span>
                  </li>
                ))}
              </ul>
            )}

            {unselectedAvailableTags.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs text-muted-foreground">
                  Quick-add tags
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {unselectedAvailableTags.slice(0, 12).map((tag) => (
                    <button
                      key={tag.id}
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => addTags([tag.name])}
                      className="inline-flex min-h-8 items-center gap-1 rounded-md border px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:border-foreground/40 hover:text-foreground disabled:opacity-50"
                    >
                      <Plus className="h-3 w-3" aria-hidden="true" />
                      <span>{tag.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {errors.tags && (
              <p className="text-xs text-destructive">{errors.tags.message}</p>
            )}
          </div>

          <div className="pt-1">
            <Button
              type="submit"
              size="lg"
              disabled={isSubmitting}
              className="w-full sm:w-auto"
            >
              {isSubmitting ? (
                <>
                  <Loader2
                    className="h-4 w-4 animate-spin"
                    aria-hidden="true"
                  />
                  <span>Saving idea...</span>
                </>
              ) : (
                <span>Save Idea</span>
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
