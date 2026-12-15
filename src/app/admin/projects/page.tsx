import type { Metadata } from "next";
import { AdminPlaceholder } from "@/components/admin/admin-placeholder";
import { ADMIN_SECTION_BY_KEY } from "@/components/admin/admin-sections";

export const metadata: Metadata = {
  title: "Projects Admin — Lark Builds",
  description: "Project management workspace for Lark Builds.",
};

const PROJECTS_SECTION = ADMIN_SECTION_BY_KEY.projects;

export default function AdminProjectsPage() {
  return (
    <AdminPlaceholder
      title={`${PROJECTS_SECTION.title} Management`}
      description={PROJECTS_SECTION.description}
      roadmapModule={PROJECTS_SECTION.roadmapModule}
      callbackPath={PROJECTS_SECTION.href}
    />
  );
}
