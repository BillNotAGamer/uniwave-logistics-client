import { NextRequest, NextResponse } from "next/server";
import { fetchFastApi, rotateRefreshTokenOnServer } from "@/lib/api-server";
import {
  ACCESS_TOKEN_COOKIE,
  clearAuthCookies,
  getClientForwardedFor,
  REFRESH_TOKEN_COOKIE,
  setAuthCookies,
} from "@/lib/auth-cookies";
import type { RefreshResponse } from "@/lib/types";

const HOP_BY_HOP_REQUEST_HEADERS = new Set([
  "host",
  "connection",
  "content-length",
  "cookie",
  "authorization",
  "accept-encoding",
]);

function buildSafeUpstreamPath(segments: string[]): string | null {
  if (!segments.length) {
    return null;
  }
  for (const segment of segments) {
    if (!segment || segment === "." || segment === ".." || segment.includes("\\")) {
      return null;
    }
  }
  return `/api/${segments.map((s) => encodeURIComponent(s)).join("/")}`;
}

async function handleProxy(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path } = await context.params;
  const upstreamBasePath = buildSafeUpstreamPath(path);
  if (!upstreamBasePath) {
    return NextResponse.json({ message: "Invalid proxy path." }, { status: 400 });
  }

  const queryString = request.nextUrl.search || "";
  const upstreamPath = `${upstreamBasePath}${queryString}`;
  const method = request.method.toUpperCase();
  const forwardedFor = getClientForwardedFor(request);

  const forwardHeaders = new Headers();
  request.headers.forEach((value, key) => {
    if (!HOP_BY_HOP_REQUEST_HEADERS.has(key.toLowerCase())) {
      forwardHeaders.set(key, value);
    }
  });

  // Buffer body once so we can safely replay on a single 401 token-refresh retry
  let bodyBuffer: ArrayBuffer | null = null;
  if (method !== "GET" && method !== "HEAD") {
    const raw = await request.arrayBuffer();
    if (raw.byteLength > 0) {
      bodyBuffer = raw;
    }
  }

  let accessToken = request.cookies.get(ACCESS_TOKEN_COOKIE)?.value;
  const refreshToken = request.cookies.get(REFRESH_TOKEN_COOKIE)?.value;
  let rotatedTokens: RefreshResponse | null = null;
  let shouldClearCookies = false;

  const executeUpstream = (token?: string) =>
    fetchFastApi(upstreamPath, {
      method,
      headers: forwardHeaders,
      body: bodyBuffer ? bodyBuffer.slice(0) : null,
      accessToken: token,
      forwardedFor,
      retryCount: method === "GET" ? 1 : 0,
      cache: "no-store",
    });

  try {
    let upstream = await executeUpstream(accessToken);

    if (upstream.status === 401 && refreshToken) {
      const refreshed = await rotateRefreshTokenOnServer(refreshToken, forwardedFor);
      if (refreshed.ok) {
        rotatedTokens = refreshed.data;
        accessToken = refreshed.data.accessToken;
        upstream = await executeUpstream(accessToken);
      } else if (refreshed.status === 401 || refreshed.status === 403) {
        shouldClearCookies = true;
      }
    }

    const responseHeaders = new Headers();
    const contentType = upstream.headers.get("content-type");
    if (contentType) {
      responseHeaders.set("Content-Type", contentType);
    }
    const totalCount = upstream.headers.get("x-total-count");
    if (totalCount !== null) {
      responseHeaders.set("X-Total-Count", totalCount);
    }
    const location = upstream.headers.get("location");
    if (location) {
      responseHeaders.set("Location", location);
    }

    let response: NextResponse;
    if (upstream.status === 204 || upstream.status === 304) {
      response = new NextResponse(null, {
        status: upstream.status,
        headers: responseHeaders,
      });
    } else {
      const payload = await upstream.arrayBuffer();
      response = new NextResponse(payload, {
        status: upstream.status,
        headers: responseHeaders,
      });
    }

    if (rotatedTokens) {
      setAuthCookies(response, rotatedTokens);
    } else if (shouldClearCookies) {
      clearAuthCookies(response);
    }

    return response;
  } catch {
    return NextResponse.json(
      { message: "Upstream logistics API is temporarily unavailable." },
      { status: 503 }
    );
  }
}

export const GET = handleProxy;
export const POST = handleProxy;
export const PUT = handleProxy;
export const PATCH = handleProxy;
export const DELETE = handleProxy;
