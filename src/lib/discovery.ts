import type { BlogSummary } from "@/lib/blogs";
import type { ProjectSummary } from "@/lib/projects";
import type { Tag } from "@/types/models";

export type TagCategory = Tag["category"];

export interface TagItem {
  id: string;
  name: string;
  category: TagCategory;
}

export interface GroupedTags {
  technology: string[];
  domain: string[];
  topic: string[];
}

export const TAG_CATEGORIES: readonly TagCategory[] = [
  "technology",
  "domain",
  "topic",
];

export const TAG_CATEGORY_LABELS: Record<TagCategory, string> = {
  technology: "Technology",
  domain: "Domain",
  topic: "Topic",
};

const BLOG_DATE_FORMATTER = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

export function formatBlogDate(isoString: string): string | null {
  const timestamp = Date.parse(isoString);
  if (Number.isNaN(timestamp) || timestamp <= 0) {
    return null;
  }
  return BLOG_DATE_FORMATTER.format(new Date(timestamp));
}

export type SearchContentType = "all" | "projects" | "blog";

export interface DiscoveryFilters {
  query: string;
  technology: string[];
  domain: string[];
  topic: string[];
}

export function normalizeFilterList(values: readonly string[]): string[] {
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

export function parseSearchContentType(value: string | null): SearchContentType {
  if (value === "projects" || value === "blog") {
    return value;
  }
  return "all";
}

export function hasActiveFilters(
  filters: DiscoveryFilters,
  contentType: SearchContentType = "all",
): boolean {
  if (filters.query.trim().length > 0) {
    return true;
  }
  if (filters.technology.length > 0) {
    return true;
  }
  if (filters.domain.length > 0) {
    return true;
  }
  if (filters.topic.length > 0) {
    return true;
  }
  return contentType !== "all";
}

export function matchesSearchQuery(
  parts: readonly string[],
  query: string,
): boolean {
  const tokens = query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter((token) => token.length > 0);

  if (tokens.length === 0) {
    return true;
  }

  const haystack = parts.join(" ").toLowerCase();
  return tokens.every((token) => haystack.includes(token));
}

export function matchesSelectedTags(
  itemTags: readonly string[],
  selectedTags: readonly string[],
): boolean {
  if (selectedTags.length === 0) {
    return true;
  }

  const normalizedItemTags = new Set(
    itemTags.map((tag) => tag.trim().toLowerCase()),
  );

  for (const selected of selectedTags) {
    if (!normalizedItemTags.has(selected.trim().toLowerCase())) {
      return false;
    }
  }

  return true;
}

function combineSelectedCategoryTags(filters: DiscoveryFilters): string[] {
  return normalizeFilterList([
    ...filters.technology,
    ...filters.domain,
    ...filters.topic,
  ]);
}

export function filterProjects(
  projects: readonly ProjectSummary[],
  filters: DiscoveryFilters,
): ProjectSummary[] {
  const requiredTags = combineSelectedCategoryTags(filters);

  return projects.filter((project) => {
    const queryMatched = matchesSearchQuery(
      [project.title, project.summary, ...project.technologies],
      filters.query,
    );
    if (!queryMatched) {
      return false;
    }

    return matchesSelectedTags(project.technologies, requiredTags);
  });
}

export function filterBlogs(
  blogs: readonly BlogSummary[],
  filters: DiscoveryFilters,
): BlogSummary[] {
  const requiredTags = combineSelectedCategoryTags(filters);

  return blogs.filter((blog) => {
    const queryMatched = matchesSearchQuery(
      [blog.title, blog.summary, ...blog.tags],
      filters.query,
    );
    if (!queryMatched) {
      return false;
    }

    return matchesSelectedTags(blog.tags, requiredTags);
  });
}

// Categorize project technologies before blog tags so shared tags keep a single category
export function collectCombinedGroupedTags(
  projects: readonly ProjectSummary[],
  blogs: readonly BlogSummary[],
  categoryMap: Map<string, TagCategory>,
): GroupedTags {
  const grouped: GroupedTags = {
    technology: [],
    domain: [],
    topic: [],
  };
  const seen = new Set<string>();

  function addTag(rawName: string, fallback: TagCategory): void {
    const name = rawName.trim();
    const key = name.toLowerCase();
    if (!name || seen.has(key)) {
      return;
    }

    seen.add(key);
    const category = categoryMap.get(key) ?? fallback;
    grouped[category].push(name);
  }

  for (const project of projects) {
    for (const tech of project.technologies) {
      addTag(tech, "technology");
    }
  }

  for (const blog of blogs) {
    for (const tag of blog.tags) {
      addTag(tag, "topic");
    }
  }

  grouped.technology.sort((a, b) => a.localeCompare(b));
  grouped.domain.sort((a, b) => a.localeCompare(b));
  grouped.topic.sort((a, b) => a.localeCompare(b));

  return grouped;
}
