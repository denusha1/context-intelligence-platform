import { NextResponse, type NextRequest } from "next/server";

import { getSiteUrl } from "@/lib/auth/site-url";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ path: string[] }> };

async function proxyToApi(request: NextRequest, context: RouteContext) {
  if (!["GET", "HEAD"].includes(request.method)) {
    const origin = request.headers.get("origin");
    let originIsTrusted = false;
    try {
      originIsTrusted = Boolean(origin && new URL(origin).origin === getSiteUrl().origin);
    } catch {
      originIsTrusted = false;
    }
    if (!originIsTrusted) {
      return NextResponse.json({ detail: "Invalid request origin" }, { status: 403 });
    }
  }

  const supabase = await createSupabaseServerClient();
  const { data: claims, error: claimsError } = await supabase.auth.getClaims();
  if (claimsError || !claims?.claims?.sub) {
    return NextResponse.json({ detail: "Not authenticated" }, { status: 401, headers: { "Cache-Control": "private, no-store" } });
  }

  const { data: session } = await supabase.auth.getSession();
  if (!session.session?.access_token) {
    return NextResponse.json({ detail: "Not authenticated" }, { status: 401, headers: { "Cache-Control": "private, no-store" } });
  }

  const { path } = await context.params;
  if (!path.length || path.some((segment) => !/^[a-zA-Z0-9_-]+$/.test(segment))) {
    return NextResponse.json({ detail: "Not found" }, { status: 404 });
  }

  const baseUrl = new URL(`${(process.env.API_INTERNAL_BASE_URL ?? "http://localhost:8000/api/v1").replace(/\/$/, "")}/`);
  const targetUrl = new URL(path.map(encodeURIComponent).join("/"), baseUrl);
  if (targetUrl.origin !== baseUrl.origin || !targetUrl.pathname.startsWith(baseUrl.pathname)) {
    return NextResponse.json({ detail: "Not found" }, { status: 404 });
  }
  targetUrl.search = request.nextUrl.search;

  const headers = new Headers({ Authorization: `Bearer ${session.session.access_token}` });
  const accept = request.headers.get("accept");
  const contentType = request.headers.get("content-type");
  if (accept) headers.set("accept", accept);
  if (contentType) headers.set("content-type", contentType);

  const method = request.method;
  const body = method === "GET" || method === "HEAD" ? undefined : await request.arrayBuffer();
  let upstream: Response;
  try {
    upstream = await fetch(targetUrl, { method, headers, body, cache: "no-store", redirect: "manual" });
  } catch {
    return NextResponse.json(
      { detail: "Account service is unavailable" },
      { status: 503, headers: { "Cache-Control": "private, no-store" } },
    );
  }
  const responseHeaders = new Headers();
  const upstreamContentType = upstream.headers.get("content-type");
  if (upstreamContentType) responseHeaders.set("content-type", upstreamContentType);
  responseHeaders.set("Cache-Control", "private, no-store");
  return new Response(upstream.body, { status: upstream.status, headers: responseHeaders });
}

export const GET = proxyToApi;
export const POST = proxyToApi;
export const PUT = proxyToApi;
export const PATCH = proxyToApi;
export const DELETE = proxyToApi;
