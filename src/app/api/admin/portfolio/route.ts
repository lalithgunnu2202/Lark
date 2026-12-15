import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { requireAdminSession, UnauthorizedError } from "@/lib/auth";
import {
  getAdminPortfolio,
  PortfolioStorageError,
  updatePortfolio,
} from "@/lib/portfolio";
import {
  extractPortfolioFieldErrors,
  PortfolioInputSchema,
} from "@/lib/portfolio-schema";

export async function GET() {
  try {
    await requireAdminSession();
    const record = await getAdminPortfolio();
    return NextResponse.json(record);
  } catch (error: unknown) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (error instanceof PortfolioStorageError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    console.error("Failed to fetch admin portfolio:", error);
    return NextResponse.json(
      { error: "Failed to load portfolio content." },
      { status: 500 },
    );
  }
}

export async function PUT(request: Request) {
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

    const parsed = PortfolioInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Please fix the highlighted fields.",
          fieldErrors: extractPortfolioFieldErrors(parsed.error.issues),
        },
        { status: 400 },
      );
    }

    const record = await updatePortfolio(parsed.data);
    revalidateTag("portfolio", { expire: 0 });

    return NextResponse.json(record);
  } catch (error: unknown) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (error instanceof PortfolioStorageError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    console.error("Failed to update admin portfolio:", error);
    return NextResponse.json(
      { error: "Failed to save portfolio content." },
      { status: 500 },
    );
  }
}
