"use client";

import { SceneCanvas } from "./SceneCanvas";
import { TradeCorridorsGlobe } from "./TradeCorridorsGlobe";

function StaticHeroFallback() {
  return (
    <div className="relative flex h-full w-full items-center justify-end overflow-hidden bg-[#07090D] pr-12">
      <div className="relative h-80 w-80 opacity-45 sm:h-96 sm:w-96">
        <div className="absolute inset-0 rounded-full border border-white/[0.12]" />
        <div className="absolute inset-8 rounded-full border border-dashed border-white/[0.08]" />
        <div className="absolute inset-16 rounded-full border border-white/[0.08]" />
        <span className="absolute left-[42%] top-[48%] h-2 w-2 rounded-full bg-[#FF4D1C]" />
      </div>
    </div>
  );
}

export default function HeroCanvasBundle() {
  return (
    <SceneCanvas
      cameraPosition={[0, 0.12, 5.15]}
      fov={40}
      fallback={<StaticHeroFallback />}
    >
      <TradeCorridorsGlobe />
    </SceneCanvas>
  );
}
