import { NextRequest, NextResponse } from "next/server";
import { fetchFastApi } from "@/lib/api-server";
import {
  clearAuthCookies,
  getClientForwardedFor,
  REFRESH_TOKEN_COOKIE,
} from "@/lib/auth-cookies";

export async function POST(request: NextRequest) {
  const refreshToken = request.cookies.get(REFRESH_TOKEN_COOKIE)?.value;
  const forwardedFor = getClientForwardedFor(request);

  if (refreshToken) {
    try {
      await fetchFastApi("/api/auth/logout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken }),
        forwardedFor,
        retryCount: 0,
        cache: "no-store",
      });
    } catch {
      // Best-effort revocation; always clear local cookies regardless
    }
  }

  const response = NextResponse.json({ message: "Logged out successfully." });
  clearAuthCookies(response);
  return response;
}
