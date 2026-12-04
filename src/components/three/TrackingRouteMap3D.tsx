"use client";

import dynamic from "next/dynamic";
import { Compass, MapPin, Navigation } from "lucide-react";
import type { Route3DPayload } from "@/lib/schemas/v2-tracking";
import { cn } from "@/lib/utils";

const TrackingMapBundle = dynamic(
  () => import("@/components/three/TrackingMapBundle"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-[#07090D]">
        <div className="flex flex-col items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-[#636B78]">
          <Compass className="h-5 w-5 animate-spin text-[#FF4D1C]" />
          <span>LOADING 3D CORRIDOR…</span>
        </div>
      </div>
    ),
  }
);

interface TrackingRouteMap3DProps {
  route3D: Route3DPayload;
  pickupSummary: string;
  dropoffSummary: string;
  labels: {
    routeTelemetry: string;
    legacyFallbackNote: string;
    origin: string;
    destination: string;
    livePosition: string;
    dragToRotate: string;
  };
}

function EditorialFallbackMap({
  route3D,
  pickupSummary,
  dropoffSummary,
  labels,
}: TrackingRouteMap3DProps) {
  const clamped = Math.min(100, Math.max(0, route3D.progressPercent));
  return (
    <div className="flex h-full w-full flex-col justify-between bg-[#0A0D14] p-6 sm:p-8">
      <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
        <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#949BA6]">
          {labels.routeTelemetry}
        </span>
        <span className="font-mono text-xs font-semibold text-[#F5F7FA]">
          {Math.round(clamped)}%
        </span>
      </div>

      {/* Swiss Editorial 2D Route Track */}
      <div className="my-8">
        <div className="relative flex items-center justify-between">
          <div className="h-px w-full bg-white/[0.14]" />
          <div
            className="absolute left-0 h-[2px] bg-[#FF4D1C] transition-all duration-500"
            style={{ width: `${clamped}%` }}
          />
          <div className="absolute left-0 h-3 w-3 border border-[#F5F7FA] bg-[#07090D]" />
          <div
            className="absolute h-3.5 w-3.5 -translate-x-1/2 bg-[#FF4D1C] ring-4 ring-[#FF4D1C]/20 transition-all duration-500"
            style={{ left: `${clamped}%` }}
          />
          <div className="absolute right-0 h-3 w-3 border border-white/40 bg-[#07090D]" />
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="border border-white/[0.08] bg-[#0D1017] p-4">
            <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-[#636B78]">
              <MapPin className="h-3 w-3 text-[#FF4D1C]" />
              {labels.origin}
            </div>
            <p className="mt-1.5 text-sm font-medium text-[#F5F7FA]">
              {route3D.origin?.label || pickupSummary}
            </p>
          </div>
          <div className="border border-white/[0.08] bg-[#0D1017] p-4 sm:text-right">
            <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-[#636B78] sm:justify-end">
              <Navigation className="h-3 w-3 text-[#949BA6]" />
              {labels.destination}
            </div>
            <p className="mt-1.5 text-sm font-medium text-[#F5F7FA]">
              {route3D.destination?.label || dropoffSummary}
            </p>
          </div>
        </div>
      </div>

      <p className="font-mono text-[11px] text-[#636B78]">
        {labels.legacyFallbackNote}
      </p>
    </div>
  );
}

export function TrackingRouteMap3D(props: TrackingRouteMap3DProps) {
  const { route3D, labels } = props;

  if (!route3D.hasCoordinates) {
    return (
      <div className="border border-white/[0.08] bg-[#0D1017]">
        <EditorialFallbackMap {...props} />
      </div>
    );
  }

  return (
    <div className="border border-white/[0.08] bg-[#0D1017]">
      {/* Top DOM Telemetry Bar (Zero Drei <Html>) */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] px-4 py-3">
        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-[#F5F7FA]">
          <span className="h-1.5 w-1.5 bg-[#FF4D1C]" />
          <span>{route3D.origin?.hubCode || labels.origin}</span>
          <span className="text-[#636B78]">→</span>
          <span>{route3D.destination?.hubCode || labels.destination}</span>
        </div>

        {route3D.currentPosition && (
          <div className="font-mono text-[11px] text-[#949BA6]">
            {labels.livePosition}:{" "}
            <span className="text-[#F5F7FA]">
              {route3D.currentPosition.lat.toFixed(2)}°,{" "}
              {route3D.currentPosition.lng.toFixed(2)}°
            </span>
          </div>
        )}
      </div>

      {/* 3D Globe Stage */}
      <div className="relative h-[340px] w-full bg-[#07090D] sm:h-[410px]">
        <TrackingMapBundle
          route3D={route3D}
          fallback={<EditorialFallbackMap {...props} />}
        />

        <div className="pointer-events-none absolute bottom-3 right-3 border border-white/[0.08] bg-[#07090D]/80 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[#949BA6] backdrop-blur-sm">
          {labels.dragToRotate}
        </div>
      </div>

      {/* Bottom Waypoint Strip (crisp DOM HUD, zero 3D label clutter) */}
      {route3D.waypoints.length > 0 && (
        <div className="grid grid-cols-1 divide-y divide-white/[0.08] border-t border-white/[0.08] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {route3D.waypoints.map((wp, idx) => (
            <div key={`${wp.label}-${idx}`} className="px-4 py-3">
              <div className="flex items-center gap-2">
                <span
                  className={cn(
                    "h-2 w-2 shrink-0",
                    wp.status === "current"
                      ? "bg-[#FF4D1C]"
                      : wp.status === "completed"
                        ? "bg-[#F5F7FA]"
                        : "border border-white/30 bg-transparent"
                  )}
                />
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#949BA6]">
                  {wp.hubCode || `WP-${idx + 1}`}
                </span>
              </div>
              <div className="mt-1 truncate text-xs font-medium text-[#F5F7FA]">
                {wp.label}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
