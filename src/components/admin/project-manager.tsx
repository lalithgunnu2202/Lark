"use client";

import { useState, type ChangeEvent, type KeyboardEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  Eye,
  FileEdit,
  Globe,
  ImagePlus,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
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
import { MarkdownContent } from "@/components/ui/markdown-content";
import { cn } from "@/lib/cn";
import type { TagItem } from "@/lib/discovery";
import {
  normalizeTechnologyList,
  ProjectInputSchema,
  slugifyProjectTitle,
  type ProjectFormValues,
} from "@/lib/project-schema";
import type { AdminProjectRecord } from "@/lib/projects";

interface ProjectManagerProps {
  initialProjects: AdminProjectRecord[];
  availableTags: TagItem[];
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

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const ALLOWED_UPLOAD_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
]);

const EMPTY_FORM_VALUES: ProjectFormValues = {
  title: "",
  slug: "",
  summary: "",
  content: "",
  technologies: [],
  repositoryUrl: "",
  demoUrl: "",
  imageUrl: "",
  published: false,
};

function formatDateLabel(isoString: string): string {
  const timestamp = Date.parse(isoString);
  if (Number.isNaN(timestamp) || timestamp <= 0) {
    return "Unknown";
  }
  return DATE_FORMATTER.format(new Date(timestamp));
}

function toFormValues(project: AdminProjectRecord): ProjectFormValues {
  return {
    title: project.title,
    slug: project.slug,
    summary: project.summary,
    content: project.content,
    technologies: project.technologies,
    repositoryUrl: project.repositoryUrl ?? "",
    demoUrl: project.demoUrl ?? "",
    imageUrl: project.imageUrl ?? "",
    published: project.published,
  };
}

