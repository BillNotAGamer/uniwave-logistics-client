import { NextRequest, NextResponse } from "next/server";
import { rotateRefreshTokenOnServer } from "@/lib/api-server";
import {
  clearAuthCookies,
  extractRolesFromToken,
  getClientForwardedFor,
  REFRESH_TOKEN_COOKIE,
  setAuthCookies,
} from "@/lib/auth-cookies";

export async function POST(request: NextRequest) {
  const refreshToken = request.cookies.get(REFRESH_TOKEN_COOKIE)?.value;
  if (!refreshToken) {
    const res = NextResponse.json(
      { message: "No active session to refresh." },
      { status: 401 }
    );
    clearAuthCookies(res);
    return res;
  }

  const forwardedFor = getClientForwardedFor(request);
  const outcome = await rotateRefreshTokenOnServer(refreshToken, forwardedFor);

  if (!outcome.ok) {
    const res = NextResponse.json(
      { message: outcome.message },
      { status: outcome.status }
    );
    if (outcome.status === 401 || outcome.status === 403) {
      clearAuthCookies(res);
    }
    return res;
  }

  const response = NextResponse.json({
    refreshed: true,
    expiresIn: outcome.data.expiresIn,
    roles: extractRolesFromToken(outcome.data.accessToken),
  });

  setAuthCookies(response, outcome.data);
  return response;
}
