import { NextResponse } from "next/server";
import { requireAdminSession, UnauthorizedError } from "@/lib/auth";
import {
  extractIdeaFieldErrors,
  IdeaPatchSchema,
} from "@/lib/idea-schema";
import {
  IdeaStorageError,
  InvalidIdeaIdError,
  restoreIdea,
  softDeleteIdea,
  updateIdeaStatus,
} from "@/lib/ideas";

interface IdeaRouteContext {
  params: Promise<{ id: string }>;
}

function handleIdeaRouteError(
  error: unknown,
  logContext: string,
  fallbackMessage: string,
): NextResponse {
  if (error instanceof UnauthorizedError) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (error instanceof InvalidIdeaIdError) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  if (error instanceof IdeaStorageError) {
    return NextResponse.json({ error: error.message }, { status: 503 });
  }
  console.error(logContext, error);
  return NextResponse.json({ error: fallbackMessage }, { status: 500 });
}

export async function PATCH(request: Request, context: IdeaRouteContext) {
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

    const parsed = IdeaPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Please provide a valid idea update.",
          fieldErrors: extractIdeaFieldErrors(parsed.error.issues),
        },
        { status: 400 },
      );
    }

    const idea =
      "status" in parsed.data
        ? await updateIdeaStatus(id, parsed.data.status)
        : parsed.data.action === "delete"
          ? await softDeleteIdea(id)
          : await restoreIdea(id);

    if (!idea) {
      return NextResponse.json({ error: "Idea not found." }, { status: 404 });
    }

    return NextResponse.json({ idea });
  } catch (error: unknown) {
    return handleIdeaRouteError(
      error,
      "Failed to update idea:",
      "Failed to update idea.",
    );
  }
}

export async function DELETE(_request: Request, context: IdeaRouteContext) {
  try {
    await requireAdminSession();
    const { id } = await context.params;

    const idea = await softDeleteIdea(id);
    if (!idea) {
      return NextResponse.json({ error: "Idea not found." }, { status: 404 });
    }

    return NextResponse.json({ idea });
  } catch (error: unknown) {
    return handleIdeaRouteError(
      error,
      "Failed to delete idea:",
      "Failed to delete idea.",
    );
  }
}
