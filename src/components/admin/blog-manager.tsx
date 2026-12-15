"use client";

import { useState, type ChangeEvent, type KeyboardEvent } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  FolderKanban,
  Globe,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from "lucide-react";
import { useTheme } from "@/components/providers/theme-provider";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { Skeleton } from "@/components/ui/skeleton";
import {
  BlogInputSchema,
  normalizeBlogTagList,
  normalizeProjectIdList,
  slugifyBlogTitle,
  type BlogFormValues,
} from "@/lib/blog-schema";
import type { AdminBlogRecord } from "@/lib/blogs";
import { cn } from "@/lib/cn";
import type { TagItem } from "@/lib/discovery";

const MDEditor = dynamic(() => import("@uiw/react-md-editor"), {
  ssr: false,
  loading: () => <Skeleton className="h-[420px] w-full rounded-md" />,
});

export interface ProjectAssociationOption {
  id: string;
  title: string;
  slug: string;
  published: boolean;
}

interface BlogManagerProps {
  initialBlogs: AdminBlogRecord[];
  availableTags: TagItem[];
  availableProjects: ProjectAssociationOption[];
}

type StatusFilter = "all" | "published" | "draft";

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

const EMPTY_FORM_VALUES: BlogFormValues = {
  title: "",
  slug: "",
  summary: "",
  content: "",
  tags: [],
  projectIds: [],
  published: false,
};

function formatDateLabel(isoString: string): string {
  const timestamp = Date.parse(isoString);
  if (Number.isNaN(timestamp) || timestamp <= 0) {
    return "Unknown";
  }
  return DATE_FORMATTER.format(new Date(timestamp));
}

function toFormValues(blog: AdminBlogRecord): BlogFormValues {
  return {
    title: blog.title,
    slug: blog.slug,
    summary: blog.summary,
    content: blog.content,
    tags: blog.tags,
    projectIds: blog.projectIds,
    published: blog.published,
  };
}

