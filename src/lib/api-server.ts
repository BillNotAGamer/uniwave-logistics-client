import {
  refreshWithRotationLock,
  type RefreshOutcome,
} from "./auth-cookies";
import type {
  BlogPublicDetail,
  BlogPublicListItem,
  RefreshResponse,
} from "./types";
import { extractApiErrorMessage } from "./utils";

const RETRYABLE_STATUS_CODES = new Set([502, 503, 504]);
const RETRY_DELAYS_MS = [450, 1100];

export function getFastApiBaseUrl(): string {
  const raw = process.env.FASTAPI_INTERNAL_URL || "http://localhost:8000";
  return raw.replace(/\/+$/, "");
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export interface FastApiFetchOptions {
  method?: string;
  headers?: HeadersInit;
  body?: BodyInit | null;
  accessToken?: string;
  forwardedFor?: string;
  retryCount?: number;
  timeoutMs?: number;
  cache?: RequestCache;
  next?: NextFetchRequestConfig;
}

export async function fetchFastApi(
  path: string,
  options: FastApiFetchOptions = {}
): Promise<Response> {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = `${getFastApiBaseUrl()}${normalizedPath}`;
  const method = (options.method || "GET").toUpperCase();
  const maxRetries =
    typeof options.retryCount === "number"
      ? options.retryCount
      : method === "GET" || method === "HEAD"
        ? 2
        : 0;
  const timeoutMs = options.timeoutMs ?? 15_000;

  const headers = new Headers(options.headers);
  if (options.accessToken) {
    headers.set("Authorization", `Bearer ${options.accessToken}`);
  }
  if (options.forwardedFor) {
    headers.set("X-Forwarded-For", options.forwardedFor);
  }
  if (!headers.has("Accept")) {
    headers.set("Accept", "application/json");
  }

  let lastError: unknown;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        method,
        headers,
        body: options.body,
        cache: options.cache,
        next: options.next,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (RETRYABLE_STATUS_CODES.has(response.status) && attempt < maxRetries) {
        const delay = RETRY_DELAYS_MS[attempt] ?? 1000;
        await sleep(delay);
        continue;
      }

      return response;
    } catch (error) {
      clearTimeout(timeoutId);
      lastError = error;
      if (attempt < maxRetries) {
        const delay = RETRY_DELAYS_MS[attempt] ?? 1000;
        await sleep(delay);
        continue;
      }
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("Failed to reach Uniwave API backend.");
}

export async function rotateRefreshTokenOnServer(
  refreshToken: string,
  forwardedFor?: string
): Promise<RefreshOutcome> {
  return refreshWithRotationLock(refreshToken, async () => {
    try {
      const response = await fetchFastApi("/api/auth/refresh", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken }),
        forwardedFor,
        retryCount: 0,
        cache: "no-store",
      });

      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        return {
          ok: false,
          status: response.status,
          message: extractApiErrorMessage(payload, "Session expired."),
        };
      }

      const data = payload as Partial<RefreshResponse> | null;
      if (!data?.accessToken || !data?.refreshToken) {
        return {
          ok: false,
          status: 502,
          message: "Invalid refresh response from authentication service.",
        };
      }

      return {
        ok: true,
        data: {
          accessToken: data.accessToken,
          refreshToken: data.refreshToken,
          expiresIn: typeof data.expiresIn === "number" ? data.expiresIn : 1800,
        },
      };
    } catch {
      return {
        ok: false,
        status: 503,
        message: "Authentication service temporarily unreachable.",
      };
    }
  });
}

export async function getPublicBlogs(params: {
  page?: number;
  pageSize?: number;
  revalidate?: number;
} = {}): Promise<{
  items: BlogPublicListItem[];
  totalCount: number;
  unavailable: boolean;
}> {
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(50, Math.max(1, params.pageSize ?? 9));
  const revalidate = params.revalidate ?? 300;

  try {
    const response = await fetchFastApi(
      `/api/blogs/public?page=${page}&pageSize=${pageSize}`,
      {
        method: "GET",
        retryCount: 2,
        timeoutMs: 8_000,
        next: {
          revalidate,
          tags: ["blogs"],
        },
      }
    );

    if (!response.ok) {
      return { items: [], totalCount: 0, unavailable: true };
    }

    const items = (await response.json()) as BlogPublicListItem[];
    const totalHeader = response.headers.get("X-Total-Count");
    const parsedTotal = totalHeader ? Number.parseInt(totalHeader, 10) : items.length;

    return {
      items: Array.isArray(items) ? items : [],
      totalCount: Number.isFinite(parsedTotal) ? parsedTotal : items.length,
      unavailable: false,
    };
  } catch {
    return { items: [], totalCount: 0, unavailable: true };
  }
}

export async function getPublicBlogBySlug(
  slug: string,
  revalidate = 300
): Promise<{
  post: BlogPublicDetail | null;
  notFound: boolean;
  unavailable: boolean;
}> {
  try {
    const encodedSlug = encodeURIComponent(slug);
    const response = await fetchFastApi(`/api/blogs/public/${encodedSlug}`, {
      method: "GET",
      retryCount: 2,
      timeoutMs: 8_000,
      next: {
        revalidate,
        tags: ["blogs", `blog:${slug}`],
      },
    });

    if (response.status === 404) {
      return { post: null, notFound: true, unavailable: false };
    }

    if (!response.ok) {
      return { post: null, notFound: false, unavailable: true };
    }

    const post = (await response.json()) as BlogPublicDetail;
    return { post, notFound: false, unavailable: false };
  } catch {
    return { post: null, notFound: false, unavailable: true };
  }
}
