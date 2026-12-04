"use client";

import { SceneCanvas } from "./SceneCanvas";
import { SupplyChainScrollScene } from "./SupplyChainScrollScene";

function StaticScrollFallback() {
  return (
    <div className="flex h-full w-full items-center justify-end bg-[#07090D] pr-16">
      <div className="flex flex-col items-end text-right">
        <div className="h-44 w-72 rounded border border-white/[0.12] bg-[#0D1017]/60" />
        <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.2em] text-[#636B78]">
          CAD STATIC FALLBACK
        </p>
      </div>
    </div>
  );
}

export default function ScrollCanvasBundle() {
  return (
    <SceneCanvas
      cameraPosition={[0, 1.02, 6.45]}
      fov={38}
      fallback={<StaticScrollFallback />}
    >
      <SupplyChainScrollScene />
    </SceneCanvas>
  );
}
