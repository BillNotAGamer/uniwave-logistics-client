import { revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { fetchFastApi, rotateRefreshTokenOnServer } from "@/lib/api-server";
import {
  ACCESS_TOKEN_COOKIE,
  extractRolesFromToken,
  getClientForwardedFor,
  REFRESH_TOKEN_COOKIE,
  setAuthCookies,
} from "@/lib/auth-cookies";

const ALLOWED_TAGS = new Set(["blogs"]);
const ADMIN_ROLES = new Set(["Admin", "ContentEditor"]);

async function verifyAdminSession(request: NextRequest): Promise<{
  authorized: boolean;
  rotated?: { accessToken: string; refreshToken: string; expiresIn: number };
}> {
  let accessToken = request.cookies.get(ACCESS_TOKEN_COOKIE)?.value;
  const refreshToken = request.cookies.get(REFRESH_TOKEN_COOKIE)?.value;
  const forwardedFor = getClientForwardedFor(request);

  if (!accessToken && !refreshToken) {
    return { authorized: false };
  }

  let rotated: { accessToken: string; refreshToken: string; expiresIn: number } | undefined;

  const checkToken = async (token: string): Promise<boolean> => {
    const roles = extractRolesFromToken(token);
    if (!roles.some((r) => ADMIN_ROLES.has(r))) {
      return false;
    }
    const meRes = await fetchFastApi("/api/auth/me", {
      method: "GET",
      accessToken: token,
      forwardedFor,
      retryCount: 0,
      cache: "no-store",
    });
    return meRes.ok;
  };

  try {
    if (accessToken && (await checkToken(accessToken))) {
      return { authorized: true };
    }

    if (refreshToken) {
      const outcome = await rotateRefreshTokenOnServer(refreshToken, forwardedFor);
      if (outcome.ok && (await checkToken(outcome.data.accessToken))) {
        rotated = outcome.data;
        accessToken = outcome.data.accessToken;
        return { authorized: true, rotated };
      }
    }
  } catch {
    return { authorized: false };
  }

  return { authorized: false };
}

export async function POST(request: NextRequest) {
  const configuredSecret = process.env.REVALIDATE_SECRET?.trim();

  const body = (await request.json().catch(() => null)) as {
    secret?: string;
    tag?: string;
    slug?: string;
  } | null;

  const providedSecret =
    request.headers.get("x-revalidate-secret")?.trim() || body?.secret?.trim();

  const secretMatches = Boolean(
    configuredSecret && providedSecret && providedSecret === configuredSecret
  );

  let rotatedTokens:
    | { accessToken: string; refreshToken: string; expiresIn: number }
    | undefined;

  if (!secretMatches) {
    const sessionCheck = await verifyAdminSession(request);
    if (!sessionCheck.authorized) {
      return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
    }
    rotatedTokens = sessionCheck.rotated;
  }

  const requestedTag = body?.tag?.trim() || "blogs";
  if (!ALLOWED_TAGS.has(requestedTag)) {
    return NextResponse.json(
      { message: `Unsupported cache tag: ${requestedTag}` },
      { status: 400 }
    );
  }

  revalidateTag(requestedTag);
  if (body?.slug && typeof body.slug === "string" && body.slug.trim()) {
    revalidateTag(`blog:${body.slug.trim()}`);
  }

  const response = NextResponse.json({
    revalidated: true,
    tag: requestedTag,
    slug: body?.slug ?? null,
    timestamp: new Date().toISOString(),
  });

  if (rotatedTokens) {
    setAuthCookies(response, rotatedTokens);
  }

  return response;
}
