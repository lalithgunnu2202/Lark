export type AdminSectionKey =
  | "dashboard"
  | "projects"
  | "blog"
  | "portfolio"
  | "ideas";

export interface AdminNavItem {
  key: AdminSectionKey;
  href: string;
  label: string;
}

export interface AdminManagementSection {
  key: Exclude<AdminSectionKey, "dashboard" | "ideas">;
  href: string;
  title: string;
  description: string;
  actionLabel: string;
  roadmapModule: string;
}

export const ADMIN_NAV_ITEMS: readonly AdminNavItem[] = [
  { key: "dashboard", href: "/admin", label: "Dashboard" },
  { key: "projects", href: "/admin/projects", label: "Projects" },
  { key: "blog", href: "/admin/blog", label: "Blog" },
  { key: "portfolio", href: "/admin/portfolio", label: "Portfolio" },
  { key: "ideas", href: "/ideas", label: "Ideas" },
];

export const ADMIN_MANAGEMENT_SECTIONS: readonly AdminManagementSection[] = [
  {
    key: "projects",
    href: "/admin/projects",
    title: "Projects",
    description:
      "Create, update, and publish project case studies, tags, and repository links.",
    actionLabel: "Open projects",
    roadmapModule: "Module 2.3",
  },
  {
    key: "blog",
    href: "/admin/blog",
    title: "Blog",
    description:
      "Author, preview, and publish technical articles with tags and project links.",
    actionLabel: "Open blog",
    roadmapModule: "Module 2.4",
  },
  {
    key: "portfolio",
    href: "/admin/portfolio",
    title: "Portfolio",
    description:
      "Edit profile details, engineering interests, skills, journey, and external links.",
    actionLabel: "Open portfolio",
    roadmapModule: "Module 2.5",
  },
];

export const ADMIN_SECTION_BY_KEY: Record<
  AdminManagementSection["key"],
  AdminManagementSection
> = {
  projects: ADMIN_MANAGEMENT_SECTIONS[0],
  blog: ADMIN_MANAGEMENT_SECTIONS[1],
  portfolio: ADMIN_MANAGEMENT_SECTIONS[2],
};
