import { NextRequest, NextResponse } from "next/server";
import createIntlMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

const ACCESS_TOKEN_COOKIE = "uw_access_token";
const REFRESH_TOKEN_COOKIE = "uw_refresh_token";
const ADMIN_ALLOWED_ROLES = new Set(["Admin", "ContentEditor"]);

const intlMiddleware = createIntlMiddleware(routing);

interface DecodedJwtPayload {
  exp?: number;
  roles?: string[] | string;
  role?: string[] | string;
}

function decodeJwtPayloadEdge(token: string): DecodedJwtPayload | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3 || !parts[1]) {
      return null;
    }
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
    const jsonString = atob(padded);
    return JSON.parse(jsonString) as DecodedJwtPayload;
  } catch {
    return null;
  }
}

function extractRoles(payload: DecodedJwtPayload): string[] {
  const raw = payload.roles ?? payload.role;
  if (Array.isArray(raw)) {
    return raw.filter((r): r is string => typeof r === "string");
  }
  if (typeof raw === "string") {
    return [raw];
  }
  return [];
}

function isTokenUnexpired(payload: DecodedJwtPayload): boolean {
  if (typeof payload.exp !== "number") {
    return false;
  }
  const nowSeconds = Math.floor(Date.now() / 1000);
  // Refresh proactively if within 10s of expiry
  return payload.exp > nowSeconds + 10;
}

function isBlogAdminPath(pathname: string): boolean {
  return pathname === "/admin/blogs" || pathname.startsWith("/admin/blogs/");
}

export default function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  // 1. Bypass next-intl completely for /api/**
  if (pathname.startsWith("/api")) {
    return NextResponse.next();
  }

  // 2. Bypass next-intl for /admin/** and enforce Admin / ContentEditor RBAC
  //    with transparent access-token refresh when uw_refresh_token is still present.
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    const accessToken = request.cookies.get(ACCESS_TOKEN_COOKIE)?.value;
    const refreshToken = request.cookies.get(REFRESH_TOKEN_COOKIE)?.value;
    const payload = accessToken ? decodeJwtPayloadEdge(accessToken) : null;
    const tokenValid = payload !== null && isTokenUnexpired(payload);

    if (!tokenValid) {
      if (refreshToken) {
        // Transparently rotate via Node BFF lock instead of kicking Admin back to /en/auth
        const refreshUrl = new URL("/api/session/refresh-redirect", request.url);
        refreshUrl.searchParams.set("next", `${pathname}${search}`);
        return NextResponse.redirect(refreshUrl);
      }

      const loginUrl = new URL("/en/auth", request.url);
      loginUrl.searchParams.set("redirect", `${pathname}${search}`);
      return NextResponse.redirect(loginUrl);
    }

    const roles = extractRoles(payload);
    const hasAdminAccess = roles.some((role) => ADMIN_ALLOWED_ROLES.has(role));

    if (!hasAdminAccess) {
      const loginUrl = new URL("/en/auth", request.url);
      loginUrl.searchParams.set("redirect", `${pathname}${search}`);
      return NextResponse.redirect(loginUrl);
    }

    const isAdmin = roles.includes("Admin");
    const isContentEditor = roles.includes("ContentEditor");
    if (!isAdmin && isContentEditor && !isBlogAdminPath(pathname)) {
      return NextResponse.redirect(new URL("/admin/blogs", request.url));
    }

    const requestHeaders = new Headers(request.headers);
    requestHeaders.set("x-admin-pathname", pathname);
    return NextResponse.next({
      request: {
        headers: requestHeaders,
      },
    });
  }

  // 3. Guard /[locale]/dashboard/** using HttpOnly session cookie presence
  const dashboardMatch = pathname.match(/^\/(en|vi)\/dashboard(\/.*)?$/);
  if (dashboardMatch) {
    const locale = dashboardMatch[1] ?? "en";
    const hasAccess = Boolean(request.cookies.get(ACCESS_TOKEN_COOKIE)?.value);
    const hasRefresh = Boolean(request.cookies.get(REFRESH_TOKEN_COOKIE)?.value);

    if (!hasAccess && !hasRefresh) {
      const loginUrl = new URL(`/${locale}/auth`, request.url);
      loginUrl.searchParams.set("redirect", `${pathname}${search}`);
      return NextResponse.redirect(loginUrl);
    }
  }

  // 4. Delegate all public routes to next-intl
  return intlMiddleware(request);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|images|documents|image|.*\\..*).*)",
    "/admin",
    "/admin/:path*",
  ],
};
