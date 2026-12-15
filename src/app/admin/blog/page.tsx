import type { Metadata } from "next";
import { AdminPlaceholder } from "@/components/admin/admin-placeholder";
import { ADMIN_SECTION_BY_KEY } from "@/components/admin/admin-sections";

export const metadata: Metadata = {
  title: "Blog Admin — Lark Builds",
  description: "Blog management workspace for Lark Builds.",
};

const BLOG_SECTION = ADMIN_SECTION_BY_KEY.blog;

export default function AdminBlogPage() {
  return (
    <AdminPlaceholder
      title={`${BLOG_SECTION.title} Management`}
      description={BLOG_SECTION.description}
      roadmapModule={BLOG_SECTION.roadmapModule}
      callbackPath={BLOG_SECTION.href}
    />
  );
}
