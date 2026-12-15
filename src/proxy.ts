import { NextResponse, type NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

function isHttpsRequest(request: NextRequest): boolean {
  const configuredUrl = process.env.NEXTAUTH_URL ?? process.env.AUTH_URL ?? "";
  const forwardedProto = request.headers.get("x-forwarded-proto");
  return (
    request.nextUrl.protocol === "https:" ||
    forwardedProto === "https" ||
    configuredUrl.startsWith("https://")
  );
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (pathname === "/admin/login") {
    return NextResponse.next();
  }

  const secret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
  const token = secret
    ? await getToken({
        req: request,
        secret,
        secureCookie: isHttpsRequest(request),
      })
    : null;

  if (token?.userId) {
    return NextResponse.next();
  }

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const loginUrl = new URL("/admin/login", request.url);
  loginUrl.searchParams.set("callbackUrl", `${pathname}${search}`);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/idea/:path*",
    "/ideas/:path*",
    "/api/admin/:path*",
    "/api/ideas/:path*",
  ],
};