export function ProjectManager({
  initialProjects,
  availableTags,
}: ProjectManagerProps) {
  const router = useRouter();
  const [projects, setProjects] = useState<AdminProjectRecord[]>(initialProjects);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [editorMode, setEditorMode] = useState<"closed" | "create" | "edit">(
    "closed",
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [slugTouched, setSlugTouched] = useState(false);
  const [tagDraft, setTagDraft] = useState("");
  const [contentTab, setContentTab] = useState<"write" | "preview">("write");
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [failedPreviewUrl, setFailedPreviewUrl] = useState<string | null>(null);
  const [busyProjectId, setBusyProjectId] = useState<string | null>(null);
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
  } = useForm<ProjectFormValues>({
    defaultValues: EMPTY_FORM_VALUES,
  });

  const watchedTitle = useWatch({ control, name: "title" });
  const watchedTechnologies = useWatch({ control, name: "technologies" });
  const watchedContent = useWatch({ control, name: "content" });
  const watchedImageUrl = useWatch({ control, name: "imageUrl" });

  const publishedCount = projects.filter((project) => project.published).length;
  const draftCount = projects.length - publishedCount;

  const visibleProjects = projects.filter((project) => {
    if (statusFilter === "published") {
      return project.published;
    }
    if (statusFilter === "draft") {
      return !project.published;
    }
    return true;
  });

  function openCreateEditor(): void {
    setStatusMessage(null);
    setConfirmDeleteId(null);
    setEditingId(null);
    setSlugTouched(false);
    setTagDraft("");
    setContentTab("write");
    reset(EMPTY_FORM_VALUES);
    setEditorMode("create");
  }

  function openEditEditor(project: AdminProjectRecord): void {
    setStatusMessage(null);
    setConfirmDeleteId(null);
    setEditingId(project.id);
    setSlugTouched(true);
    setTagDraft("");
    setContentTab("write");
    reset(toFormValues(project));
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
      setValue("slug", slugifyProjectTitle(nextTitle), { shouldValidate: false });
    }
  }

  function handleSlugChange(event: ChangeEvent<HTMLInputElement>): void {
    setSlugTouched(true);
    setValue("slug", event.target.value, { shouldValidate: false });
  }

  function regenerateSlugFromTitle(): void {
    setValue("slug", slugifyProjectTitle(watchedTitle ?? ""), {
      shouldValidate: true,
    });
    setSlugTouched(false);
  }

  function addTechnology(rawTag: string): void {
    const cleaned = rawTag.trim();
    if (!cleaned) {
      return;
    }
    const nextList = normalizeTechnologyList([
      ...(watchedTechnologies ?? []),
      cleaned,
    ]);
    setValue("technologies", nextList, { shouldValidate: true });
  }

  function handleAddTagDraft(): void {
    const parts = tagDraft.split(",");
    const additions = parts.map((part) => part.trim()).filter(Boolean);
    if (additions.length === 0) {
      return;
    }
    const nextList = normalizeTechnologyList([
      ...(watchedTechnologies ?? []),
      ...additions,
    ]);
    setValue("technologies", nextList, { shouldValidate: true });
    setTagDraft("");
  }

  function handleTagInputKeyDown(event: KeyboardEvent<HTMLInputElement>): void {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      handleAddTagDraft();
    }
  }

  function removeTechnology(target: string): void {
    const targetKey = target.trim().toLowerCase();
    const nextList = (watchedTechnologies ?? []).filter(
      (item) => item.trim().toLowerCase() !== targetKey,
    );
    setValue("technologies", nextList, { shouldValidate: true });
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

  async function handleImageFileChange(
    event: ChangeEvent<HTMLInputElement>,
  ): Promise<void> {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) {
      return;
    }

    clearErrors("imageUrl");
    setStatusMessage(null);

    if (!ALLOWED_UPLOAD_MIME_TYPES.has(file.type)) {
      setError("imageUrl", {
        message: "Unsupported image format. Use JPEG, PNG, WebP, GIF, or AVIF.",
      });
      return;
    }

    if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
      setError("imageUrl", {
        message: "Image must be between 1 byte and 5 MB.",
      });
      return;
    }

    setIsUploadingImage(true);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/admin/upload", {
        method: "POST",
        body: formData,
      });
      const payload = (await response.json().catch(() => ({}))) as {
        url?: string;
        error?: string;
      };

      if (!response.ok || !payload.url) {
        setError("imageUrl", {
          message: buildApiErrorMessage(
            response.status,
            payload.error,
            "Failed to upload image. You can paste a URL instead.",
          ),
        });
        return;
      }

      setFailedPreviewUrl(null);
      setValue("imageUrl", payload.url, { shouldValidate: true });
      setStatusMessage({
        type: "success",
        text: "Image uploaded to Cloudinary.",
      });
    } catch {
      setError("imageUrl", {
        message: "Network error while uploading image.",
      });
    } finally {
      setIsUploadingImage(false);
    }
  }

  async function onSubmit(values: ProjectFormValues): Promise<void> {
    clearErrors();
    setStatusMessage(null);

    const pendingTags = tagDraft
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
    const mergedTechnologies = normalizeTechnologyList([
      ...(values.technologies ?? []),
      ...pendingTags,
    ]);
    if (pendingTags.length > 0) {
      setValue("technologies", mergedTechnologies);
      setTagDraft("");
    }

    const parsed = ProjectInputSchema.safeParse({
      ...values,
      technologies: mergedTechnologies,
    });
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (typeof field === "string") {
          setError(field as keyof ProjectFormValues, {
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
      ? `/api/admin/projects/${encodeURIComponent(editingId)}`
      : "/api/admin/projects";
    const method = isEditing ? "PATCH" : "POST";

    try {
      const response = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        project?: AdminProjectRecord;
        error?: string;
        fieldErrors?: Record<string, string>;
      };

      if (!response.ok || !payload.project) {
        if (payload.fieldErrors) {
          for (const [field, message] of Object.entries(payload.fieldErrors)) {
            setError(field as keyof ProjectFormValues, { message });
          }
        }
        setStatusMessage({
          type: "error",
          text: buildApiErrorMessage(
            response.status,
            payload.error,
            "Unable to save project.",
          ),
        });
        return;
      }

      const savedProject = payload.project;
      setProjects((current) => {
        if (isEditing) {
          return current.map((item) =>
            item.id === savedProject.id ? savedProject : item,
          );
        }
        return [savedProject, ...current];
      });

      setStatusMessage({
        type: "success",
        text: isEditing
          ? `Updated "${savedProject.title}".`
          : `Created "${savedProject.title}".`,
      });
      closeEditor();
      router.refresh();
    } catch {
      setStatusMessage({
        type: "error",
        text: "Network error while saving project.",
      });
    }
  }

  async function handleTogglePublish(project: AdminProjectRecord): Promise<void> {
    setBusyProjectId(project.id);
    setStatusMessage(null);

    try {
      const response = await fetch(
        `/api/admin/projects/${encodeURIComponent(project.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...toFormValues(project),
            published: !project.published,
          }),
        },
      );

      const payload = (await response.json().catch(() => ({}))) as {
        project?: AdminProjectRecord;
        error?: string;
      };

      if (!response.ok || !payload.project) {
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

      const updated = payload.project;
      setProjects((current) =>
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
      setBusyProjectId(null);
    }
  }

  async function handleDeleteProject(project: AdminProjectRecord): Promise<void> {
    setBusyProjectId(project.id);
    setStatusMessage(null);

    try {
      const response = await fetch(
        `/api/admin/projects/${encodeURIComponent(project.id)}`,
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
            "Failed to delete project.",
          ),
        });
        return;
      }

      setProjects((current) =>
        current.filter((item) => item.id !== project.id),
      );
      if (editingId === project.id) {
        closeEditor();
      }
      setConfirmDeleteId(null);
      setStatusMessage({
        type: "success",
        text: `Deleted "${project.title}".`,
      });
      router.refresh();
    } catch {
      setStatusMessage({
        type: "error",
        text: "Network error while deleting project.",
      });
    } finally {
      setBusyProjectId(null);
    }
  }

  const selectedTagKeys = new Set(
    (watchedTechnologies ?? []).map((tag) => tag.trim().toLowerCase()),
  );
  const unselectedAvailableTags = availableTags.filter(
    (tag) => !selectedTagKeys.has(tag.name.toLowerCase()),
  );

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
            Projects Management
          </h1>
          <p className="mt-2 text-muted-foreground">
            Create, edit, publish, and remove portfolio projects without editing
            source files.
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
              <span>New project</span>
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
            className="rounded p-1 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {editorMode !== "closed" && (
        <Card>
          <CardHeader>
            <CardTitle>
              {editorMode === "edit" ? "Edit project" : "Create new project"}
            </CardTitle>
            <CardDescription>
              Draft projects stay hidden from the public archive and detail
              routes until published.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="project-title" className="block text-sm font-medium">
                    Title
                  </label>
                  <input
                    id="project-title"
                    type="text"
                    disabled={isSubmitting}
                    aria-invalid={errors.title ? "true" : undefined}
                    placeholder="Distributed Task Queue"
                    className={INPUT_CLASS}
                    {...register("title", { onChange: handleTitleChange })}
                  />
                  {errors.title && (
                    <p className="text-xs text-destructive">{errors.title.message}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="project-slug" className="block text-sm font-medium">
                      Slug
                    </label>
                    <button
                      type="button"
                      onClick={regenerateSlugFromTitle}
                      disabled={isSubmitting}
                      className="inline-flex items-center gap-1 rounded-sm text-xs text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                    >
                      <RefreshCw className="h-3 w-3" aria-hidden="true" />
                      <span>From title</span>
                    </button>
                  </div>
                  <input
                    id="project-slug"
                    type="text"
                    disabled={isSubmitting}
                    aria-invalid={errors.slug ? "true" : undefined}
                    placeholder="distributed-task-queue"
                    className={cn(INPUT_CLASS, "font-mono text-xs sm:text-sm")}
                    {...register("slug", { onChange: handleSlugChange })}
                  />
                  {errors.slug && (
                    <p className="text-xs text-destructive">{errors.slug.message}</p>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="project-summary" className="block text-sm font-medium">
                  Summary
                </label>
                <textarea
                  id="project-summary"
                  rows={3}
                  disabled={isSubmitting}
                  aria-invalid={errors.summary ? "true" : undefined}
                  placeholder="Concise overview displayed on project archive cards and page headers."
                  className={TEXTAREA_CLASS}
                  {...register("summary")}
                />
                {errors.summary && (
                  <p className="text-xs text-destructive">{errors.summary.message}</p>
                )}
              </div>

              <div className="space-y-3">
                <div>
                  <label htmlFor="project-tag-input" className="block text-sm font-medium">
                    Technologies &amp; Tags
                  </label>
                  <p className="text-xs text-muted-foreground">
                    Add technologies, domains, or topics used for filtering on the
                    public site.
                  </p>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    id="project-tag-input"
                    type="text"
                    disabled={isSubmitting}
                    value={tagDraft}
                    onChange={(event) => setTagDraft(event.target.value)}
                    onKeyDown={handleTagInputKeyDown}
                    placeholder="Type a tag and press Enter (e.g. TypeScript)"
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

                {(watchedTechnologies ?? []).length > 0 && (
                  <ul
                    aria-label="Selected project tags"
                    className="flex flex-wrap gap-2"
                  >
                    {(watchedTechnologies ?? []).map((tech) => (
                      <li key={tech}>
                        <span className="inline-flex items-center gap-1 rounded-md border bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground">
                          <span>{tech}</span>
                          <button
                            type="button"
                            aria-label={`Remove ${tech}`}
                            disabled={isSubmitting}
                            onClick={() => removeTechnology(tech)}
                            className="rounded p-0.5 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
                          onClick={() => addTechnology(tag.name)}
                          className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs text-muted-foreground transition-colors hover:border-foreground/40 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                        >
                          <Plus className="h-3 w-3" aria-hidden="true" />
                          <span>{tag.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {errors.technologies && (
                  <p className="text-xs text-destructive">
                    {errors.technologies.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="project-content" className="block text-sm font-medium">
                    Implementation Details (Markdown)
                  </label>
                  <div
                    role="tablist"
                    aria-label="Technical content view"
                    className="inline-flex rounded-md border bg-muted/40 p-0.5"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={contentTab === "write"}
                      onClick={() => setContentTab("write")}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        contentTab === "write"
                          ? "bg-background text-foreground shadow-xs"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      <FileEdit className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Write</span>
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={contentTab === "preview"}
                      onClick={() => setContentTab("preview")}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        contentTab === "preview"
                          ? "bg-background text-foreground shadow-xs"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Preview</span>
                    </button>
                  </div>
                </div>

                {contentTab === "write" ? (
                  <textarea
                    id="project-content"
                    rows={10}
                    disabled={isSubmitting}
                    aria-invalid={errors.content ? "true" : undefined}
                    placeholder="## Architecture&#10;&#10;Describe technical decisions, tradeoffs, and implementation details in Markdown..."
                    className={cn(TEXTAREA_CLASS, "font-mono text-xs sm:text-sm")}
                    {...register("content")}
                  />
                ) : (
                  <div className="min-h-56 rounded-md border bg-muted/20 p-4">
                    {watchedContent?.trim() ? (
                      <MarkdownContent content={watchedContent} />
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        Nothing to preview yet.
                      </p>
                    )}
                  </div>
                )}

                {errors.content && (
                  <p className="text-xs text-destructive">{errors.content.message}</p>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="project-repo-url" className="block text-sm font-medium">
                    Repository URL (optional)
                  </label>
                  <input
                    id="project-repo-url"
                    type="url"
                    disabled={isSubmitting}
                    aria-invalid={errors.repositoryUrl ? "true" : undefined}
                    placeholder="https://github.com/username/project"
                    className={INPUT_CLASS}
                    {...register("repositoryUrl")}
                  />
                  {errors.repositoryUrl && (
                    <p className="text-xs text-destructive">
                      {errors.repositoryUrl.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="project-demo-url" className="block text-sm font-medium">
                    Live Demo URL (optional)
                  </label>
                  <input
                    id="project-demo-url"
                    type="url"
                    disabled={isSubmitting}
                    aria-invalid={errors.demoUrl ? "true" : undefined}
                    placeholder="https://demo.example.com"
                    className={INPUT_CLASS}
                    {...register("demoUrl")}
                  />
                  {errors.demoUrl && (
                    <p className="text-xs text-destructive">
                      {errors.demoUrl.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-3">
                <label htmlFor="project-image-url" className="block text-sm font-medium">
                  Preview Media / Image (optional)
                </label>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    id="project-image-url"
                    type="text"
                    disabled={isSubmitting || isUploadingImage}
                    aria-invalid={errors.imageUrl ? "true" : undefined}
                    placeholder="https://res.cloudinary.com/... or /images/preview.png"
                    className={INPUT_CLASS}
                    {...register("imageUrl", {
                      onChange: () => setFailedPreviewUrl(null),
                    })}
                  />
                  <label
                    className={buttonVariants({
                      variant: "outline",
                      size: "md",
                      className: cn(
                        "shrink-0 cursor-pointer focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 focus-within:ring-offset-background",
                        (isSubmitting || isUploadingImage) &&
                          "pointer-events-none opacity-50",
                      ),
                    })}
                  >
                    {isUploadingImage ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <ImagePlus className="h-4 w-4" aria-hidden="true" />
                    )}
                    <span>
                      {isUploadingImage ? "Uploading..." : "Upload image"}
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                      disabled={isSubmitting || isUploadingImage}
                      onChange={handleImageFileChange}
                      className="sr-only"
                    />
                  </label>
                </div>

                {errors.imageUrl && (
                  <p className="text-xs text-destructive">{errors.imageUrl.message}</p>
                )}

                {watchedImageUrl?.trim() && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-muted-foreground">
                        Image preview
                      </span>
                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={() =>
                          setValue("imageUrl", "", { shouldValidate: true })
                        }
                        className="rounded-sm text-xs text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        Remove image
                      </button>
                    </div>
                    <div className="overflow-hidden rounded-md border bg-muted/30">
                      {failedPreviewUrl === watchedImageUrl.trim() ? (
                        <p className="px-3 py-6 text-center text-xs text-muted-foreground">
                          Unable to load image preview from this URL. Verify that
                          the URL points to an accessible image.
                        </p>
                      ) : (
                        /* eslint-disable-next-line @next/next/no-img-element -- Allows arbitrary preview URLs and uploaded Cloudinary URLs */
                        <img
                          src={watchedImageUrl.trim()}
                          alt="Project preview"
                          onError={() =>
                            setFailedPreviewUrl(watchedImageUrl.trim())
                          }
                          className="max-h-56 w-full object-cover"
                        />
                      )}
                    </div>
                  </div>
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
                  <span>Publish to public portfolio</span>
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
                  <Button
                    type="submit"
                    disabled={isSubmitting || isUploadingImage}
                  >
                    {isSubmitting && (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    )}
                    <span>
                      {isSubmitting
                        ? "Saving..."
                        : editorMode === "edit"
                          ? "Save changes"
                          : "Create project"}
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
            aria-label="Filter projects by publication state"
            className="inline-flex rounded-md border bg-muted/30 p-1"
          >
            {(
              [
                { key: "all", label: `All (${projects.length})` },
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

        {visibleProjects.length === 0 ? (
          <Card>
            <CardHeader>
              <CardTitle>
                {projects.length === 0
                  ? "No projects yet"
                  : "No projects match this filter"}
              </CardTitle>
              <CardDescription>
                {projects.length === 0
                  ? "Create your first project record to populate the portfolio archive."
                  : "Switch filters or create a new project."}
              </CardDescription>
            </CardHeader>
            {projects.length === 0 && editorMode === "closed" && (
              <CardContent>
                <Button type="button" size="sm" onClick={openCreateEditor}>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Create first project</span>
                </Button>
              </CardContent>
            )}
          </Card>
        ) : (
          <ul className="space-y-4">
            {visibleProjects.map((project) => {
              const isBusy = busyProjectId === project.id;
              const confirmingDelete = confirmDeleteId === project.id;

              return (
                <li key={project.id}>
                  <Card>
                    <CardHeader className="pb-3">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <CardTitle className="truncate">
                              {project.title}
                            </CardTitle>
                            <Badge
                              variant={
                                project.published ? "default" : "outline"
                              }
                            >
                              {project.published ? "Published" : "Draft"}
                            </Badge>
                          </div>
                          <p className="font-mono text-xs text-muted-foreground">
                            /projects/{project.slug} · Updated{" "}
                            {formatDateLabel(project.updatedAt)}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {project.published && (
                            <Link
                              href={`/projects/${encodeURIComponent(project.slug)}`}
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
                            onClick={() => handleTogglePublish(project)}
                          >
                            {project.published ? "Unpublish" : "Publish"}
                          </Button>

                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={isBusy}
                            onClick={() => openEditEditor(project)}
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
                              onClick={() => setConfirmDeleteId(project.id)}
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
                                onClick={() => handleDeleteProject(project)}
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
                      {project.summary && (
                        <p className="text-sm leading-relaxed text-muted-foreground">
                          {project.summary}
                        </p>
                      )}

                      {project.technologies.length > 0 && (
                        <ul
                          aria-label={`Tags for ${project.title}`}
                          className="flex flex-wrap gap-1.5"
                        >
                          {project.technologies.map((tech) => (
                            <li key={tech}>
                              <Badge variant="secondary">{tech}</Badge>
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
