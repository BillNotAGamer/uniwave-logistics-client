"use client";

import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Loader2,
  Lock,
  MapPin,
  Package,
  Search,
  ShieldCheck,
  Ship,
  Truck,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { TrackingRouteMap3D } from "@/components/three/TrackingRouteMap3D";
import {
  V2TrackingResponseSchema,
  type V2TrackingResponse,
} from "@/lib/schemas/v2-tracking";
import { cn, extractApiErrorMessage } from "@/lib/utils";

const STEP_ORDER = [
  { key: "created", labelKey: "stepOrdered" },
  { key: "preparing", labelKey: "stepConfirmed" },
  { key: "in_transit", labelKey: "stepInTransit" },
  { key: "delivered", labelKey: "stepDelivered" },
] as const;

function getStatusRank(status: string): number {
  switch (status) {
    case "created":
      return 0;
    case "preparing":
      return 1;
    case "in_transit":
    case "at_local_warehouse":
    case "out_for_delivery":
    case "delivery_failed":
      return 2;
    case "delivered":
      return 3;
    default:
      return 0;
  }
}

function getStatusLabelKey(status: string): string {
  switch (status) {
    case "created":
      return "statusCreated";
    case "preparing":
      return "statusPreparing";
    case "in_transit":
      return "statusInTransit";
    case "at_local_warehouse":
      return "statusWarehouse";
    case "out_for_delivery":
      return "statusOutForDelivery";
    case "delivered":
      return "statusDelivered";
    case "delivery_failed":
      return "statusFailed";
    case "cancelled":
      return "statusCancelled";
    default:
      return "statusInTransit";
  }
}

