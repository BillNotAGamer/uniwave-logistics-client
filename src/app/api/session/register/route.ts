import { NextRequest, NextResponse } from "next/server";
import { fetchFastApi } from "@/lib/api-server";
import { getClientForwardedFor } from "@/lib/auth-cookies";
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
    const upstream = await fetchFastApi("/api/auth/register", {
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
        { message: extractApiErrorMessage(payload, "Registration failed.") },
        { status: upstream.status }
      );
    }

    return NextResponse.json(
      payload ?? { message: "Registration successful." },
      { status: upstream.status }
    );
  } catch {
    return NextResponse.json(
      { message: "Unable to reach registration service. Please try again." },
      { status: 503 }
    );
  }
}
