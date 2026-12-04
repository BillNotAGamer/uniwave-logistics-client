import type { NextRequest, NextResponse } from "next/server";
import type { RefreshResponse } from "./types";

export const ACCESS_TOKEN_COOKIE = "uw_access_token";
export const REFRESH_TOKEN_COOKIE = "uw_refresh_token";

const DEFAULT_ACCESS_TOKEN_MAX_AGE = 60 * 30; // 30 minutes
const REFRESH_TOKEN_MAX_AGE = 60 * 60 * 24 * 7; // 7 days
const RECENT_ROTATION_TTL_MS = 5_000; // 5s grace window for concurrent requests sharing a pre-rotation token

export interface DecodedJwtClaims {
  sub?: string;
  email?: string;
  roles?: string[] | string;
  role?: string[] | string;
  exp?: number;
}

export function decodeJwtClaims(token: string | undefined | null): DecodedJwtClaims | null {
  if (!token) {
    return null;
  }
  try {
    const parts = token.split(".");
    if (parts.length !== 3 || !parts[1]) {
      return null;
    }
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
    const json = Buffer.from(padded, "base64").toString("utf8");
    return JSON.parse(json) as DecodedJwtClaims;
  } catch {
    return null;
  }
}

export function extractRolesFromToken(token: string | undefined | null): string[] {
  const claims = decodeJwtClaims(token);
  if (!claims) {
    return [];
  }
  const raw = claims.roles ?? claims.role;
  if (Array.isArray(raw)) {
    return raw.filter((item): item is string => typeof item === "string");
  }
  if (typeof raw === "string") {
    return [raw];
  }
  return [];
}

function getCookieBaseOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
  };
}

export function setAuthCookies(
  response: NextResponse,
  tokens: {
    accessToken: string;
    refreshToken: string;
    expiresIn?: number;
  }
): void {
  const base = getCookieBaseOptions();
  const accessMaxAge =
    typeof tokens.expiresIn === "number" && tokens.expiresIn > 0
      ? tokens.expiresIn
      : DEFAULT_ACCESS_TOKEN_MAX_AGE;

  response.cookies.set(ACCESS_TOKEN_COOKIE, tokens.accessToken, {
    ...base,
    maxAge: accessMaxAge,
  });

  response.cookies.set(REFRESH_TOKEN_COOKIE, tokens.refreshToken, {
    ...base,
    maxAge: REFRESH_TOKEN_MAX_AGE,
  });
}

export function clearAuthCookies(response: NextResponse): void {
  const base = getCookieBaseOptions();
  response.cookies.set(ACCESS_TOKEN_COOKIE, "", {
    ...base,
    maxAge: 0,
  });
  response.cookies.set(REFRESH_TOKEN_COOKIE, "", {
    ...base,
    maxAge: 0,
  });
}

export function getClientForwardedFor(request: NextRequest): string | undefined {
  const xff = request.headers.get("x-forwarded-for");
  if (xff && xff.trim()) {
    return xff.trim();
  }
  const realIp = request.headers.get("x-real-ip");
  if (realIp && realIp.trim()) {
    return realIp.trim();
  }
  return undefined;
}

export type RefreshOutcome =
  | { ok: true; data: RefreshResponse }
  | { ok: false; status: number; message: string };

const inFlightRefreshMap = new Map<string, Promise<RefreshOutcome>>();
const recentRefreshCache = new Map<string, { outcome: RefreshResponse; expiresAt: number }>();

function pruneRecentRefreshCache(): void {
  const now = Date.now();
  for (const [key, entry] of recentRefreshCache.entries()) {
    if (entry.expiresAt <= now) {
      recentRefreshCache.delete(key);
    }
  }
}

/**
 * Single-flight refresh lock keyed by the pre-rotation refresh token.
 * Prevents concurrent Next.js BFF calls from replaying an already-rotated token
 * and triggering FastAPI refresh token reuse detection.
 */
export async function refreshWithRotationLock(
  currentRefreshToken: string,
  performRefresh: () => Promise<RefreshOutcome>
): Promise<RefreshOutcome> {
  pruneRecentRefreshCache();

  const cached = recentRefreshCache.get(currentRefreshToken);
  if (cached && cached.expiresAt > Date.now()) {
    return { ok: true, data: cached.outcome };
  }

  const existing = inFlightRefreshMap.get(currentRefreshToken);
  if (existing) {
    return existing;
  }

  const promise = (async (): Promise<RefreshOutcome> => {
    try {
      const result = await performRefresh();
      if (result.ok) {
        recentRefreshCache.set(currentRefreshToken, {
          outcome: result.data,
          expiresAt: Date.now() + RECENT_ROTATION_TTL_MS,
        });
      }
      return result;
    } finally {
      inFlightRefreshMap.delete(currentRefreshToken);
    }
  })();

  inFlightRefreshMap.set(currentRefreshToken, promise);
  return promise;
}
