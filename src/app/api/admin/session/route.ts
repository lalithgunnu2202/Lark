import { connection, NextResponse } from "next/server";
import { requireAdminSession, UnauthorizedError } from "@/lib/auth";

export async function GET() {
  await connection();

  try {
    const session = await requireAdminSession();
    return NextResponse.json({
      authenticated: true,
      user: session,
    });
  } catch (error: unknown) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    console.error("Admin session check failed:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
