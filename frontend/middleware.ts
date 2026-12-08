import type { NextRequest } from "next/server";

import { safeNextPath } from "@/lib/auth/validation";
import { getSiteUrl } from "@/lib/auth/site-url";
import { copySessionResponse, refreshSupabaseSession } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  const { response, authenticated } = await refreshSupabaseSession(request);
  const path = request.nextUrl.pathname;
  const protectedRoute = path === "/app" || path.startsWith("/app/") || path === "/reset-password";
  const authRoute = ["/login", "/register", "/forgot-password"].includes(path);

  if (protectedRoute && !authenticated) {
    const loginUrl = new URL("/login", getSiteUrl());
    if (path === "/app" || path.startsWith("/app/")) {
      loginUrl.searchParams.set(
        "next",
        safeNextPath(`${path}${request.nextUrl.search}`, "/app"),
      );
    } else {
      loginUrl.searchParams.set("expired", "1");
    }
    return copySessionResponse(response, loginUrl);
  }

  if (authRoute && authenticated) {
    return copySessionResponse(response, new URL("/app", getSiteUrl()));
  }

  if (protectedRoute || authRoute) response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = {
  matcher: ["/app/:path*", "/reset-password", "/login", "/register", "/forgot-password"],
};
