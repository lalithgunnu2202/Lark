import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { requireAdminSession, UnauthorizedError } from "@/lib/auth";
import { ProjectInputSchema } from "@/lib/project-schema";
import {
  deleteProject,
  DuplicateProjectSlugError,
  getAdminProjectById,
  InvalidProjectIdError,
  ProjectStorageError,
  updateProject,
} from "@/lib/projects";

interface ProjectRouteContext {
  params: Promise<{ id: string }>;
}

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

export async function GET(_request: Request, context: ProjectRouteContext) {
  try {
    await requireAdminSession();
    const { id } = await context.params;
    const project = await getAdminProjectById(id);

    if (!project) {
      return NextResponse.json({ error: "Project not found." }, { status: 404 });
    }

    return NextResponse.json({ project });
  } catch (error: unknown) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (error instanceof InvalidProjectIdError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (error instanceof ProjectStorageError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    console.error("Failed to fetch admin project:", error);
    return NextResponse.json(
      { error: "Failed to load project." },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request, context: ProjectRouteContext) {
  try {
    await requireAdminSession();
    const { id } = await context.params;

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

    const project = await updateProject(id, parsed.data);
    if (!project) {
      return NextResponse.json({ error: "Project not found." }, { status: 404 });
    }

    revalidateTag("projects", { expire: 0 });
    return NextResponse.json({ project });
  } catch (error: unknown) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (error instanceof InvalidProjectIdError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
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
    console.error("Failed to update project:", error);
    return NextResponse.json(
      { error: "Failed to update project." },
      { status: 500 },
    );
  }
}

export async function DELETE(_request: Request, context: ProjectRouteContext) {
  try {
    await requireAdminSession();
    const { id } = await context.params;
    const deleted = await deleteProject(id);

    if (!deleted) {
      return NextResponse.json({ error: "Project not found." }, { status: 404 });
    }

    revalidateTag("projects", { expire: 0 });
    return NextResponse.json({ deleted: true });
  } catch (error: unknown) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (error instanceof InvalidProjectIdError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (error instanceof ProjectStorageError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    console.error("Failed to delete project:", error);
    return NextResponse.json(
      { error: "Failed to delete project." },
      { status: 500 },
    );
  }
}
