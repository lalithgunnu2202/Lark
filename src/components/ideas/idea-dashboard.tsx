"use client";

import { useState } from "react";
import { AlertCircle, CheckCircle2, Lightbulb, Loader2, X } from "lucide-react";
import { Badge, type BadgeVariant } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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

export function IdeaDashboard({ initialIdeas }: IdeaDashboardProps) {
  const [ideas, setIdeas] = useState<IdeaRecord[]>(initialIdeas);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const countsByStatus: Record<IdeaStatus, number> = {
    "not-started": 0,
    "not-considering": 0,
    started: 0,
    done: 0,
  };

  for (const idea of ideas) {
    countsByStatus[idea.status] += 1;
  }

  const visibleIdeas =
    statusFilter === "all"
      ? ideas
      : ideas.filter((idea) => idea.status === statusFilter);

  async function handleStatusChange(
    idea: IdeaRecord,
    nextStatus: IdeaStatus,
  ): Promise<void> {
    if (idea.status === nextStatus) {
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
          text:
            payload.error ??
            (response.status === 401
              ? "Your session expired. Sign in again and retry."
              : "Unable to update idea status right now."),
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

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <p className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-muted-foreground">
            <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Idea Management</span>
          </p>
          <Badge variant="outline">
            {ideas.length} {ideas.length === 1 ? "idea" : "ideas"}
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

      <div
        role="group"
        aria-label="Filter ideas by status"
        className="flex flex-wrap gap-2"
      >
        <Button
          type="button"
          size="sm"
          variant={statusFilter === "all" ? "primary" : "outline"}
          aria-pressed={statusFilter === "all"}
          onClick={() => setStatusFilter("all")}
        >
          All ({ideas.length})
        </Button>
        {IDEA_STATUSES.map((option) => (
          <Button
            key={option.value}
            type="button"
            size="sm"
            variant={statusFilter === option.value ? "primary" : "outline"}
            aria-pressed={statusFilter === option.value}
            onClick={() => setStatusFilter(option.value)}
          >
            {option.label} ({countsByStatus[option.value]})
          </Button>
        ))}
      </div>

      {visibleIdeas.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>
              {ideas.length === 0
                ? "No captured ideas yet"
                : "No ideas match this status"}
            </CardTitle>
            <CardDescription>
              {ideas.length === 0
                ? "Ideas submitted through the capture form will appear here for review."
                : "Switch status filters to view other captured ideas."}
            </CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <ul aria-label="Captured ideas" className="space-y-4">
          {visibleIdeas.map((idea) => {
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
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <label
                          htmlFor={selectId}
                          className="sr-only"
                        >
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
                          disabled={isUpdating}
                          onChange={(event) =>
                            void handleStatusChange(
                              idea,
                              event.target.value as IdeaStatus,
                            )
                          }
                          className="h-10 w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50 sm:h-9 sm:w-auto"
                        >
                          {IDEA_STATUSES.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      </div>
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
