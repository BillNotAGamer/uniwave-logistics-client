import { NextRequest, NextResponse } from "next/server";
import { rotateRefreshTokenOnServer } from "@/lib/api-server";
import {
  clearAuthCookies,
  extractRolesFromToken,
  getClientForwardedFor,
  REFRESH_TOKEN_COOKIE,
  setAuthCookies,
} from "@/lib/auth-cookies";
import { isSafeRedirectPath } from "@/lib/utils";

const ADMIN_ALLOWED_ROLES = new Set(["Admin", "ContentEditor"]);

function isBlogAdminPath(pathname: string): boolean {
  return pathname === "/admin/blogs" || pathname.startsWith("/admin/blogs/");
}

/**
 * Node-runtime transparent refresh handler for /admin/** when uw_access_token
 * expired while uw_refresh_token is still valid. Uses the shared single-flight
 * refreshWithRotationLock so concurrent tabs/requests never trigger reuse detection.
 */
export async function GET(request: NextRequest) {
  const rawNext = request.nextUrl.searchParams.get("next") || "/admin";
  const nextPath = isSafeRedirectPath(rawNext) && rawNext.startsWith("/admin")
    ? rawNext
    : "/admin";

  const refreshToken = request.cookies.get(REFRESH_TOKEN_COOKIE)?.value;
  if (!refreshToken) {
    const loginUrl = new URL("/en/auth", request.url);
    loginUrl.searchParams.set("redirect", nextPath);
    const res = NextResponse.redirect(loginUrl);
    clearAuthCookies(res);
    return res;
  }

  const forwardedFor = getClientForwardedFor(request);
  const outcome = await rotateRefreshTokenOnServer(refreshToken, forwardedFor);

  if (!outcome.ok) {
    const loginUrl = new URL("/en/auth", request.url);
    loginUrl.searchParams.set("redirect", nextPath);
    const res = NextResponse.redirect(loginUrl);
    if (outcome.status === 401 || outcome.status === 403) {
      clearAuthCookies(res);
    }
    return res;
  }

  const roles = extractRolesFromToken(outcome.data.accessToken);
  const isAdmin = roles.includes("Admin");
  const isContentEditor = roles.includes("ContentEditor");

  if (!roles.some((r) => ADMIN_ALLOWED_ROLES.has(r))) {
    const loginUrl = new URL("/en/auth", request.url);
    loginUrl.searchParams.set("redirect", nextPath);
    const res = NextResponse.redirect(loginUrl);
    setAuthCookies(res, outcome.data);
    return res;
  }

  const nextPathnameOnly = nextPath.split("?")[0] || "/admin";
  const destinationPath =
    !isAdmin && isContentEditor && !isBlogAdminPath(nextPathnameOnly)
      ? "/admin/blogs"
      : nextPath;

  const targetUrl = new URL(destinationPath, request.url);
  const response = NextResponse.redirect(targetUrl);
  setAuthCookies(response, outcome.data);
  return response;
}
