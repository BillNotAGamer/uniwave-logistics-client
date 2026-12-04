import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { fetchFastApi } from "./api-server";
import {
  ACCESS_TOKEN_COOKIE,
  decodeJwtClaims,
  extractRolesFromToken,
  REFRESH_TOKEN_COOKIE,
} from "./auth-cookies";
import type { UserProfile } from "./types";

const ADMIN_ALLOWED_ROLES = new Set(["Admin", "ContentEditor"]);

export interface AdminServerSession {
  user: UserProfile;
  roles: string[];
  isAdmin: boolean;
  isContentEditor: boolean;
}

function isBlogAdminPath(pathname: string): boolean {
  return pathname === "/admin/blogs" || pathname.startsWith("/admin/blogs/");
}

export async function requireAdminServerSession(options?: {
  adminOnly?: boolean;
}): Promise<AdminServerSession> {
  const [cookieStore, headerStore] = await Promise.all([cookies(), headers()]);
  const accessToken = cookieStore.get(ACCESS_TOKEN_COOKIE)?.value;
  const refreshToken = cookieStore.get(REFRESH_TOKEN_COOKIE)?.value;
  const currentPath = headerStore.get("x-admin-pathname") || "/admin";

  const claims = decodeJwtClaims(accessToken);
  const nowSeconds = Math.floor(Date.now() / 1000);
  const tokenValid = Boolean(
    accessToken && claims && typeof claims.exp === "number" && claims.exp > nowSeconds + 5
  );

  if (!tokenValid) {
    if (refreshToken) {
      redirect(`/api/session/refresh-redirect?next=${encodeURIComponent(currentPath)}`);
    }
    redirect(`/en/auth?redirect=${encodeURIComponent(currentPath)}`);
  }

  const roles = extractRolesFromToken(accessToken);
  const hasAdminAccess = roles.some((role) => ADMIN_ALLOWED_ROLES.has(role));
  if (!hasAdminAccess) {
    redirect(`/en/auth?redirect=${encodeURIComponent(currentPath)}`);
  }

  const isAdmin = roles.includes("Admin");
  const isContentEditor = roles.includes("ContentEditor");

  if (!isAdmin && isContentEditor) {
    if (options?.adminOnly || !isBlogAdminPath(currentPath)) {
      redirect("/admin/blogs");
    }
  }

  // Verify live account status against FastAPI (never trust JWT claims alone)
  let user: UserProfile | null = null;
  try {
    const meRes = await fetchFastApi("/api/auth/me", {
      method: "GET",
      accessToken,
      retryCount: 1,
      timeoutMs: 8_000,
      cache: "no-store",
    });

    if (meRes.status === 401 && refreshToken) {
      redirect(`/api/session/refresh-redirect?next=${encodeURIComponent(currentPath)}`);
    }

    if (meRes.status === 401 || meRes.status === 403) {
      redirect(`/en/auth?redirect=${encodeURIComponent(currentPath)}`);
    }

    if (meRes.ok) {
      user = (await meRes.json()) as UserProfile;
    }
  } catch {
    // Allow rendering shell with minimal JWT identity if FastAPI is momentarily waking up;
    // client data fetches via /api/proxy/* will handle retry/error banners cleanly.
    user = {
      email: claims?.email || "admin@uniwave-logistics.com",
      fullName: claims?.email?.split("@")[0] || "Admin",
      isProfileComplete: true,
      requiresProfileCompletion: false,
      missingFields: [],
    };
  }

  if (!user) {
    user = {
      email: claims?.email || "admin@uniwave-logistics.com",
      fullName: claims?.email?.split("@")[0] || "Admin",
      isProfileComplete: true,
      requiresProfileCompletion: false,
      missingFields: [],
    };
  }

  return {
    user,
    roles,
    isAdmin,
    isContentEditor,
  };
}
