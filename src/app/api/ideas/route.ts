import { NextResponse } from "next/server";
import { requireAdminSession, UnauthorizedError } from "@/lib/auth";
import {
  extractIdeaFieldErrors,
  IdeaInputSchema,
  IdeaReorderSchema,
} from "@/lib/idea-schema";
import {
  createIdea,
  getAllIdeas,
  IdeaStorageError,
  InvalidIdeaIdError,
  reorderIdeas,
} from "@/lib/ideas";

export async function GET() {
  try {
    await requireAdminSession();
    const ideas = await getAllIdeas();
    return NextResponse.json({ ideas });
  } catch (error: unknown) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (error instanceof IdeaStorageError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    console.error("Failed to fetch ideas:", error);
    return NextResponse.json(
      { error: "Failed to load ideas." },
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

    const parsed = IdeaInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Please fix the highlighted fields.",
          fieldErrors: extractIdeaFieldErrors(parsed.error.issues),
        },
        { status: 400 },
      );
    }

    const idea = await createIdea(parsed.data);

    return NextResponse.json({ idea }, { status: 201 });
  } catch (error: unknown) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (error instanceof IdeaStorageError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    console.error("Failed to create idea:", error);
    return NextResponse.json(
      { error: "Failed to save idea." },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request) {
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

    const parsed = IdeaReorderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Provide a valid list of idea IDs to reorder.",
          fieldErrors: extractIdeaFieldErrors(parsed.error.issues),
        },
        { status: 400 },
      );
    }

    const ideas = await reorderIdeas(parsed.data.orderedIds);
    return NextResponse.json({ ideas });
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
    console.error("Failed to reorder ideas:", error);
    return NextResponse.json(
      { error: "Failed to reorder ideas." },
      { status: 500 },
    );
  }
}
