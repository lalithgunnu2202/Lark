import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { LoginForm } from "@/components/admin/login-form";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getAdminSession } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Admin Sign In — Lark Builds",
  description: "Sign in to manage portfolio content and ideas.",
};

interface AdminLoginPageProps {
  searchParams: Promise<{ callbackUrl?: string | string[] }>;
}

function normalizeCallbackUrl(rawValue: string | string[] | undefined): string {
  const candidate = Array.isArray(rawValue) ? rawValue[0] : rawValue;
  if (!candidate || !candidate.startsWith("/") || candidate.startsWith("//")) {
    return "/admin";
  }
  if (candidate === "/admin/login") {
    return "/admin";
  }
  return candidate;
}

function LoginCardSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading sign in form"
      className="w-full max-w-md space-y-4 rounded-lg border p-6"
    >
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-8 w-32" />
      <Skeleton className="h-4 w-full" />
      <div className="space-y-3 pt-2">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
    </div>
  );
}

async function AdminLoginContent({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string | string[] }>;
}) {
  const [params, session] = await Promise.all([
    searchParams,
    getAdminSession(),
  ]);
  const callbackUrl = normalizeCallbackUrl(params.callbackUrl);

  if (session) {
    redirect(callbackUrl);
  }

  return <LoginForm callbackUrl={callbackUrl} />;
}

export default function AdminLoginPage({ searchParams }: AdminLoginPageProps) {
  return (
    <section
      aria-label="Admin authentication"
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-4 py-12 sm:px-6"
    >
      <div className="mx-auto mb-6 w-full max-w-md">
        <Link
          href="/"
          className={buttonVariants({
            variant: "ghost",
            size: "sm",
            className: "-ml-3",
          })}
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to portfolio</span>
        </Link>
      </div>

      <div className="flex justify-center">
        <Suspense fallback={<LoginCardSkeleton />}>
          <AdminLoginContent searchParams={searchParams} />
        </Suspense>
      </div>
    </section>
  );
}
