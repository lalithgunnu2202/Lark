import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { requireAdminSession, UnauthorizedError } from "@/lib/auth";
import { ProjectInputSchema } from "@/lib/project-schema";
import {
  createProject,
  DuplicateProjectSlugError,
  getAllAdminProjects,
  ProjectStorageError,
} from "@/lib/projects";

function extractFieldErrors(
  issues: readonly { path: PropertyKey[]; message: string }[],
): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of issues) {
    const key = issue.path.length > 0 ? String(issue.path[0]) : "form";
    if (!fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  return fieldErrors;
}

export async function GET() {
  try {
    await requireAdminSession();
    const projects = await getAllAdminProjects();
    return NextResponse.json({ projects });
  } catch (error: unknown) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (error instanceof ProjectStorageError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    console.error("Failed to list admin projects:", error);
    return NextResponse.json(
      { error: "Failed to load projects." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    await requireAdminSession();

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400 },
      );
    }

    const parsed = ProjectInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Please fix the highlighted fields.",
          fieldErrors: extractFieldErrors(parsed.error.issues),
        },
        { status: 400 },
      );
    }

    const project = await createProject(parsed.data);
    revalidateTag("projects", { expire: 0 });

    return NextResponse.json({ project }, { status: 201 });
  } catch (error: unknown) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (error instanceof DuplicateProjectSlugError) {
      return NextResponse.json(
        {
          error: error.message,
          fieldErrors: { slug: error.message },
        },
        { status: 409 },
      );
    }
    if (error instanceof ProjectStorageError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    console.error("Failed to create project:", error);
    return NextResponse.json(
      { error: "Failed to create project." },
      { status: 500 },
    );
  }
}
