import { NextRequest, NextResponse } from "next/server";
import { fetchFastApi } from "@/lib/api-server";
import { ACCESS_TOKEN_COOKIE, getClientForwardedFor } from "@/lib/auth-cookies";
import { extractApiErrorMessage } from "@/lib/utils";

/**
 * Dedicated public-accessible BFF route for Laboon AI 3D Command Bridge.
 * Allows unauthenticated public visitors AND authenticated users while forwarding
 * X-Forwarded-For so FastAPI rate limiting tracks real end-user IPs.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { message: "Invalid JSON payload." },
        { status: 400 }
      );
    }

    const forwardedFor = getClientForwardedFor(request);
    const accessToken = request.cookies.get(ACCESS_TOKEN_COOKIE)?.value;

    const upstream = await fetchFastApi("/api/v2/laboon/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      accessToken,
      forwardedFor,
      retryCount: 1,
      timeoutMs: 18_000,
      cache: "no-store",
    });

    const payload = await upstream.json().catch(() => null);
    if (!upstream.ok) {
      return NextResponse.json(
        { message: extractApiErrorMessage(payload, "Laboon assistant is temporarily unavailable.") },
        { status: upstream.status }
      );
    }

    return NextResponse.json(payload, { status: upstream.status });
  } catch {
    return NextResponse.json(
      { message: "Unable to reach Laboon assistant right now." },
      { status: 503 }
    );
  }
}