export function BlogManager({
  initialBlogs,
  availableTags,
  availableProjects,
}: BlogManagerProps) {
  const router = useRouter();
  const { resolvedTheme } = useTheme();
  const [blogs, setBlogs] = useState<AdminBlogRecord[]>(initialBlogs);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [editorMode, setEditorMode] = useState<"closed" | "create" | "edit">(
    "closed",
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [slugTouched, setSlugTouched] = useState(false);
  const [tagDraft, setTagDraft] = useState("");
  const [busyBlogId, setBusyBlogId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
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
    formState: { errors, isSubmitting },
  } = useForm<BlogFormValues>({
    defaultValues: EMPTY_FORM_VALUES,
  });

  const watchedTitle = useWatch({ control, name: "title" });
  const watchedTags = useWatch({ control, name: "tags" });
  const watchedProjectIds = useWatch({ control, name: "projectIds" });
  const watchedContent = useWatch({ control, name: "content" });

  const projectMap = new Map(
    availableProjects.map((project) => [project.id, project]),
  );

  const publishedCount = blogs.filter((blog) => blog.published).length;
  const draftCount = blogs.length - publishedCount;

  const visibleBlogs = blogs.filter((blog) => {
    if (statusFilter === "published") {
      return blog.published;
    }
    if (statusFilter === "draft") {
      return !blog.published;
    }
    return true;
  });

  function openCreateEditor(): void {
    setStatusMessage(null);
    setConfirmDeleteId(null);
    setEditingId(null);
    setSlugTouched(false);
    setTagDraft("");
    reset(EMPTY_FORM_VALUES);
    setEditorMode("create");
  }

  function openEditEditor(blog: AdminBlogRecord): void {
    setStatusMessage(null);
    setConfirmDeleteId(null);
    setEditingId(blog.id);
    setSlugTouched(true);
    setTagDraft("");
    reset(toFormValues(blog));
    setEditorMode("edit");
  }

  function closeEditor(): void {
    setEditorMode("closed");
    setEditingId(null);
    setTagDraft("");
    clearErrors();
  }

  function handleTitleChange(event: ChangeEvent<HTMLInputElement>): void {
    const nextTitle = event.target.value;
    setValue("title", nextTitle, { shouldValidate: false });
    if (editorMode === "create" && !slugTouched) {
      setValue("slug", slugifyBlogTitle(nextTitle), { shouldValidate: false });
    }
  }

  function handleSlugChange(event: ChangeEvent<HTMLInputElement>): void {
    setSlugTouched(true);
    setValue("slug", event.target.value, { shouldValidate: false });
  }

  function regenerateSlugFromTitle(): void {
    setValue("slug", slugifyBlogTitle(watchedTitle ?? ""), {
      shouldValidate: true,
    });
    setSlugTouched(false);
  }

  function addTag(rawTag: string): void {
    const cleaned = rawTag.trim();
    if (!cleaned) {
      return;
    }
    const nextList = normalizeBlogTagList([...(watchedTags ?? []), cleaned]);
    setValue("tags", nextList, { shouldValidate: true });
  }

  function handleAddTagDraft(): void {
    const parts = tagDraft.split(",");
    const additions = parts.map((part) => part.trim()).filter(Boolean);
    if (additions.length === 0) {
      return;
    }
    const nextList = normalizeBlogTagList([
      ...(watchedTags ?? []),
      ...additions,
    ]);
    setValue("tags", nextList, { shouldValidate: true });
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
    const nextList = (watchedTags ?? []).filter(
      (item) => item.trim().toLowerCase() !== targetKey,
    );
    setValue("tags", nextList, { shouldValidate: true });
  }

  function toggleProjectAssociation(projectId: string): void {
    const currentIds = watchedProjectIds ?? [];
    const exists = currentIds.includes(projectId);
    const nextIds = exists
      ? currentIds.filter((id) => id !== projectId)
      : normalizeProjectIdList([...currentIds, projectId]);
    setValue("projectIds", nextIds, { shouldValidate: true });
  }

  function buildApiErrorMessage(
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

  async function onSubmit(values: BlogFormValues): Promise<void> {
    clearErrors();
    setStatusMessage(null);

    const pendingTags = tagDraft
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
    const mergedTags = normalizeBlogTagList([
      ...(values.tags ?? []),
      ...pendingTags,
    ]);
    if (pendingTags.length > 0) {
      setValue("tags", mergedTags);
      setTagDraft("");
    }

    const parsed = BlogInputSchema.safeParse({
      ...values,
      tags: mergedTags,
    });
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (typeof field === "string") {
          setError(field as keyof BlogFormValues, {
            message: issue.message,
          });
        }
      }
      setStatusMessage({
        type: "error",
        text: "Please fix the highlighted fields before saving.",
      });
      return;
    }

    const isEditing = editorMode === "edit" && editingId !== null;
    const endpoint = isEditing
      ? `/api/admin/blogs/${encodeURIComponent(editingId)}`
      : "/api/admin/blogs";
    const method = isEditing ? "PATCH" : "POST";

    try {
      const response = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        blog?: AdminBlogRecord;
        error?: string;
        fieldErrors?: Record<string, string>;
      };

      if (!response.ok || !payload.blog) {
        if (payload.fieldErrors) {
          for (const [field, message] of Object.entries(payload.fieldErrors)) {
            setError(field as keyof BlogFormValues, { message });
          }
        }
        setStatusMessage({
          type: "error",
          text: buildApiErrorMessage(
            response.status,
            payload.error,
            "Unable to save article.",
          ),
        });
        return;
      }

      const savedBlog = payload.blog;
      setBlogs((current) => {
        if (isEditing) {
          return current.map((item) =>
            item.id === savedBlog.id ? savedBlog : item,
          );
        }
        return [savedBlog, ...current];
      });

      setStatusMessage({
        type: "success",
        text: isEditing
          ? `Updated "${savedBlog.title}".`
          : `Created "${savedBlog.title}".`,
      });
      closeEditor();
      router.refresh();
    } catch {
      setStatusMessage({
        type: "error",
        text: "Network error while saving article.",
      });
    }
  }

  async function handleTogglePublish(blog: AdminBlogRecord): Promise<void> {
    setBusyBlogId(blog.id);
    setStatusMessage(null);

    try {
      const response = await fetch(
        `/api/admin/blogs/${encodeURIComponent(blog.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...toFormValues(blog),
            published: !blog.published,
          }),
        },
      );

      const payload = (await response.json().catch(() => ({}))) as {
        blog?: AdminBlogRecord;
        error?: string;
      };

      if (!response.ok || !payload.blog) {
        setStatusMessage({
          type: "error",
          text: buildApiErrorMessage(
            response.status,
            payload.error,
            "Failed to update publish status.",
          ),
        });
        return;
      }

      const updated = payload.blog;
      setBlogs((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      );
      setStatusMessage({
        type: "success",
        text: updated.published
          ? `Published "${updated.title}".`
          : `Moved "${updated.title}" to drafts.`,
      });
      router.refresh();
    } catch {
      setStatusMessage({
        type: "error",
        text: "Network error while updating publish status.",
      });
    } finally {
      setBusyBlogId(null);
    }
  }

  async function handleDeleteBlog(blog: AdminBlogRecord): Promise<void> {
    setBusyBlogId(blog.id);
    setStatusMessage(null);

    try {
      const response = await fetch(
        `/api/admin/blogs/${encodeURIComponent(blog.id)}`,
        { method: "DELETE" },
      );

      const payload = (await response.json().catch(() => ({}))) as {
        deleted?: boolean;
        error?: string;
      };

      if (!response.ok || !payload.deleted) {
        setStatusMessage({
          type: "error",
          text: buildApiErrorMessage(
            response.status,
            payload.error,
            "Failed to delete article.",
          ),
        });
        return;
      }

      setBlogs((current) => current.filter((item) => item.id !== blog.id));
      if (editingId === blog.id) {
        closeEditor();
      }
      setConfirmDeleteId(null);
      setStatusMessage({
        type: "success",
        text: `Deleted "${blog.title}".`,
      });
      router.refresh();
    } catch {
      setStatusMessage({
        type: "error",
        text: "Network error while deleting article.",
      });
    } finally {
      setBusyBlogId(null);
    }
  }

  const selectedTagKeys = new Set(
    (watchedTags ?? []).map((tag) => tag.trim().toLowerCase()),
  );
  const unselectedAvailableTags = availableTags.filter(
    (tag) => !selectedTagKeys.has(tag.name.toLowerCase()),
  );
  const selectedProjectIdSet = new Set(watchedProjectIds ?? []);
  const editorColorMode = resolvedTheme === "dark" ? "dark" : "light";

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <div className="flex items-center gap-2">
            <p className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
              Administration
            </p>
            <Badge variant="outline">
              {publishedCount} published · {draftCount} drafts
            </Badge>
          </div>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
            Blog Management
          </h1>
          <p className="mt-2 text-muted-foreground">
            Author, preview, publish, and link technical articles to projects
            without editing source files.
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
          {editorMode === "closed" ? (
            <Button type="button" size="sm" onClick={openCreateEditor}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>New article</span>
            </Button>
          ) : (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={closeEditor}
            >
              <X className="h-4 w-4" aria-hidden="true" />
              <span>Cancel editor</span>
            </Button>
          )}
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

      {editorMode !== "closed" && (
        <Card>
          <CardHeader>
            <CardTitle>
              {editorMode === "edit" ? "Edit article" : "Create new article"}
            </CardTitle>
            <CardDescription>
              Draft articles remain hidden from the public blog until published.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleSubmit(onSubmit)}
              className="space-y-6"
              noValidate
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="blog-title" className="block text-sm font-medium">
                    Title
                  </label>
                  <input
                    id="blog-title"
                    type="text"
                    disabled={isSubmitting}
                    aria-invalid={errors.title ? "true" : undefined}
                    placeholder="Designing Predictable Background Workers"
                    className={INPUT_CLASS}
                    {...register("title", { onChange: handleTitleChange })}
                  />
                  {errors.title && (
                    <p className="text-xs text-destructive">
                      {errors.title.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="blog-slug"
                      className="block text-sm font-medium"
                    >
                      Slug
                    </label>
                    <button
                      type="button"
                      onClick={regenerateSlugFromTitle}
                      disabled={isSubmitting}
                      className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground disabled:opacity-50"
                    >
                      <RefreshCw className="h-3 w-3" aria-hidden="true" />
                      <span>From title</span>
                    </button>
                  </div>
                  <input
                    id="blog-slug"
                    type="text"
                    disabled={isSubmitting}
                    aria-invalid={errors.slug ? "true" : undefined}
                    placeholder="designing-predictable-background-workers"
                    className={cn(INPUT_CLASS, "font-mono text-xs sm:text-sm")}
                    {...register("slug", { onChange: handleSlugChange })}
                  />
                  {errors.slug && (
                    <p className="text-xs text-destructive">
                      {errors.slug.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="blog-summary"
                  className="block text-sm font-medium"
                >
                  Summary
                </label>
                <textarea
                  id="blog-summary"
                  rows={3}
                  disabled={isSubmitting}
                  aria-invalid={errors.summary ? "true" : undefined}
                  placeholder="Short description shown on blog cards and article headers."
                  className={TEXTAREA_CLASS}
                  {...register("summary")}
                />
                {errors.summary && (
                  <p className="text-xs text-destructive">
                    {errors.summary.message}
                  </p>
                )}
              </div>

              <div className="space-y-3">
                <div>
                  <label
                    htmlFor="blog-tag-input"
                    className="block text-sm font-medium"
                  >
                    Tags
                  </label>
                  <p className="text-xs text-muted-foreground">
                    Add technology, domain, or topic tags used for filtering.
                  </p>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    id="blog-tag-input"
                    type="text"
                    disabled={isSubmitting}
                    value={tagDraft}
                    onChange={(event) => setTagDraft(event.target.value)}
                    onKeyDown={handleTagInputKeyDown}
                    placeholder="Type a tag and press Enter (e.g. Architecture)"
                    className={INPUT_CLASS}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isSubmitting || tagDraft.trim().length === 0}
                    onClick={handleAddTagDraft}
                    className="shrink-0"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>Add tag</span>
                  </Button>
                </div>

                {(watchedTags ?? []).length > 0 && (
                  <ul
                    aria-label="Selected article tags"
                    className="flex flex-wrap gap-2"
                  >
                    {(watchedTags ?? []).map((tag) => (
                      <li key={tag}>
                        <span className="inline-flex items-center gap-1 rounded-md border bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground">
                          <span>{tag}</span>
                          <button
                            type="button"
                            aria-label={`Remove ${tag}`}
                            disabled={isSubmitting}
                            onClick={() => removeTag(tag)}
                            className="rounded p-0.5 text-muted-foreground hover:text-foreground"
                          >
                            <X className="h-3 w-3" aria-hidden="true" />
                          </button>
                        </span>
                      </li>
                    ))}
                  </ul>
                )}

                {unselectedAvailableTags.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-medium text-muted-foreground">
                      Quick-add existing tags
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {unselectedAvailableTags.map((tag) => (
                        <button
                          key={tag.id}
                          type="button"
                          disabled={isSubmitting}
                          onClick={() => addTag(tag.name)}
                          className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs text-muted-foreground transition-colors hover:border-foreground/40 hover:text-foreground disabled:opacity-50"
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

              <div className="space-y-3">
                <div>
                  <span className="block text-sm font-medium">
                    Associated Projects
                  </span>
                  <p className="text-xs text-muted-foreground">
                    Link this article to related portfolio projects.
                  </p>
                </div>

                {availableProjects.length === 0 ? (
                  <p className="rounded-md border bg-muted/20 px-3 py-2 text-xs text-muted-foreground">
                    No projects exist yet. Create a project in Projects Management
                    to link articles to it.
                  </p>
                ) : (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {availableProjects.map((project) => {
                      const isSelected = selectedProjectIdSet.has(project.id);
                      return (
                        <label
                          key={project.id}
                          className={cn(
                            "flex cursor-pointer items-start gap-2.5 rounded-md border px-3 py-2 text-sm transition-colors",
                            isSelected
                              ? "border-primary bg-muted/50"
                              : "hover:bg-muted/30",
                            isSubmitting && "cursor-not-allowed opacity-50",
                          )}
                        >
                          <input
                            type="checkbox"
                            checked={isSelected}
                            disabled={isSubmitting}
                            onChange={() =>
                              toggleProjectAssociation(project.id)
                            }
                            className="mt-0.5 h-4 w-4 rounded border-input accent-primary"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="truncate font-medium">
                                {project.title}
                              </span>
                              {!project.published && (
                                <Badge variant="outline" className="text-[10px]">
                                  Draft
                                </Badge>
                              )}
                            </div>
                            <p className="truncate font-mono text-xs text-muted-foreground">
                              /projects/{project.slug}
                            </p>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                )}

                {errors.projectIds && (
                  <p className="text-xs text-destructive">
                    {errors.projectIds.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor="blog-content"
                    className="block text-sm font-medium"
                  >
                    Article Content (Markdown)
                  </label>
                  <span className="text-xs text-muted-foreground">
                    Use toolbar toggles for edit, split live, or preview mode
                  </span>
                </div>

                <div
                  data-color-mode={editorColorMode}
                  className="overflow-hidden rounded-md border"
                >
                  <MDEditor
                    value={watchedContent ?? ""}
                    onChange={(nextValue) =>
                      setValue("content", nextValue ?? "", {
                        shouldValidate: true,
                      })
                    }
                    height={420}
                    minHeight={260}
                    preview="live"
                    textareaProps={{
                      id: "blog-content",
                      disabled: isSubmitting,
                      placeholder:
                        "## Problem Context\n\nWrite your technical article in GitHub-Flavored Markdown...",
                    }}
                    components={{
                      preview: (source) => (
                        <div className="p-2">
                          {source.trim() ? (
                            <MarkdownContent content={source} />
                          ) : (
                            <p className="text-sm text-muted-foreground">
                              Nothing to preview yet.
                            </p>
                          )}
                        </div>
                      ),
                    }}
                  />
                </div>

                {errors.content && (
                  <p className="text-xs text-destructive">
                    {errors.content.message}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-4 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
                <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium">
                  <input
                    type="checkbox"
                    disabled={isSubmitting}
                    className="h-4 w-4 rounded border-input accent-primary"
                    {...register("published")}
                  />
                  <span>Publish to public blog</span>
                </label>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isSubmitting}
                    onClick={closeEditor}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting && (
                      <Loader2
                        className="h-4 w-4 animate-spin"
                        aria-hidden="true"
                      />
                    )}
                    <span>
                      {isSubmitting
                        ? "Saving..."
                        : editorMode === "edit"
                          ? "Save changes"
                          : "Create article"}
                    </span>
                  </Button>
                </div>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="group"
            aria-label="Filter articles by publication state"
            className="inline-flex rounded-md border bg-muted/30 p-1"
          >
            {(
              [
                { key: "all", label: `All (${blogs.length})` },
                { key: "published", label: `Published (${publishedCount})` },
                { key: "draft", label: `Drafts (${draftCount})` },
              ] as const
            ).map((option) => (
              <button
                key={option.key}
                type="button"
                aria-pressed={statusFilter === option.key}
                onClick={() => setStatusFilter(option.key)}
                className={cn(
                  "rounded px-3 py-1 text-xs font-medium transition-colors",
                  statusFilter === option.key
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        {visibleBlogs.length === 0 ? (
          <Card>
            <CardHeader>
              <CardTitle>
                {blogs.length === 0
                  ? "No articles yet"
                  : "No articles match this filter"}
              </CardTitle>
              <CardDescription>
                {blogs.length === 0
                  ? "Write your first technical article to populate the blog archive."
                  : "Switch filters or create a new article."}
              </CardDescription>
            </CardHeader>
            {blogs.length === 0 && editorMode === "closed" && (
              <CardContent>
                <Button type="button" size="sm" onClick={openCreateEditor}>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Create first article</span>
                </Button>
              </CardContent>
            )}
          </Card>
        ) : (
          <ul className="space-y-4">
            {visibleBlogs.map((blog) => {
              const isBusy = busyBlogId === blog.id;
              const confirmingDelete = confirmDeleteId === blog.id;
              const linkedProjects = blog.projectIds
                .map((id) => projectMap.get(id))
                .filter((project): project is ProjectAssociationOption =>
                  Boolean(project),
                );

              return (
                <li key={blog.id}>
                  <Card>
                    <CardHeader className="pb-3">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <CardTitle className="truncate">
                              {blog.title}
                            </CardTitle>
                            <Badge
                              variant={blog.published ? "default" : "outline"}
                            >
                              {blog.published ? "Published" : "Draft"}
                            </Badge>
                          </div>
                          <p className="font-mono text-xs text-muted-foreground">
                            /blog/{blog.slug} · Updated{" "}
                            {formatDateLabel(blog.updatedAt)} ·{" "}
                            {blog.readingTimeMinutes} min read
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {blog.published && (
                            <Link
                              href={`/blog/${encodeURIComponent(blog.slug)}`}
                              className={buttonVariants({
                                variant: "ghost",
                                size: "sm",
                              })}
                            >
                              <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>View</span>
                              <ArrowUpRight
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            </Link>
                          )}

                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={isBusy}
                            onClick={() => handleTogglePublish(blog)}
                          >
                            {blog.published ? "Unpublish" : "Publish"}
                          </Button>

                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={isBusy}
                            onClick={() => openEditEditor(blog)}
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Edit</span>
                          </Button>

                          {!confirmingDelete ? (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              disabled={isBusy}
                              onClick={() => setConfirmDeleteId(blog.id)}
                              className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Delete</span>
                            </Button>
                          ) : (
                            <div className="flex items-center gap-1.5">
                              <Button
                                type="button"
                                variant="destructive"
                                size="sm"
                                disabled={isBusy}
                                onClick={() => handleDeleteBlog(blog)}
                              >
                                {isBusy ? "Deleting..." : "Confirm delete"}
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                disabled={isBusy}
                                onClick={() => setConfirmDeleteId(null)}
                              >
                                Cancel
                              </Button>
                            </div>
                          )}
                        </div>
                      </div>
                    </CardHeader>

                    <CardContent className="space-y-3">
                      {blog.summary && (
                        <p className="text-sm leading-relaxed text-muted-foreground">
                          {blog.summary}
                        </p>
                      )}

                      {linkedProjects.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                          <span className="inline-flex items-center gap-1 font-medium">
                            <FolderKanban
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            <span>Projects:</span>
                          </span>
                          {linkedProjects.map((project) => (
                            <Badge key={project.id} variant="outline">
                              {project.title}
                            </Badge>
                          ))}
                        </div>
                      )}

                      {blog.tags.length > 0 && (
                        <ul
                          aria-label={`Tags for ${blog.title}`}
                          className="flex flex-wrap gap-1.5"
                        >
                          {blog.tags.map((tag) => (
                            <li key={tag}>
                              <Badge variant="secondary">{tag}</Badge>
                            </li>
                          ))}
                        </ul>
                      )}
                    </CardContent>
                  </Card>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
