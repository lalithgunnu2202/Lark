"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CheckCircle2,
  Lightbulb,
  Loader2,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";
import { Badge, type BadgeVariant } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/cn";
import type { IdeaRecord } from "@/lib/ideas";
import { IDEA_STATUSES, type IdeaStatus } from "@/types/models";

interface IdeaDashboardProps {
  initialIdeas: IdeaRecord[];
}

type StatusFilter = "all" | IdeaStatus;

const DATE_FORMATTER = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

const STATUS_BADGE_VARIANT: Record<IdeaStatus, BadgeVariant> = {
  "not-started": "outline",
  "not-considering": "secondary",
  started: "default",
  done: "default",
};

const STATUS_BADGE_CLASS: Record<IdeaStatus, string> = {
  "not-started": "",
  "not-considering": "text-muted-foreground",
  started: "",
  done: "bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950",
};

const STATUS_LABEL_BY_VALUE: Record<IdeaStatus, string> = {
  "not-started": "Not started",
  "not-considering": "Not considering this idea",
  started: "Started",
  done: "Done",
};

function formatDateLabel(isoString: string): string {
  const timestamp = Date.parse(isoString);
  if (Number.isNaN(timestamp) || timestamp <= 0) {
    return "Unknown";
  }
  return DATE_FORMATTER.format(new Date(timestamp));
}

function sortActiveIdeasByPriority(items: readonly IdeaRecord[]): IdeaRecord[] {
  return [...items].sort((left, right) => {
    if (right.priorityOrder !== left.priorityOrder) {
      return right.priorityOrder - left.priorityOrder;
    }
    const rightCreated = Date.parse(right.createdAt) || 0;
    const leftCreated = Date.parse(left.createdAt) || 0;
    return rightCreated - leftCreated;
  });
}

