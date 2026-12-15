"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { ChevronDown, Search, SlidersHorizontal, X } from "lucide-react";
import { BlogCard } from "@/components/blog/blog-card";
import { ProjectCard } from "@/components/projects/project-card";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { BlogSummary } from "@/lib/blogs";
import { cn } from "@/lib/cn";
import {
  TAG_CATEGORIES,
  TAG_CATEGORY_LABELS,
  filterBlogs,
  filterProjects,
  hasActiveFilters,
  normalizeFilterList,
  parseSearchContentType,
  type DiscoveryFilters,
  type GroupedTags,
  type SearchContentType,
  type TagCategory,
} from "@/lib/discovery";
import type { ProjectSummary } from "@/lib/projects";

export type DiscoveryMode = "projects" | "blog" | "all";

interface DiscoveryArchiveProps {
  mode: DiscoveryMode;
  projects?: readonly ProjectSummary[];
  blogs?: readonly BlogSummary[];
  groupedTags: GroupedTags;
}

const CONTENT_TYPE_OPTIONS: readonly {
  value: SearchContentType;
  label: string;
}[] = [
  { value: "all", label: "All" },
  { value: "projects", label: "Projects" },
  { value: "blog", label: "Blog" },
];

const CATEGORY_PARAM_NAMES: Record<TagCategory, string> = {
  technology: "tech",
  domain: "domain",
  topic: "topic",
};

function buildDiscoveryUrl(
  pathname: string,
  filters: DiscoveryFilters,
  contentType: SearchContentType,
  includeTypeParam: boolean,
): string {
  const params = new URLSearchParams();
  const trimmedQuery = filters.query.trim();

  if (trimmedQuery) {
    params.set("q", trimmedQuery);
  }
  if (includeTypeParam && contentType !== "all") {
    params.set("type", contentType);
  }
  for (const tag of filters.technology) {
    params.append("tech", tag);
  }
  for (const tag of filters.domain) {
    params.append("domain", tag);
  }
  for (const tag of filters.topic) {
    params.append("topic", tag);
  }

  const queryString = params.toString();
  return queryString ? `${pathname}?${queryString}` : pathname;
}

function toggleTagValue(
  current: readonly string[],
  target: string,
): string[] {
  const targetKey = target.trim().toLowerCase();
  const exists = current.some(
    (entry) => entry.trim().toLowerCase() === targetKey,
  );

  if (exists) {
    return current.filter((entry) => entry.trim().toLowerCase() !== targetKey);
  }
  return [...current, target];
}

function hasTagSelected(
  selected: readonly string[],
  candidate: string,
): boolean {
  const candidateKey = candidate.trim().toLowerCase();
  return selected.some((entry) => entry.trim().toLowerCase() === candidateKey);
}

function getSearchPlaceholder(mode: DiscoveryMode): string {
  if (mode === "projects") {
    return "Search projects by title, summary, or technology...";
  }
  if (mode === "blog") {
    return "Search articles by title, summary, or tag...";
  }
  return "Search projects and articles by title, summary, or tag...";
}

function formatResultSummary(
  mode: DiscoveryMode,
  matchedProjects: number,
  totalProjects: number,
  matchedBlogs: number,
  totalBlogs: number,
  filtered: boolean,
): string {
  if (mode === "projects") {
    if (filtered) {
      return `Showing ${matchedProjects} of ${totalProjects} projects`;
    }
    return `${totalProjects} ${totalProjects === 1 ? "project" : "projects"}`;
  }

  if (mode === "blog") {
    if (filtered) {
      return `Showing ${matchedBlogs} of ${totalBlogs} articles`;
    }
    return `${totalBlogs} ${totalBlogs === 1 ? "article" : "articles"}`;
  }

  const totalMatches = matchedProjects + matchedBlogs;
  const resultLabel = totalMatches === 1 ? "result" : "results";
  const projectLabel = matchedProjects === 1 ? "project" : "projects";
  const articleLabel = matchedBlogs === 1 ? "article" : "articles";
  return `${totalMatches} ${resultLabel} (${matchedProjects} ${projectLabel}, ${matchedBlogs} ${articleLabel})`;
}

interface FilterCategoryRowProps {
  category: TagCategory;
  options: readonly string[];
  selected: readonly string[];
  onToggle: (category: TagCategory, tagName: string) => void;
}

