import { Suspense } from "react";
import "@uiw/react-md-editor/markdown-editor.css";
import { AdminNav } from "@/components/admin/admin-nav";
import { getAdminSession } from "@/lib/auth";

async function AdminShellHeader() {
  const session = await getAdminSession();
  if (!session) {
    return null;
  }

  return <AdminNav adminName={session.name} adminEmail={session.email} />;
}

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="flex flex-1 flex-col">
      {/* Suspense keeps the layout shell prerenderable with cacheComponents enabled */}
      <Suspense fallback={null}>
        <AdminShellHeader />
      </Suspense>
      <div className="flex flex-1 flex-col">{children}</div>
    </div>
  );
}
