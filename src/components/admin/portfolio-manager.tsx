"use client";

import { useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm, useWatch, type FieldPath } from "react-hook-form";
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ArrowUpRight,
  CheckCircle2,
  Loader2,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/cn";
import type { AdminPortfolioRecord, PortfolioData } from "@/lib/portfolio";
import {
  extractPortfolioFieldErrors,
  normalizeStringList,
  PortfolioInputSchema,
  type PortfolioFormValues,
} from "@/lib/portfolio-schema";

interface PortfolioManagerProps {
  initialRecord: AdminPortfolioRecord;
}

const DATE_FORMATTER = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

const INPUT_CLASS =
  "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50";

const TEXTAREA_CLASS =
  "w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50";

function formatTimestampLabel(isoString: string | null): string {
  if (!isoString) {
    return "Default content";
  }
  const timestamp = Date.parse(isoString);
  if (Number.isNaN(timestamp) || timestamp <= 0) {
    return "Saved";
  }
  return `Updated ${DATE_FORMATTER.format(new Date(timestamp))}`;
}

function toFormValues(portfolio: PortfolioData): PortfolioFormValues {
  return {
    name: portfolio.name,
    headline: portfolio.headline,
    bio: portfolio.bio,
    interests: [...portfolio.interests],
    skills: [...portfolio.skills],
    journey: [...portfolio.journey],
    links: {
      github: portfolio.links.github ?? "",
      linkedin: portfolio.links.linkedin ?? "",
      twitter: portfolio.links.twitter ?? "",
      email: portfolio.links.email ?? "",
    },
  };
}

function moveListItem(
  items: readonly string[],
  index: number,
  direction: -1 | 1,
): string[] {
  const targetIndex = index + direction;
  if (targetIndex < 0 || targetIndex >= items.length) {
    return [...items];
  }
  const next = [...items];
  const [moved] = next.splice(index, 1);
  next.splice(targetIndex, 0, moved);
  return next;
}