function FilterCategoryRow({
  category,
  options,
  selected,
  onToggle,
}: FilterCategoryRowProps) {
  if (options.length === 0) {
    return null;
  }

  const label = TAG_CATEGORY_LABELS[category];

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:gap-4">
      <span className="w-24 shrink-0 font-mono text-xs uppercase tracking-wider text-muted-foreground sm:pt-1">
        {label}
      </span>
      <div
        role="group"
        aria-label={`Filter by ${label}`}
        className="flex flex-wrap gap-2"
      >
        {options.map((tagName) => {
          const active = hasTagSelected(selected, tagName);
          return (
            <button
              key={tagName}
              type="button"
              aria-pressed={active}
              onClick={() => onToggle(category, tagName)}
              className={cn(
                "inline-flex items-center rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:py-1",
                active
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-secondary text-secondary-foreground hover:bg-secondary/80",
              )}
            >
              {tagName}
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface EmptyResultsCardProps {
  mode: DiscoveryMode;
  onReset: () => void;
}

function EmptyResultsCard({ mode, onReset }: EmptyResultsCardProps) {
  let title = "No matching results";
  if (mode === "projects") {
    title = "No matching projects";
  } else if (mode === "blog") {
    title = "No matching articles";
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>
          No published entries match the current search query and active filters.
          Try removing a filter or broadening your search terms.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Button variant="outline" size="sm" onClick={onReset}>
          Clear filters
        </Button>
      </CardContent>
    </Card>
  );
}

export function DiscoveryArchive({
  mode,
  projects = [],
  blogs = [],
  groupedTags,
}: DiscoveryArchiveProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [queryInput, setQueryInput] = useState(
    () => searchParams.get("q") ?? "",
  );

  useEffect(() => {
    function syncQueryFromHistory(): void {
      const nextParams = new URLSearchParams(window.location.search);
      setQueryInput(nextParams.get("q") ?? "");
    }

    window.addEventListener("popstate", syncQueryFromHistory);
    return () => {
      window.removeEventListener("popstate", syncQueryFromHistory);
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  const selectedTechnology = normalizeFilterList(
    searchParams.getAll(CATEGORY_PARAM_NAMES.technology),
  );
  const selectedDomain = normalizeFilterList(
    searchParams.getAll(CATEGORY_PARAM_NAMES.domain),
  );
  const selectedTopic = normalizeFilterList(
    searchParams.getAll(CATEGORY_PARAM_NAMES.topic),
  );
  const selectedTagCount =
    selectedTechnology.length + selectedDomain.length + selectedTopic.length;
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(
    () => selectedTagCount > 0,
  );
  const contentType: SearchContentType =
    mode === "all" ? parseSearchContentType(searchParams.get("type")) : "all";

  const filters: DiscoveryFilters = {
    query: queryInput,
    technology: selectedTechnology,
    domain: selectedDomain,
    topic: selectedTopic,
  };

  const showProjects = mode === "projects" || (mode === "all" && contentType !== "blog");
  const showBlogs = mode === "blog" || (mode === "all" && contentType !== "projects");

  const matchedProjects = showProjects ? filterProjects(projects, filters) : [];
  const matchedBlogs = showBlogs ? filterBlogs(blogs, filters) : [];
  const filtersActive = hasActiveFilters(filters, contentType);

  const selectedByCategory: Record<TagCategory, string[]> = {
    technology: selectedTechnology,
    domain: selectedDomain,
    topic: selectedTopic,
  };

  const hasAnyTagFilters =
    groupedTags.technology.length > 0 ||
    groupedTags.domain.length > 0 ||
    groupedTags.topic.length > 0;

  function syncUrl(
    nextFilters: DiscoveryFilters,
    nextType: SearchContentType,
  ): void {
    const nextUrl = buildDiscoveryUrl(
      pathname,
      nextFilters,
      nextType,
      mode === "all",
    );
    window.history.replaceState(null, "", nextUrl);
  }

  function handleQueryChange(nextQuery: string): void {
    setQueryInput(nextQuery);
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      syncUrl({ ...filters, query: nextQuery }, contentType);
    }, 150);
  }

  function handleClearQuery(): void {
    setQueryInput("");
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    syncUrl({ ...filters, query: "" }, contentType);
  }

  function handleToggleTag(category: TagCategory, tagName: string): void {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    const nextFilters: DiscoveryFilters = {
      ...filters,
      [category]: toggleTagValue(selectedByCategory[category], tagName),
    };
    syncUrl(nextFilters, contentType);
  }

  function handleTypeChange(nextType: SearchContentType): void {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    syncUrl(filters, nextType);
  }

  function handleResetAll(): void {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    setQueryInput("");
    window.history.replaceState(null, "", pathname);
  }

  const hasVisibleResults =
    matchedProjects.length > 0 || matchedBlogs.length > 0;

  return (
    <div className="space-y-8">
      <div className="space-y-4 rounded-lg border bg-card p-4 sm:p-5">
        <form
          role="search"
          onSubmit={(event) => {
            event.preventDefault();
            if (debounceTimerRef.current) {
              clearTimeout(debounceTimerRef.current);
            }
            syncUrl(filters, contentType);
          }}
          className="flex flex-col gap-3 sm:flex-row sm:items-center"
        >
          <div className="relative flex-1">
            <label htmlFor="discovery-search-input" className="sr-only">
              Search
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              id="discovery-search-input"
              type="search"
              value={queryInput}
              onChange={(event) => handleQueryChange(event.target.value)}
              placeholder={getSearchPlaceholder(mode)}
              className="h-10 w-full rounded-md border border-input bg-background pl-9 pr-9 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background [&::-webkit-search-cancel-button]:appearance-none"
            />
            {queryInput.length > 0 && (
              <button
                type="button"
                aria-label="Clear search query"
                onClick={handleClearQuery}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-sm p-1 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          {mode === "all" && (
            <div
              role="group"
              aria-label="Filter by content type"
              className="flex flex-wrap items-center gap-1.5"
            >
              {CONTENT_TYPE_OPTIONS.map((option) => {
                const active = contentType === option.value;
                return (
                  <Button
                    key={option.value}
                    type="button"
                    size="sm"
                    variant={active ? "primary" : "outline"}
                    aria-pressed={active}
                    onClick={() => handleTypeChange(option.value)}
                  >
                    {option.label}
                  </Button>
                );
              })}
            </div>
          )}
        </form>

        {hasAnyTagFilters && (
          <div
            id="discovery-tag-filters"
            className={cn(
              "space-y-3 border-t pt-4",
              mobileFiltersOpen ? "block" : "hidden sm:block",
            )}
          >
            {TAG_CATEGORIES.map((category) => (
              <FilterCategoryRow
                key={category}
                category={category}
                options={groupedTags[category]}
                selected={selectedByCategory[category]}
                onToggle={handleToggleTag}
              />
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span aria-live="polite">
              {formatResultSummary(
                mode,
                matchedProjects.length,
                projects.length,
                matchedBlogs.length,
                blogs.length,
                filtersActive,
              )}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {hasAnyTagFilters && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                aria-expanded={mobileFiltersOpen}
                aria-controls="discovery-tag-filters"
                onClick={() => setMobileFiltersOpen((prev) => !prev)}
                className="h-8 gap-1.5 px-2.5 text-xs sm:hidden"
              >
                <span>
                  {selectedTagCount > 0 ? `Filters (${selectedTagCount})` : "Filters"}
                </span>
                <ChevronDown
                  className={cn(
                    "h-3.5 w-3.5 transition-transform duration-150",
                    mobileFiltersOpen ? "rotate-180" : "",
                  )}
                  aria-hidden="true"
                />
              </Button>
            )}

            {filtersActive && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleResetAll}
                className="h-8 px-2.5 text-xs"
              >
                Clear filters
              </Button>
            )}
          </div>
        </div>
      </div>

      {!hasVisibleResults ? (
        <EmptyResultsCard mode={mode} onReset={handleResetAll} />
      ) : (
        <div className="space-y-10">
          {showProjects && matchedProjects.length > 0 && (
            <div className="space-y-4">
              {mode === "all" && (
                <div className="flex items-baseline justify-between border-b pb-2">
                  <h2 className="text-xl font-semibold tracking-tight">
                    Projects
                  </h2>
                  <span className="font-mono text-xs text-muted-foreground">
                    {matchedProjects.length}
                  </span>
                </div>
              )}
              <div className="grid gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
                {matchedProjects.map((project) => (
                  <ProjectCard key={project.id} project={project} />
                ))}
              </div>
            </div>
          )}

          {showBlogs && matchedBlogs.length > 0 && (
            <div className="space-y-4">
              {mode === "all" && (
                <div className="flex items-baseline justify-between border-b pb-2">
                  <h2 className="text-xl font-semibold tracking-tight">
                    Articles
                  </h2>
                  <span className="font-mono text-xs text-muted-foreground">
                    {matchedBlogs.length}
                  </span>
                </div>
              )}
              <div className="grid gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
                {matchedBlogs.map((blog) => (
                  <BlogCard key={blog.id} blog={blog} />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