export function IdeaDashboard({ initialIdeas }: IdeaDashboardProps) {
  const [ideas, setIdeas] = useState<IdeaRecord[]>(initialIdeas);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [showDeleted, setShowDeleted] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [isReordering, setIsReordering] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const activeIdeas = ideas.filter((idea) => !idea.deletedAt);
  const deletedIdeas = ideas
    .filter((idea) => Boolean(idea.deletedAt))
    .sort((left, right) => {
      const rightDeleted = Date.parse(right.deletedAt ?? "") || 0;
      const leftDeleted = Date.parse(left.deletedAt ?? "") || 0;
      return rightDeleted - leftDeleted;
    });

  const countsByStatus: Record<IdeaStatus, number> = {
    "not-started": 0,
    "not-considering": 0,
    started: 0,
    done: 0,
  };

  for (const idea of activeIdeas) {
    countsByStatus[idea.status] += 1;
  }

  const visibleIdeas = showDeleted
    ? deletedIdeas
    : statusFilter === "all"
      ? activeIdeas
      : activeIdeas.filter((idea) => idea.status === statusFilter);

  const isBusy = isReordering || updatingId !== null;

  function buildErrorMessage(
    responseStatus: number,
    serverError: string | undefined,
    fallback: string,
  ): string {
    if (serverError) {
      return serverError;
    }
    if (responseStatus === 401) {
      return "Your session expired. Sign in again and retry.";
    }
    return fallback;
  }

  async function handleStatusChange(
    idea: IdeaRecord,
    nextStatus: IdeaStatus,
  ): Promise<void> {
    if (idea.status === nextStatus || isBusy) {
      return;
    }

    setUpdatingId(idea.id);
    setFeedback(null);

    try {
      const response = await fetch(
        `/api/ideas/${encodeURIComponent(idea.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: nextStatus }),
        },
      );

      const payload = (await response.json().catch(() => ({}))) as {
        idea?: IdeaRecord;
        error?: string;
      };

      if (!response.ok || !payload.idea) {
        setFeedback({
          type: "error",
          text: buildErrorMessage(
            response.status,
            payload.error,
            "Unable to update idea status right now.",
          ),
        });
        return;
      }

      const updatedIdea = payload.idea;
      setIdeas((current) =>
        current.map((item) =>
          item.id === updatedIdea.id ? updatedIdea : item,
        ),
      );
      setFeedback({
        type: "success",
        text: `Updated "${updatedIdea.title}" to "${STATUS_LABEL_BY_VALUE[updatedIdea.status]}".`,
      });
    } catch {
      setFeedback({
        type: "error",
        text: "Network error while updating idea status. Please try again.",
      });
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleSoftDelete(idea: IdeaRecord): Promise<void> {
    if (isBusy) {
      return;
    }

    setUpdatingId(idea.id);
    setFeedback(null);

    try {
      const response = await fetch(
        `/api/ideas/${encodeURIComponent(idea.id)}`,
        { method: "DELETE" },
      );

      const payload = (await response.json().catch(() => ({}))) as {
        idea?: IdeaRecord;
        error?: string;
      };

      if (!response.ok || !payload.idea) {
        setFeedback({
          type: "error",
          text: buildErrorMessage(
            response.status,
            payload.error,
            "Unable to delete idea right now.",
          ),
        });
        return;
      }

      const deletedIdea = payload.idea;
      setIdeas((current) =>
        current.map((item) =>
          item.id === deletedIdea.id ? deletedIdea : item,
        ),
      );
      setFeedback({
        type: "success",
        text: `Moved "${deletedIdea.title}" to deleted ideas.`,
      });
    } catch {
      setFeedback({
        type: "error",
        text: "Network error while deleting idea. Please try again.",
      });
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleRestore(idea: IdeaRecord): Promise<void> {
    if (isBusy) {
      return;
    }

    setUpdatingId(idea.id);
    setFeedback(null);

    try {
      const response = await fetch(
        `/api/ideas/${encodeURIComponent(idea.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "restore" }),
        },
      );

      const payload = (await response.json().catch(() => ({}))) as {
        idea?: IdeaRecord;
        error?: string;
      };

      if (!response.ok || !payload.idea) {
        setFeedback({
          type: "error",
          text: buildErrorMessage(
            response.status,
            payload.error,
            "Unable to restore idea right now.",
          ),
        });
        return;
      }

      const restoredIdea = payload.idea;
      setIdeas((current) => {
        const nextActive = sortActiveIdeasByPriority([
          restoredIdea,
          ...current.filter(
            (item) => item.id !== restoredIdea.id && !item.deletedAt,
          ),
        ]);
        const nextDeleted = current.filter(
          (item) => item.id !== restoredIdea.id && Boolean(item.deletedAt),
        );
        return [...nextActive, ...nextDeleted];
      });
      setFeedback({
        type: "success",
        text: `Restored "${restoredIdea.title}" to the top of your ideas.`,
      });
    } catch {
      setFeedback({
        type: "error",
        text: "Network error while restoring idea. Please try again.",
      });
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleMovePriority(
    idea: IdeaRecord,
    direction: "up" | "down",
  ): Promise<void> {
    if (isBusy || showDeleted) {
      return;
    }

    const visibleIndex = visibleIdeas.findIndex((item) => item.id === idea.id);
    if (visibleIndex < 0) {
      return;
    }

    const neighborIndex =
      direction === "up" ? visibleIndex - 1 : visibleIndex + 1;
    if (neighborIndex < 0 || neighborIndex >= visibleIdeas.length) {
      return;
    }

    const neighbor = visibleIdeas[neighborIndex];
    const currentIndexInActive = activeIdeas.findIndex(
      (item) => item.id === idea.id,
    );
    const neighborIndexInActive = activeIdeas.findIndex(
      (item) => item.id === neighbor.id,
    );

    if (currentIndexInActive < 0 || neighborIndexInActive < 0) {
      return;
    }

    const previousIdeas = ideas;
    const reorderedActive = [...activeIdeas];
    reorderedActive[currentIndexInActive] = neighbor;
    reorderedActive[neighborIndexInActive] = idea;

    setIdeas([...reorderedActive, ...deletedIdeas]);
    setIsReordering(true);
    setFeedback(null);

    try {
      const response = await fetch("/api/ideas", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderedIds: reorderedActive.map((item) => item.id),
        }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        ideas?: IdeaRecord[];
        error?: string;
      };

      if (!response.ok || !payload.ideas) {
        setIdeas(previousIdeas);
        setFeedback({
          type: "error",
          text: buildErrorMessage(
            response.status,
            payload.error,
            "Unable to save priority order right now.",
          ),
        });
        return;
      }

      setIdeas(payload.ideas);
    } catch {
      setIdeas(previousIdeas);
      setFeedback({
        type: "error",
        text: "Network error while saving priority order. Please try again.",
      });
    } finally {
      setIsReordering(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <p className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-muted-foreground">
              <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Idea Management</span>
            </p>
            <Badge variant="outline">
              {activeIdeas.length} {activeIdeas.length === 1 ? "idea" : "ideas"}
            </Badge>
          </div>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Idea Dashboard
          </h1>
          <p className="max-w-2xl text-muted-foreground">
            Review captured project ideas and track their progress across review
            statuses.
          </p>
        </div>

        <nav
          aria-label="Idea workspace navigation"
          className="flex flex-wrap items-center gap-2"
        >
          <Link
            href="/idea"
            className={buttonVariants({
              variant: "outline",
              size: "sm",
              className: "min-h-9",
            })}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Capture idea</span>
          </Link>
          <Link
            href="/admin"
            className={buttonVariants({
              variant: "ghost",
              size: "sm",
              className: "min-h-9",
            })}
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Admin</span>
          </Link>
        </nav>
      </div>

      {feedback && (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          aria-live="polite"
          className={cn(
            "flex items-center justify-between gap-3 rounded-md border px-4 py-3 text-sm",
            feedback.type === "error"
              ? "border-destructive/40 bg-destructive/10 text-destructive"
              : "border-border bg-muted/50 text-foreground",
          )}
        >
          <div className="flex items-center gap-2">
            {feedback.type === "error" ? (
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            aria-label="Dismiss message"
            onClick={() => setFeedback(null)}
            className="rounded p-1 text-muted-foreground hover:text-foreground"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          role="group"
          aria-label="Filter ideas by status"
          className="flex flex-wrap gap-2"
        >
          <Button
            type="button"
            size="sm"
            variant={!showDeleted && statusFilter === "all" ? "primary" : "outline"}
            aria-pressed={!showDeleted && statusFilter === "all"}
            onClick={() => {
              setShowDeleted(false);
              setStatusFilter("all");
            }}
          >
            All ({activeIdeas.length})
          </Button>
          {IDEA_STATUSES.map((option) => (
            <Button
              key={option.value}
              type="button"
              size="sm"
              variant={
                !showDeleted && statusFilter === option.value
                  ? "primary"
                  : "outline"
              }
              aria-pressed={!showDeleted && statusFilter === option.value}
              onClick={() => {
                setShowDeleted(false);
                setStatusFilter(option.value);
              }}
            >
              {option.label} ({countsByStatus[option.value]})
            </Button>
          ))}
        </div>

        <Button
          type="button"
          size="sm"
          variant={showDeleted ? "primary" : "ghost"}
          aria-pressed={showDeleted}
          onClick={() => setShowDeleted((current) => !current)}
          className={cn(
            "min-h-8 gap-1.5",
            !showDeleted && "text-muted-foreground hover:text-foreground",
          )}
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Deleted ({deletedIdeas.length})</span>
        </Button>
      </div>

      {showDeleted && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-dashed px-3.5 py-2.5 text-xs text-muted-foreground">
          <span>
            Deleted ideas are hidden from active filters. Restoring an idea
            moves it back to the top of your active list.
          </span>
          <button
            type="button"
            onClick={() => setShowDeleted(false)}
            className="font-medium text-foreground underline underline-offset-4 hover:text-primary"
          >
            Back to active ideas
          </button>
        </div>
      )}

      {visibleIdeas.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>
              {showDeleted
                ? "No deleted ideas"
                : activeIdeas.length === 0
                  ? "No captured ideas yet"
                  : "No ideas match this status"}
            </CardTitle>
            <CardDescription>
              {showDeleted
                ? "Deleted ideas will appear here so you can restore them anytime."
                : activeIdeas.length === 0
                  ? "Ideas submitted through the capture form will appear here for review."
                  : "Switch status filters to view other captured ideas."}
            </CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <ul
          aria-label={showDeleted ? "Deleted ideas" : "Captured ideas"}
          className="space-y-4"
        >
          {visibleIdeas.map((idea, index) => {
            const isUpdating = updatingId === idea.id;
            const selectId = `idea-status-${idea.id}`;

            return (
              <li key={idea.id}>
                <Card>
                  <CardHeader className="pb-3">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <CardTitle className="break-words">
                            {idea.title}
                          </CardTitle>
                          <Badge
                            variant={STATUS_BADGE_VARIANT[idea.status]}
                            className={STATUS_BADGE_CLASS[idea.status]}
                          >
                            {STATUS_LABEL_BY_VALUE[idea.status]}
                          </Badge>
                        </div>
                        <p className="font-mono text-xs text-muted-foreground">
                          Captured{" "}
                          <time dateTime={idea.createdAt}>
                            {formatDateLabel(idea.createdAt)}
                          </time>
                          {showDeleted && idea.deletedAt && (
                            <>
                              {" · Deleted "}
                              <time dateTime={idea.deletedAt}>
                                {formatDateLabel(idea.deletedAt)}
                              </time>
                            </>
                          )}
                        </p>
                      </div>

                      {showDeleted ? (
                        <div className="flex shrink-0 items-center gap-2">
                          {isUpdating && (
                            <Loader2
                              className="h-4 w-4 animate-spin text-muted-foreground"
                              aria-hidden="true"
                            />
                          )}
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={isBusy}
                            onClick={() => void handleRestore(idea)}
                            className="min-h-9"
                          >
                            <RotateCcw
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            <span>Restore to top</span>
                          </Button>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center gap-1.5 sm:shrink-0 sm:justify-end">
                          <div
                            role="group"
                            aria-label={`Priority order for ${idea.title}`}
                            className="flex items-center gap-1"
                          >
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={isBusy || index === 0}
                              aria-label={`Move ${idea.title} higher`}
                              title="Move higher"
                              onClick={() =>
                                void handleMovePriority(idea, "up")
                              }
                              className="h-9 w-9 px-0"
                            >
                              <ArrowUp
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={
                                isBusy || index === visibleIdeas.length - 1
                              }
                              aria-label={`Move ${idea.title} lower`}
                              title="Move lower"
                              onClick={() =>
                                void handleMovePriority(idea, "down")
                              }
                              className="h-9 w-9 px-0"
                            >
                              <ArrowDown
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            </Button>
                          </div>

                          <label htmlFor={selectId} className="sr-only">
                            Status for {idea.title}
                          </label>
                          {isUpdating && (
                            <Loader2
                              className="h-4 w-4 animate-spin text-muted-foreground"
                              aria-hidden="true"
                            />
                          )}
                          <select
                            id={selectId}
                            value={idea.status}
                            disabled={isBusy}
                            onChange={(event) =>
                              void handleStatusChange(
                                idea,
                                event.target.value as IdeaStatus,
                              )
                            }
                            className="h-9 min-w-0 flex-1 rounded-md border border-input bg-background px-3 py-1.5 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto sm:flex-initial"
                          >
                            {IDEA_STATUSES.map((option) => (
                              <option key={option.value} value={option.value}>
                                {option.label}
                              </option>
                            ))}
                          </select>

                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            disabled={isBusy}
                            aria-label={`Delete ${idea.title}`}
                            title="Delete idea"
                            onClick={() => void handleSoftDelete(idea)}
                            className="h-9 w-9 px-0 text-muted-foreground hover:text-destructive"
                          >
                            <Trash2
                              className="h-4 w-4"
                              aria-hidden="true"
                            />
                          </Button>
                        </div>
                      )}
                    </div>
                  </CardHeader>

                  {(idea.description || idea.tags.length > 0) && (
                    <CardContent className="space-y-3">
                      {idea.description && (
                        <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
                          {idea.description}
                        </p>
                      )}

                      {idea.tags.length > 0 && (
                        <ul
                          aria-label={`Tags for ${idea.title}`}
                          className="flex flex-wrap gap-1.5"
                        >
                          {idea.tags.map((tag) => (
                            <li key={tag}>
                              <Badge variant="secondary">{tag}</Badge>
                            </li>
                          ))}
                        </ul>
                      )}
                    </CardContent>
                  )}
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