export function PortfolioManager({ initialRecord }: PortfolioManagerProps) {
  const router = useRouter();
  const [savedRecord, setSavedRecord] = useState<AdminPortfolioRecord>(initialRecord);
  const [skillDraft, setSkillDraft] = useState("");
  const [statusMessage, setStatusMessage] = useState<{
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
    formState: { errors, isDirty, isSubmitting },
  } = useForm<PortfolioFormValues>({
    defaultValues: toFormValues(initialRecord.portfolio),
  });

  const watchedInterests = useWatch({ control, name: "interests" }) ?? [];
  const watchedSkills = useWatch({ control, name: "skills" }) ?? [];
  const watchedJourney = useWatch({ control, name: "journey" }) ?? [];

  function handleInterestChange(index: number, nextValue: string): void {
    const next = [...watchedInterests];
    next[index] = nextValue;
    setValue("interests", next, { shouldDirty: true });
    clearErrors("interests");
  }

  function handleAddInterest(): void {
    setValue("interests", [...watchedInterests, ""], { shouldDirty: true });
    clearErrors("interests");
  }

  function handleMoveInterest(index: number, direction: -1 | 1): void {
    setValue("interests", moveListItem(watchedInterests, index, direction), {
      shouldDirty: true,
    });
    clearErrors("interests");
  }

  function handleRemoveInterest(index: number): void {
    const next = watchedInterests.filter((_, itemIndex) => itemIndex !== index);
    setValue("interests", next, { shouldDirty: true });
    clearErrors("interests");
  }

  function handleAddSkill(): void {
    const trimmed = skillDraft.trim();
    if (!trimmed) {
      return;
    }
    const next = normalizeStringList([...watchedSkills, trimmed], true);
    setValue("skills", next, { shouldDirty: true });
    clearErrors("skills");
    setSkillDraft("");
  }

  function handleSkillKeyDown(event: KeyboardEvent<HTMLInputElement>): void {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      handleAddSkill();
    }
  }

  function handleRemoveSkill(skillToRemove: string): void {
    const next = watchedSkills.filter(
      (item) => item.toLowerCase() !== skillToRemove.toLowerCase(),
    );
    setValue("skills", next, { shouldDirty: true });
    clearErrors("skills");
  }

  function handleJourneyChange(index: number, nextValue: string): void {
    const next = [...watchedJourney];
    next[index] = nextValue;
    setValue("journey", next, { shouldDirty: true });
    clearErrors("journey");
  }

  function handleAddJourney(): void {
    setValue("journey", [...watchedJourney, ""], { shouldDirty: true });
    clearErrors("journey");
  }

  function handleMoveJourney(index: number, direction: -1 | 1): void {
    setValue("journey", moveListItem(watchedJourney, index, direction), {
      shouldDirty: true,
    });
    clearErrors("journey");
  }

  function handleRemoveJourney(index: number): void {
    const next = watchedJourney.filter((_, itemIndex) => itemIndex !== index);
    setValue("journey", next, { shouldDirty: true });
    clearErrors("journey");
  }

  function handleDiscardChanges(): void {
    reset(toFormValues(savedRecord.portfolio));
    setSkillDraft("");
    clearErrors();
    setStatusMessage(null);
  }

  async function onSubmit(values: PortfolioFormValues): Promise<void> {
    clearErrors();
    setStatusMessage(null);

    const pendingSkills = skillDraft
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
    const mergedSkills = normalizeStringList(
      [...(values.skills ?? []), ...pendingSkills],
      true,
    );
    if (pendingSkills.length > 0) {
      setValue("skills", mergedSkills, { shouldDirty: true });
      setSkillDraft("");
    }

    const parsed = PortfolioInputSchema.safeParse({
      ...values,
      skills: mergedSkills,
    });
    if (!parsed.success) {
      const fieldErrors = extractPortfolioFieldErrors(parsed.error.issues);
      for (const [field, message] of Object.entries(fieldErrors)) {
        if (field !== "form") {
          setError(field as FieldPath<PortfolioFormValues>, { message });
        }
      }
      setStatusMessage({
        type: "error",
        text: "Please fix the highlighted fields before saving.",
      });
      return;
    }

    try {
      const response = await fetch("/api/admin/portfolio", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });

      const payload = (await response.json().catch(() => ({}))) as Partial<
        AdminPortfolioRecord
      > & {
        error?: string;
        fieldErrors?: Record<string, string>;
      };

      if (!response.ok || !payload.portfolio) {
        if (payload.fieldErrors) {
          for (const [field, message] of Object.entries(payload.fieldErrors)) {
            if (field !== "form") {
              setError(field as FieldPath<PortfolioFormValues>, { message });
            }
          }
        }
        setStatusMessage({
          type: "error",
          text:
            payload.error ??
            (response.status === 401
              ? "Your session expired. Sign in again and retry."
              : "Unable to save portfolio content."),
        });
        return;
      }

      const nextRecord: AdminPortfolioRecord = {
        portfolio: payload.portfolio,
        updatedAt: payload.updatedAt ?? null,
        hasStoredRecord: Boolean(payload.hasStoredRecord),
      };

      setSavedRecord(nextRecord);
      reset(toFormValues(nextRecord.portfolio));
      setSkillDraft("");
      setStatusMessage({
        type: "success",
        text: "Portfolio content saved and published to the landing page.",
      });
      router.refresh();
    } catch {
      setStatusMessage({
        type: "error",
        text: "Network error while saving portfolio content.",
      });
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
              Administration
            </p>
            <Badge variant="outline">
              {savedRecord.hasStoredRecord
                ? formatTimestampLabel(savedRecord.updatedAt)
                : "Default content (not yet saved)"}
            </Badge>
          </div>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
            Portfolio Management
          </h1>
          <p className="mt-2 text-muted-foreground">
            Edit your public profile, technical interests, skills, engineering
            journey, and external links.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin"
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Dashboard</span>
          </Link>
          <Link
            href="/"
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            <span>View landing page</span>
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {statusMessage && (
        <div
          role={statusMessage.type === "error" ? "alert" : "status"}
          className={cn(
            "flex items-center justify-between gap-3 rounded-md border px-4 py-3 text-sm",
            statusMessage.type === "error"
              ? "border-destructive/40 bg-destructive/10 text-destructive"
              : "border-border bg-muted/50 text-foreground",
          )}
        >
          <div className="flex items-center gap-2">
            {statusMessage.type === "error" ? (
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span>{statusMessage.text}</span>
          </div>
          <button
            type="button"
            aria-label="Dismiss message"
            onClick={() => setStatusMessage(null)}
            className="rounded p-1 text-muted-foreground hover:text-foreground"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
        <Card>
          <CardHeader>
            <CardTitle>Profile &amp; Introduction</CardTitle>
            <CardDescription>
              Displayed in the hero section of the landing page and site footer.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="portfolio-name" className="block text-sm font-medium">
                  Name
                </label>
                <input
                  id="portfolio-name"
                  type="text"
                  className={INPUT_CLASS}
                  aria-invalid={errors.name ? "true" : "false"}
                  {...register("name")}
                />
                {errors.name?.message && (
                  <p role="alert" className="text-xs text-destructive">
                    {errors.name.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="portfolio-headline"
                  className="block text-sm font-medium"
                >
                  Headline
                </label>
                <input
                  id="portfolio-headline"
                  type="text"
                  className={INPUT_CLASS}
                  aria-invalid={errors.headline ? "true" : "false"}
                  {...register("headline")}
                />
                {errors.headline?.message && (
                  <p role="alert" className="text-xs text-destructive">
                    {errors.headline.message}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="portfolio-bio" className="block text-sm font-medium">
                Bio / Introduction
              </label>
              <textarea
                id="portfolio-bio"
                rows={4}
                className={TEXTAREA_CLASS}
                aria-invalid={errors.bio ? "true" : "false"}
                {...register("bio")}
              />
              {errors.bio?.message && (
                <p role="alert" className="text-xs text-destructive">
                  {errors.bio.message}
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <CardTitle>Technical Interests</CardTitle>
                  <CardDescription>
                    Focus areas and problem spaces shown on the landing page.
                  </CardDescription>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleAddInterest}
                  disabled={watchedInterests.length >= 20}
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Add</span>
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {watchedInterests.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No interests listed yet. Add at least one focus area.
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {watchedInterests.map((interest, index) => (
                    <li key={index} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={interest}
                        onChange={(event) =>
                          handleInterestChange(index, event.target.value)
                        }
                        placeholder="e.g. Distributed Systems"
                        aria-label={`Interest ${index + 1}`}
                        className={INPUT_CLASS}
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        aria-label={`Move interest ${index + 1} up`}
                        disabled={index === 0}
                        onClick={() => handleMoveInterest(index, -1)}
                        className="h-9 w-9 shrink-0 px-0"
                      >
                        <ArrowUp className="h-4 w-4" aria-hidden="true" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        aria-label={`Move interest ${index + 1} down`}
                        disabled={index === watchedInterests.length - 1}
                        onClick={() => handleMoveInterest(index, 1)}
                        className="h-9 w-9 shrink-0 px-0"
                      >
                        <ArrowDown className="h-4 w-4" aria-hidden="true" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        aria-label={`Remove interest ${index + 1}`}
                        disabled={watchedInterests.length <= 1}
                        onClick={() => handleRemoveInterest(index)}
                        className="h-9 w-9 shrink-0 px-0 text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
              {errors.interests?.message && (
                <p role="alert" className="text-xs text-destructive">
                  {errors.interests.message}
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Skills &amp; Technologies</CardTitle>
              <CardDescription>
                Languages, frameworks, and tools displayed as skill badges.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2">
                <input
                  id="portfolio-skill-input"
                  type="text"
                  value={skillDraft}
                  onChange={(event) => setSkillDraft(event.target.value)}
                  onKeyDown={handleSkillKeyDown}
                  placeholder="Type a skill and press Enter"
                  aria-label="Add skill"
                  className={INPUT_CLASS}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  onClick={handleAddSkill}
                  disabled={!skillDraft.trim() || watchedSkills.length >= 30}
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Add</span>
                </Button>
              </div>

              {watchedSkills.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No skills added yet. Add at least one skill or technology.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {watchedSkills.map((skill) => (
                    <Badge
                      key={skill}
                      variant="secondary"
                      className="gap-1.5 py-1 pl-2.5 pr-1.5 text-xs"
                    >
                      <span>{skill}</span>
                      <button
                        type="button"
                        aria-label={`Remove ${skill}`}
                        onClick={() => handleRemoveSkill(skill)}
                        className="rounded p-0.5 text-muted-foreground transition-colors hover:bg-background hover:text-foreground"
                      >
                        <X className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </Badge>
                  ))}
                </div>
              )}

              {errors.skills?.message && (
                <p role="alert" className="text-xs text-destructive">
                  {errors.skills.message}
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-start justify-between gap-3">
              <div>
                <CardTitle>Engineering Journey</CardTitle>
                <CardDescription>
                  Ordered milestones shown in the timeline on the landing page.
                </CardDescription>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAddJourney}
                disabled={watchedJourney.length >= 20}
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Add milestone</span>
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {watchedJourney.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No milestones added yet. Add at least one journey entry.
              </p>
            ) : (
              <ol className="space-y-3">
                {watchedJourney.map((entry, index) => (
                  <li
                    key={index}
                    className="flex flex-col gap-2 rounded-md border p-3 sm:flex-row sm:items-start"
                  >
                    <span className="pt-1 font-mono text-xs text-muted-foreground sm:w-8">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <textarea
                      rows={2}
                      value={entry}
                      onChange={(event) =>
                        handleJourneyChange(index, event.target.value)
                      }
                      placeholder="Describe an engineering milestone or current focus..."
                      aria-label={`Journey milestone ${index + 1}`}
                      className={cn(TEXTAREA_CLASS, "flex-1")}
                    />
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        aria-label={`Move milestone ${index + 1} up`}
                        disabled={index === 0}
                        onClick={() => handleMoveJourney(index, -1)}
                        className="h-9 w-9 px-0"
                      >
                        <ArrowUp className="h-4 w-4" aria-hidden="true" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        aria-label={`Move milestone ${index + 1} down`}
                        disabled={index === watchedJourney.length - 1}
                        onClick={() => handleMoveJourney(index, 1)}
                        className="h-9 w-9 px-0"
                      >
                        <ArrowDown className="h-4 w-4" aria-hidden="true" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        aria-label={`Remove milestone ${index + 1}`}
                        disabled={watchedJourney.length <= 1}
                        onClick={() => handleRemoveJourney(index)}
                        className="h-9 w-9 px-0 text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    </div>
                  </li>
                ))}
              </ol>
            )}

            {errors.journey?.message && (
              <p role="alert" className="text-xs text-destructive">
                {errors.journey.message}
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>External Links</CardTitle>
            <CardDescription>
              Optional professional links rendered in the hero section and site
              footer. Leave any field blank to hide it.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="portfolio-link-github"
                className="block text-sm font-medium"
              >
                GitHub URL
              </label>
              <input
                id="portfolio-link-github"
                type="url"
                placeholder="https://github.com/username"
                className={INPUT_CLASS}
                aria-invalid={errors.links?.github ? "true" : "false"}
                {...register("links.github")}
              />
              {errors.links?.github?.message && (
                <p role="alert" className="text-xs text-destructive">
                  {errors.links.github.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="portfolio-link-linkedin"
                className="block text-sm font-medium"
              >
                LinkedIn URL
              </label>
              <input
                id="portfolio-link-linkedin"
                type="url"
                placeholder="https://linkedin.com/in/username"
                className={INPUT_CLASS}
                aria-invalid={errors.links?.linkedin ? "true" : "false"}
                {...register("links.linkedin")}
              />
              {errors.links?.linkedin?.message && (
                <p role="alert" className="text-xs text-destructive">
                  {errors.links.linkedin.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="portfolio-link-twitter"
                className="block text-sm font-medium"
              >
                X / Twitter URL
              </label>
              <input
                id="portfolio-link-twitter"
                type="url"
                placeholder="https://x.com/username"
                className={INPUT_CLASS}
                aria-invalid={errors.links?.twitter ? "true" : "false"}
                {...register("links.twitter")}
              />
              {errors.links?.twitter?.message && (
                <p role="alert" className="text-xs text-destructive">
                  {errors.links.twitter.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="portfolio-link-email"
                className="block text-sm font-medium"
              >
                Email
              </label>
              <input
                id="portfolio-link-email"
                type="email"
                placeholder="you@example.com"
                className={INPUT_CLASS}
                aria-invalid={errors.links?.email ? "true" : "false"}
                {...register("links.email")}
              />
              {errors.links?.email?.message && (
                <p role="alert" className="text-xs text-destructive">
                  {errors.links.email.message}
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        <div className="flex flex-col-reverse gap-3 border-t pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">
            {isDirty
              ? "You have unsaved changes."
              : "All changes match the current portfolio record."}
          </p>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="md"
              disabled={!isDirty || isSubmitting}
              onClick={handleDiscardChanges}
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Discard changes</span>
            </Button>

            <Button type="submit" size="md" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" aria-hidden="true" />
                  <span>Save portfolio</span>
                </>
              )}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
