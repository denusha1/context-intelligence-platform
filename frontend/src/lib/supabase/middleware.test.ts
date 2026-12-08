import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ createServerClient: vi.fn(), getClaims: vi.fn() }));

vi.mock("@supabase/ssr", () => ({ createServerClient: mocks.createServerClient }));

import { NextRequest } from "next/server";
import { refreshSupabaseSession } from "./middleware";

describe("Supabase session refresh", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://project.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "publishable-test-key";
    mocks.createServerClient.mockImplementation((_url, _key, options) => ({
      auth: {
        getClaims: async () => {
          options.cookies.setAll(
            [{ name: "sb-access-token", value: "rotated", options: { httpOnly: true } }],
            { "Cache-Control": "private, no-store" },
          );
          return { data: { claims: { sub: "user-1" } }, error: null };
        },
      },
    }));
  });

  it("refreshes Supabase cookies and marks the session as authenticated", async () => {
    const request = new NextRequest("https://app.example/app");
    const { response, authenticated } = await refreshSupabaseSession(request);
    expect(authenticated).toBe(true);
    expect(response.cookies.get("sb-access-token")?.value).toBe("rotated");
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(request.cookies.get("sb-access-token")?.value).toBe("rotated");
  });
});
