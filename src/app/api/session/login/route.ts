import { NextRequest, NextResponse } from "next/server";
import { fetchFastApi } from "@/lib/api-server";
import { getClientForwardedFor, setAuthCookies } from "@/lib/auth-cookies";
import type { LoginResponse } from "@/lib/types";
import { extractApiErrorMessage } from "@/lib/utils";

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
    const upstream = await fetchFastApi("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      forwardedFor,
      retryCount: 0,
      cache: "no-store",
    });

    const payload = await upstream.json().catch(() => null);
    if (!upstream.ok) {
      return NextResponse.json(
        { message: extractApiErrorMessage(payload, "Invalid email or password.") },
        { status: upstream.status }
      );
    }

    const data = payload as Partial<LoginResponse> | null;
    if (!data?.accessToken || !data?.refreshToken) {
      return NextResponse.json(
        { message: "Authentication service returned an incomplete session." },
        { status: 502 }
      );
    }

    const response = NextResponse.json({
      email: data.email,
      fullName: data.fullName ?? null,
      roles: Array.isArray(data.roles) ? data.roles : [],
    });

    setAuthCookies(response, {
      accessToken: data.accessToken,
      refreshToken: data.refreshToken,
    });

    return response;
  } catch {
    return NextResponse.json(
      { message: "Unable to reach authentication service. Please try again." },
      { status: 503 }
    );
  }
}