function formatDateTime(iso: string | null | undefined, locale: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(locale === "vi" ? "vi-VN" : "en-US", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function TrackingClient() {
  const t = useTranslations("tracking");
  const locale = useLocale();
  const searchParams = useSearchParams();
  const initialCode = searchParams.get("code") || "";

  const [codeInput, setCodeInput] = useState(initialCode);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<V2TrackingResponse | null>(null);
  const [copied, setCopied] = useState(false);

  const performLookup = useCallback(
    async (rawCode: string) => {
      const cleaned = rawCode.trim();
      if (!cleaned) {
        setErrorMsg(t("errorEmptyCode"));
        return;
      }

      setLoading(true);
      setErrorMsg(null);
      try {
        const res = await fetch(
          `/api/proxy/v2/tracking/${encodeURIComponent(cleaned)}`
        );
        const payload: unknown = await res.json().catch(() => null);
        if (!res.ok) {
          setResult(null);
          setErrorMsg(
            res.status === 404
              ? t("errorNotFound")
              : extractApiErrorMessage(payload, t("errorLookupFailed"))
          );
          return;
        }
        const parsed = V2TrackingResponseSchema.safeParse(payload);
        if (!parsed.success) {
          setResult(null);
          setErrorMsg(t("errorLookupFailed"));
          return;
        }
        setResult(parsed.data);
      } catch {
        setResult(null);
        setErrorMsg(t("errorLookupFailed"));
      } finally {
        setLoading(false);
      }
    },
    [t]
  );

  useEffect(() => {
    if (initialCode) {
      setCodeInput(initialCode);
      void performLookup(initialCode);
    }
  }, [initialCode, performLookup]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void performLookup(codeInput);
  };

  const handleCopyCode = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.orderCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  const currentRank = result ? getStatusRank(result.currentStatus) : -1;

  return (
    <div className="space-y-8">
      {/* Search Bar */}
      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-3 border border-white/[0.08] bg-[#0D1017] p-4 sm:flex-row sm:items-center"
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#636B78]" />
          <input
            type="text"
            value={codeInput}
            onChange={(e) => setCodeInput(e.target.value)}
            placeholder={t("inputPlaceholder")}
            className="w-full border border-white/[0.1] bg-[#07090D] py-3 pl-10 pr-4 font-mono text-sm text-[#F5F7FA] placeholder:text-[#636B78] focus:border-white/[0.3] focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 bg-[#F5F7FA] px-6 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#07090D] transition-colors hover:bg-white disabled:opacity-60"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Search className="h-4 w-4" />
          )}
          {loading ? t("searching") : t("searchButton")}
        </button>
      </form>

      {/* Error Message */}
      {errorMsg && (
        <div className="flex items-start gap-3 border border-[#FF4D1C]/40 bg-[#FF4D1C]/[0.08] p-4 text-sm text-[#F5F7FA]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#FF4D1C]" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Result View */}
      {result ? (
        <div className="space-y-6">
          {/* Top Order Telemetry HUD */}
          <div className="grid grid-cols-1 divide-y divide-white/[0.08] border border-white/[0.08] bg-[#0D1017] sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4">
            <div className="p-5">
              <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#636B78]">
                {t("orderCodeLabel")}
              </div>
              <div className="mt-1.5 flex items-center gap-2">
                <span className="font-mono text-sm font-semibold text-[#F5F7FA]">
                  {result.orderCode}
                </span>
                <button
                  type="button"
                  onClick={() => void handleCopyCode()}
                  aria-label="Copy order code"
                  className="text-[#949BA6] hover:text-[#F5F7FA]"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-[#FF4D1C]" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
              <div className="mt-2 inline-flex items-center gap-1.5 border border-[#FF4D1C]/35 bg-[#FF4D1C]/[0.1] px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#F5F7FA]">
                <span className="h-1.5 w-1.5 bg-[#FF4D1C]" />
                {t(getStatusLabelKey(result.currentStatus))}
              </div>
            </div>

            <div className="p-5">
              <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#636B78]">
                {t("serviceModeLabel")}
              </div>
              <div className="mt-1.5 flex items-center gap-2 text-sm font-semibold text-[#F5F7FA]">
                {result.serviceMode.startsWith("sea") ? (
                  <Ship className="h-4 w-4 text-[#FF4D1C]" />
                ) : (
                  <Truck className="h-4 w-4 text-[#FF4D1C]" />
                )}
                <span className="uppercase">{result.serviceMode.replace("_", " ")}</span>
              </div>
              <div className="mt-1 font-mono text-xs text-[#949BA6]">
                {result.serviceMode !== "road"
                  ? result.route3D.origin && result.route3D.destination
                    ? `${result.route3D.origin.hubCode || result.route3D.origin.label} → ${result.route3D.destination.hubCode || result.route3D.destination.label} · ${result.distanceKm.toLocaleString()} km`
                    : `${result.distanceKm.toLocaleString()} km`
                  : `${result.vehicleName} · ${result.distanceKm.toLocaleString()} km`}
              </div>
            </div>

            <div className="p-5">
              <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#636B78]">
                {t("carrierLabel")}
              </div>
              <div className="mt-1.5 text-sm font-semibold text-[#F5F7FA]">
                {result.carrierName || "Uniwave Logistics"}
              </div>
              <div className="mt-1 font-mono text-xs text-[#949BA6]">
                {result.trackingReference
                  ? `REF: ${result.trackingReference}`
                  : t("internalDispatch")}
              </div>
            </div>

            <div className="p-5">
              <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#636B78]">
                {t("etaLabel")}
              </div>
              <div className="mt-1.5 flex items-center gap-1.5 font-mono text-sm font-semibold text-[#F5F7FA]">
                <Clock className="h-3.5 w-3.5 text-[#949BA6]" />
                <span>
                  {result.estimatedDeliveryAt
                    ? formatDateTime(result.estimatedDeliveryAt, locale)
                    : `${Math.round(result.route3D.progressPercent)}%`}
                </span>
              </div>
              <div className="mt-2 h-1.5 w-full bg-white/[0.06]">
                <div
                  className="h-full bg-[#FF4D1C] transition-all duration-500"
                  style={{
                    width: `${Math.min(100, Math.max(0, result.route3D.progressPercent))}%`,
                  }}
                />
              </div>
            </div>
          </div>

          {/* 3D Route Globe / Editorial Fallback */}
          <TrackingRouteMap3D
            route3D={result.route3D}
            pickupSummary={result.pickupSummary}
            dropoffSummary={result.dropoffSummary}
            labels={{
              routeTelemetry: t("routeTelemetry"),
              legacyFallbackNote: t("legacyFallbackNote"),
              origin: t("originLabel"),
              destination: t("destinationLabel"),
              livePosition: t("livePosition"),
              dragToRotate: t("dragToRotate"),
            }}
          />

          {/* 4-Stage Milestone Stepper */}
          <div className="border border-white/[0.08] bg-[#0D1017] p-6">
            <div className="mb-5 font-mono text-[10px] uppercase tracking-[0.18em] text-[#636B78]">
              {t("milestoneProgress")}
            </div>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {STEP_ORDER.map((step, index) => {
                const isDone =
                  result.currentStatus !== "cancelled" && index <= currentRank;
                const isCurrent =
                  result.currentStatus !== "cancelled" && index === currentRank;
                return (
                  <div
                    key={step.key}
                    className={cn(
                      "border p-4 transition-colors",
                      isCurrent
                        ? "border-[#FF4D1C] bg-[#FF4D1C]/[0.06]"
                        : isDone
                          ? "border-white/[0.14] bg-[#07090D]"
                          : "border-white/[0.06] bg-[#07090D]/50 opacity-55"
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#636B78]">
                        0{index + 1}
                      </span>
                      {isDone ? (
                        <CheckCircle2
                          className={cn(
                            "h-4 w-4",
                            isCurrent ? "text-[#FF4D1C]" : "text-[#F5F7FA]"
                          )}
                        />
                      ) : (
                        <span className="h-2.5 w-2.5 border border-white/25" />
                      )}
                    </div>
                    <div className="mt-3 text-xs font-semibold text-[#F5F7FA]">
                      {t(step.labelKey)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Lower Split: Details + Timeline */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Shipment & Receiver Details */}
            <div className="space-y-4 border border-white/[0.08] bg-[#0D1017] p-6 lg:col-span-5">
              <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
                <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#949BA6]">
                  {t("shipmentDetails")}
                </span>
                {result.isAuthenticatedOwner ? (
                  <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[#F5F7FA]">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#FF4D1C]" />
                    {t("verifiedOwner")}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[#636B78]">
                    <Lock className="h-3 w-3" />
                    {t("privacyMasked")}
                  </span>
                )}
              </div>

              <div className="space-y-3 text-sm">
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#636B78]">
                    {t("receiverLabel")}
                  </div>
                  <div className="mt-1 font-medium text-[#F5F7FA]">
                    {result.receiver.name || "—"}
                  </div>
                  <div className="font-mono text-xs text-[#949BA6]">
                    {result.receiver.phone || "—"}
                  </div>
                </div>

                <div className="border-t border-white/[0.06] pt-3">
                  <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#636B78]">
                    {t("originLabel")}
                  </div>
                  <div className="mt-1 text-xs leading-relaxed text-[#F5F7FA]">
                    {result.pickupSummary || "—"}
                  </div>
                </div>

                <div className="border-t border-white/[0.06] pt-3">
                  <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#636B78]">
                    {t("destinationLabel")}
                  </div>
                  <div className="mt-1 text-xs leading-relaxed text-[#F5F7FA]">
                    {result.dropoffSummary || "—"}
                  </div>
                </div>
              </div>

              {!result.isAuthenticatedOwner && (
                <div className="border border-white/[0.08] bg-[#07090D] p-3.5 text-xs text-[#949BA6]">
                  <p>{t("privacyNotice")}</p>
                  <Link
                    href="/auth"
                    className="mt-2 inline-block font-mono text-[11px] uppercase tracking-[0.14em] text-[#F5F7FA] underline decoration-white/30 underline-offset-4 hover:text-[#FF4D1C]"
                  >
                    {t("signInToViewFull")}
                  </Link>
                </div>
              )}
            </div>

            {/* Chronological Checkpoint Timeline */}
            <div className="border border-white/[0.08] bg-[#0D1017] p-6 lg:col-span-7">
              <div className="mb-5 font-mono text-[10px] uppercase tracking-[0.18em] text-[#949BA6]">
                {t("checkpointHistory")} ({result.timeline.length})
              </div>

              {result.timeline.length === 0 ? (
                <p className="text-xs text-[#636B78]">{t("noTimelineYet")}</p>
              ) : (
                <ol className="relative space-y-5 border-l border-white/[0.1] pl-6">
                  {result.timeline.map((entry, idx) => (
                    <li key={`${entry.createdAt}-${idx}`} className="relative">
                      <span
                        className={cn(
                          "absolute -left-[29px] top-1 h-2.5 w-2.5 border",
                          idx === 0
                            ? "border-[#FF4D1C] bg-[#FF4D1C]"
                            : "border-white/30 bg-[#07090D]"
                        )}
                      />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-[#F5F7FA]">
                            {entry.title || t(getStatusLabelKey(entry.status))}
                          </span>
                          {entry.hubCode && (
                            <span className="border border-white/[0.12] bg-[#07090D] px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#FF4D1C]">
                              {entry.hubCode}
                            </span>
                          )}
                        </div>
                        <time className="font-mono text-[11px] text-[#636B78]">
                          {formatDateTime(entry.createdAt, locale)}
                        </time>
                      </div>
                      {entry.description && (
                        <p className="mt-1 text-xs leading-relaxed text-[#949BA6]">
                          {entry.description}
                        </p>
                      )}
                      {entry.location && (
                        <div className="mt-1.5 flex items-center gap-1.5 font-mono text-[11px] text-[#636B78]">
                          <MapPin className="h-3 w-3 text-[#949BA6]" />
                          <span>{entry.location}</span>
                        </div>
                      )}
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </div>
        </div>
      ) : (
        !loading &&
        !errorMsg && (
          <div className="flex flex-col items-center justify-center border border-white/[0.08] bg-[#0D1017] px-6 py-16 text-center">
            <Package className="h-8 w-8 text-[#636B78]" />
            <h2 className="mt-4 font-display text-lg font-semibold text-[#F5F7FA]">
              {t("emptyTitle")}
            </h2>
            <p className="mt-2 max-w-md text-xs leading-relaxed text-[#949BA6]">
              {t("emptyHint")}
            </p>
          </div>
        )
      )}
    </div>
  );
}
