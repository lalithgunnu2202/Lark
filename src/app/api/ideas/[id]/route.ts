import { NextResponse } from "next/server";
import { requireAdminSession, UnauthorizedError } from "@/lib/auth";
import {
  extractIdeaFieldErrors,
  IdeaStatusUpdateSchema,
} from "@/lib/idea-schema";
import {
  IdeaStorageError,
  InvalidIdeaIdError,
  updateIdeaStatus,
} from "@/lib/ideas";

interface IdeaRouteContext {
  params: Promise<{ id: string }>;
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

    const parsed = IdeaStatusUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Please select a valid idea status.",
          fieldErrors: extractIdeaFieldErrors(parsed.error.issues),
        },
        { status: 400 },
      );
    }

    const idea = await updateIdeaStatus(id, parsed.data.status);
    if (!idea) {
      return NextResponse.json({ error: "Idea not found." }, { status: 404 });
    }

    return NextResponse.json({ idea });
  } catch (error: unknown) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (error instanceof InvalidIdeaIdError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (error instanceof IdeaStorageError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    console.error("Failed to update idea status:", error);
    return NextResponse.json(
      { error: "Failed to update idea status." },
      { status: 500 },
    );
  }
}
