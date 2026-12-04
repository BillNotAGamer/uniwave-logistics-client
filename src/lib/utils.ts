import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { ApiErrorPayload } from "./types";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export function extractApiErrorMessage(
  payload: unknown,
  fallback = "An unexpected error occurred."
): string {
  if (!payload || typeof payload !== "object") {
    return fallback;
  }
  const data = payload as ApiErrorPayload;
  if (typeof data.error?.message === "string" && data.error.message.trim()) {
    return data.error.message;
  }
  if (typeof data.message === "string" && data.message.trim()) {
    return data.message;
  }
  if (typeof data.detail === "string" && data.detail.trim()) {
    return data.detail;
  }
  return fallback;
}

export function formatVnd(amount: number | null | undefined, locale: string = "en"): string {
  if (typeof amount !== "number" || Number.isNaN(amount)) {
    return "--";
  }
  return new Intl.NumberFormat(locale === "vi" ? "vi-VN" : "en-US", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDateTime(
  value: string | null | undefined,
  locale: string = "en",
  includeTime = false
): string {
  if (!value) {
    return "--";
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }
  return new Intl.DateTimeFormat(locale === "vi" ? "vi-VN" : "en-US", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    ...(includeTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  }).format(parsed);
}

export function isSafeRedirectPath(candidate: string | null | undefined): candidate is string {
  if (!candidate || typeof candidate !== "string") {
    return false;
  }
  // Only allow relative internal paths; block protocol-relative URLs (//evil.com) and external URLs
  return candidate.startsWith("/") && !candidate.startsWith("//") && !candidate.includes("://");
}

export function normalizeVehicleImageUrl(imageUrl?: string | null, vehicleCode?: string): string {
  if (imageUrl && imageUrl.trim()) {
    if (imageUrl.startsWith("http://") || imageUrl.startsWith("https://")) {
      return imageUrl;
    }
    if (imageUrl.startsWith("/images/")) {
      return imageUrl;
    }
    if (imageUrl.startsWith("/image/")) {
      return imageUrl.replace(/^\/image\//, "/images/");
    }
    if (imageUrl.startsWith("image/")) {
      return `/${imageUrl.replace(/^image\//, "images/")}`;
    }
    return imageUrl.startsWith("/") ? imageUrl : `/${imageUrl}`;
  }

  const map: Record<string, string> = {
    MOTORCYCLE: "/images/price-check/image/motorcycle.svg",
    TRICYCLE: "/images/price-check/image/tricycle.svg",
    VAN_500KG: "/images/price-check/image/van500.svg",
    VAN_1T: "/images/price-check/image/van1000.svg",
    TRUCK_500KG: "/images/price-check/image/truck500.svg",
    TRUCK_1T: "/images/price-check/image/truck1000.svg",
    TRUCK_1_5T: "/images/price-check/image/truck1500.svg",
    TRUCK_2T: "/images/price-check/image/truck2000.svg",
  };
  return (vehicleCode && map[vehicleCode.toUpperCase()]) || "/images/price-check/image/truck1000.svg";
}
