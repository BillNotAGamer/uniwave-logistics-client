"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { AlertTriangle, Box, Layers, RotateCcw } from "lucide-react";
import type {
  QuoteEquipmentSpec,
  QuotePlacement3D,
} from "@/lib/schemas/v2-quote";

const ContainerVisualizerBundle = dynamic(
  () => import("@/components/three/ContainerVisualizerBundle"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-[#0A0D14]">
        <div className="flex flex-col items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-[#636B78]">
          <Box className="h-5 w-5 animate-pulse text-[#FF4D1C]" />
          <span>INITIALIZING 3D BAY…</span>
        </div>
      </div>
    ),
  }
);

export interface ContainerVisualizer3DProps {
  equipment: QuoteEquipmentSpec;
  placements: QuotePlacement3D[];
  renderMode: "individual_boxes" | "pallet_grouped";
  volumeUtilizationPct: number;
  weightUtilizationPct: number;
  totalCbm: number;
  totalWeightKg: number;
  chargeableWeightKg: number;
  overflowCount: number;
  labels: {
    resetCamera: string;
    individualMode: string;
    palletMode: string;
    volumeUsed: string;
    weightUsed: string;
    totalCbm: string;
    chargeableWeight: string;
    overflowAlert: string;
    dragHint: string;
    fallbackCad: string;
  };
}

export function ContainerVisualizer3D({
  equipment,
  placements,
  renderMode,
  volumeUtilizationPct,
  weightUtilizationPct,
  totalCbm,
  totalWeightKg,
  chargeableWeightKg,
  overflowCount,
  labels,
}: ContainerVisualizer3DProps) {
  const [resetSignal, setResetSignal] = useState(0);

  const clampedVol = Math.min(100, Math.max(0, volumeUtilizationPct));
  const clampedWt = Math.min(100, Math.max(0, weightUtilizationPct));

  return (
    <div className="border border-white/[0.08] bg-[#0D1017]">
      {/* Top Architectural Telemetry Bar (Zero Drei <Html> overlays) */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] px-4 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#F5F7FA]">
            <span className="h-1.5 w-1.5 bg-[#FF4D1C]" />
            {equipment.name}
          </span>
          <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#636B78]">
            {Math.round(equipment.innerLengthCm)} × {Math.round(equipment.innerWidthCm)} ×{" "}
            {Math.round(equipment.innerHeightCm)} cm
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 border border-white/[0.08] bg-[#07090D] px-2 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[#949BA6]">
            <Layers className="h-3 w-3 text-[#FF4D1C]" />
            {renderMode === "pallet_grouped"
              ? labels.palletMode
              : labels.individualMode}
          </span>
          <button
            type="button"
            onClick={() => setResetSignal((prev) => prev + 1)}
            className="inline-flex items-center gap-1.5 border border-white/[0.12] bg-[#07090D] px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[#F5F7FA] transition-colors hover:border-white/[0.28]"
          >
            <RotateCcw className="h-3 w-3" />
            {labels.resetCamera}
          </button>
        </div>
      </div>

      {/* 3D Viewport */}
      <div className="relative h-[310px] w-full bg-[#0A0D14] sm:h-[350px]">
        <ContainerVisualizerBundle
          equipment={equipment}
          placements={placements}
          resetSignal={resetSignal}
          fallbackLabel={labels.fallbackCad}
        />

        {/* Subtle non-intrusive bottom-left interaction cue (clear of floating Laboon AI pill) */}
        <div className="pointer-events-none absolute bottom-3 left-3 border border-white/[0.08] bg-[#07090D]/80 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[#949BA6] backdrop-blur-sm">
          {labels.dragHint}
        </div>
      </div>

      {/* Overflow Alert Bar (if any) */}
      {overflowCount > 0 && (
        <div className="flex items-center gap-2 border-t border-[#FF4D1C]/30 bg-[#FF4D1C]/[0.08] px-4 py-2.5 text-xs text-[#F5F7FA]">
          <AlertTriangle className="h-4 w-4 shrink-0 text-[#FF4D1C]" />
          <span>{labels.overflowAlert}</span>
        </div>
      )}

      {/* Bottom Telemetry Grid */}
      <div className="grid grid-cols-2 divide-x divide-y divide-white/[0.08] border-t border-white/[0.08] sm:grid-cols-4 sm:divide-y-0 lg:pr-12">
        <div className="p-3.5">
          <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em] text-[#636B78]">
            <span>{labels.volumeUsed}</span>
            <span className="text-[#F5F7FA]">{volumeUtilizationPct.toFixed(1)}%</span>
          </div>
          <div className="mt-2 h-1.5 w-full bg-white/[0.06]">
            <div
              className="h-full transition-all duration-300"
              style={{
                width: `${clampedVol}%`,
                backgroundColor:
                  volumeUtilizationPct > 92 ? "#FF4D1C" : "#F5F7FA",
              }}
            />
          </div>
        </div>

        <div className="p-3.5">
          <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em] text-[#636B78]">
            <span>{labels.weightUsed}</span>
            <span className="text-[#F5F7FA]">{weightUtilizationPct.toFixed(1)}%</span>
          </div>
          <div className="mt-2 h-1.5 w-full bg-white/[0.06]">
            <div
              className="h-full transition-all duration-300"
              style={{
                width: `${clampedWt}%`,
                backgroundColor:
                  weightUtilizationPct > 92 ? "#FF4D1C" : "#949BA6",
              }}
            />
          </div>
        </div>

        <div className="p-3.5">
          <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#636B78]">
            {labels.totalCbm}
          </div>
          <div className="mt-1 font-mono text-sm font-semibold text-[#F5F7FA]">
            {totalCbm.toFixed(2)}{" "}
            <span className="text-[11px] font-normal text-[#949BA6]">
              / {equipment.maxCbm.toFixed(1)} m³
            </span>
          </div>
        </div>

        <div className="p-3.5">
          <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#636B78]">
            {labels.chargeableWeight}
          </div>
          <div className="mt-1 font-mono text-sm font-semibold text-[#F5F7FA]">
            {Math.round(chargeableWeightKg).toLocaleString()}{" "}
            <span className="text-[11px] font-normal text-[#949BA6]">
              kg ({Math.round(totalWeightKg).toLocaleString()} act.)
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
