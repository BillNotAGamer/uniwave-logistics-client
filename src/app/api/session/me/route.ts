import { NextRequest, NextResponse } from "next/server";
import { fetchFastApi, rotateRefreshTokenOnServer } from "@/lib/api-server";
import {
  ACCESS_TOKEN_COOKIE,
  clearAuthCookies,
  extractRolesFromToken,
  getClientForwardedFor,
  REFRESH_TOKEN_COOKIE,
  setAuthCookies,
} from "@/lib/auth-cookies";
import type { RefreshResponse, UserProfile } from "@/lib/types";

export async function GET(request: NextRequest) {
  let accessToken = request.cookies.get(ACCESS_TOKEN_COOKIE)?.value;
  const refreshToken = request.cookies.get(REFRESH_TOKEN_COOKIE)?.value;
  const forwardedFor = getClientForwardedFor(request);

  if (!accessToken && !refreshToken) {
    return NextResponse.json({
      authenticated: false,
      user: null,
      roles: [],
    });
  }

  let rotatedTokens: RefreshResponse | null = null;

  const fetchMe = (token: string) =>
    fetchFastApi("/api/auth/me", {
      method: "GET",
      accessToken: token,
      forwardedFor,
      retryCount: 1,
      cache: "no-store",
    });

  try {
    let upstream: Response | null = null;

    if (accessToken) {
      upstream = await fetchMe(accessToken);
    }

    if ((!upstream || upstream.status === 401) && refreshToken) {
      const refreshed = await rotateRefreshTokenOnServer(refreshToken, forwardedFor);
      if (!refreshed.ok) {
        const res = NextResponse.json({
          authenticated: false,
          user: null,
          roles: [],
        });
        if (refreshed.status === 401 || refreshed.status === 403) {
          clearAuthCookies(res);
        }
        return res;
      }

      rotatedTokens = refreshed.data;
      accessToken = refreshed.data.accessToken;
      upstream = await fetchMe(accessToken);
    }

    if (!upstream || !upstream.ok) {
      const res = NextResponse.json({
        authenticated: false,
        user: null,
        roles: [],
      });
      if (upstream && (upstream.status === 401 || upstream.status === 403)) {
        clearAuthCookies(res);
      }
      return res;
    }

    const user = (await upstream.json()) as UserProfile;
    const response = NextResponse.json({
      authenticated: true,
      user,
      roles: extractRolesFromToken(accessToken),
    });

    if (rotatedTokens) {
      setAuthCookies(response, rotatedTokens);
    }

    return response;
  } catch {
    return NextResponse.json(
      {
        authenticated: false,
        user: null,
        roles: [],
        message: "Unable to verify session right now.",
      },
      { status: 503 }
    );
  }
}
