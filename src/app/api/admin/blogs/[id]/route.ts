import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { requireAdminSession, UnauthorizedError } from "@/lib/auth";
import { BlogInputSchema, extractBlogFieldErrors } from "@/lib/blog-schema";
import {
  BlogStorageError,
  deleteBlog,
  DuplicateBlogSlugError,
  getAdminBlogById,
  InvalidAssociatedProjectError,
  InvalidBlogIdError,
  updateBlog,
} from "@/lib/blogs";

interface BlogRouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: BlogRouteContext) {
  try {
    await requireAdminSession();
    const { id } = await context.params;
    const blog = await getAdminBlogById(id);

    if (!blog) {
      return NextResponse.json({ error: "Article not found." }, { status: 404 });
    }

    return NextResponse.json({ blog });
  } catch (error: unknown) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (error instanceof InvalidBlogIdError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (error instanceof BlogStorageError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    console.error("Failed to fetch admin blog:", error);
    return NextResponse.json(
      { error: "Failed to load article." },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request, context: BlogRouteContext) {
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

    const parsed = BlogInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Please fix the highlighted fields.",
          fieldErrors: extractBlogFieldErrors(parsed.error.issues),
        },
        { status: 400 },
      );
    }

    const blog = await updateBlog(id, parsed.data);
    if (!blog) {
      return NextResponse.json({ error: "Article not found." }, { status: 404 });
    }

    revalidateTag("blogs", { expire: 0 });
    return NextResponse.json({ blog });
  } catch (error: unknown) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (error instanceof InvalidBlogIdError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (error instanceof InvalidAssociatedProjectError) {
      return NextResponse.json(
        {
          error: error.message,
          fieldErrors: { projectIds: error.message },
        },
        { status: 400 },
      );
    }
    if (error instanceof DuplicateBlogSlugError) {
      return NextResponse.json(
        {
          error: error.message,
          fieldErrors: { slug: error.message },
        },
        { status: 409 },
      );
    }
    if (error instanceof BlogStorageError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    console.error("Failed to update blog:", error);
    return NextResponse.json(
      { error: "Failed to update article." },
      { status: 500 },
    );
  }
}

export async function DELETE(_request: Request, context: BlogRouteContext) {
  try {
    await requireAdminSession();
    const { id } = await context.params;
    const deleted = await deleteBlog(id);

    if (!deleted) {
      return NextResponse.json({ error: "Article not found." }, { status: 404 });
    }

    revalidateTag("blogs", { expire: 0 });
    return NextResponse.json({ deleted: true });
  } catch (error: unknown) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (error instanceof InvalidBlogIdError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (error instanceof BlogStorageError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    console.error("Failed to delete blog:", error);
    return NextResponse.json(
      { error: "Failed to delete article." },
      { status: 500 },
    );
  }
}
