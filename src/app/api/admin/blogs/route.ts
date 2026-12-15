import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { requireAdminSession, UnauthorizedError } from "@/lib/auth";
import { BlogInputSchema, extractBlogFieldErrors } from "@/lib/blog-schema";
import {
  BlogStorageError,
  createBlog,
  DuplicateBlogSlugError,
  getAllAdminBlogs,
  InvalidAssociatedProjectError,
} from "@/lib/blogs";

export async function GET() {
  try {
    await requireAdminSession();
    const blogs = await getAllAdminBlogs();
    return NextResponse.json({ blogs });
  } catch (error: unknown) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (error instanceof BlogStorageError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    console.error("Failed to list admin blogs:", error);
    return NextResponse.json(
      { error: "Failed to load articles." },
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

    const blog = await createBlog(parsed.data);
    revalidateTag("blogs", { expire: 0 });

    return NextResponse.json({ blog }, { status: 201 });
  } catch (error: unknown) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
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
    console.error("Failed to create blog:", error);
    return NextResponse.json(
      { error: "Failed to create article." },
      { status: 500 },
    );
  }
}
