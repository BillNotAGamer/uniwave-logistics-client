import { NextRequest, NextResponse } from "next/server";
import type { GeocodeResult } from "@/lib/types";

interface LocationIQItem {
  display_name?: string;
  lat?: string;
  lon?: string;
}

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q")?.trim() || "";
  if (query.length < 3) {
    return NextResponse.json({ results: [] satisfies GeocodeResult[] });
  }
  if (query.length > 200) {
    return NextResponse.json(
      { message: "Query is too long.", results: [] },
      { status: 400 }
    );
  }

  const apiKey = process.env.LOCATIONIQ_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      {
        message: "Geocoding service is not configured.",
        results: [] satisfies GeocodeResult[],
      },
      { status: 503 }
    );
  }

  try {
    const url = new URL("https://api.locationiq.com/v1/autocomplete");
    url.searchParams.set("key", apiKey);
    url.searchParams.set("q", query);
    url.searchParams.set("limit", "6");
    url.searchParams.set("countrycodes", "vn");
    url.searchParams.set("dedupe", "1");

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8_000);

    const upstream = await fetch(url.toString(), {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!upstream.ok) {
      return NextResponse.json(
        {
          message: "Unable to resolve address suggestions right now.",
          results: [] satisfies GeocodeResult[],
        },
        { status: upstream.status === 429 ? 429 : 502 }
      );
    }

    const raw = (await upstream.json()) as LocationIQItem[];
    const results: GeocodeResult[] = Array.isArray(raw)
      ? raw
          .map((item) => ({
            displayName: item.display_name || "",
            lat: Number.parseFloat(item.lat || ""),
            lon: Number.parseFloat(item.lon || ""),
          }))
          .filter(
            (item) =>
              Boolean(item.displayName) &&
              Number.isFinite(item.lat) &&
              Number.isFinite(item.lon)
          )
      : [];

    return NextResponse.json({ results });
  } catch {
    return NextResponse.json(
      {
        message: "Address lookup timed out.",
        results: [] satisfies GeocodeResult[],
      },
      { status: 503 }
    );
  }
}
