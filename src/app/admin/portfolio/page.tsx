import type { Metadata } from "next";
import { AdminPlaceholder } from "@/components/admin/admin-placeholder";
import { ADMIN_SECTION_BY_KEY } from "@/components/admin/admin-sections";

export const metadata: Metadata = {
  title: "Portfolio Admin — Lark Builds",
  description: "Portfolio content management workspace for Lark Builds.",
};

const PORTFOLIO_SECTION = ADMIN_SECTION_BY_KEY.portfolio;

export default function AdminPortfolioPage() {
  return (
    <AdminPlaceholder
      title={`${PORTFOLIO_SECTION.title} Management`}
      description={PORTFOLIO_SECTION.description}
      roadmapModule={PORTFOLIO_SECTION.roadmapModule}
      callbackPath={PORTFOLIO_SECTION.href}
    />
  );
}
