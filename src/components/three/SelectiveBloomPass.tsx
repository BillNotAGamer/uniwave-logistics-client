"use client";

import { EffectComposer, Bloom } from "@react-three/postprocessing";
import { useSceneStore } from "@/stores/useSceneStore";

interface SelectiveBloomPassProps {
  intensity?: number;
  luminanceThreshold?: number;
  luminanceSmoothing?: number;
}

/**
 * Selective HDR Bloom tuned strictly for `#FF4D1C` Signal Orange telemetry
 * (`emissiveIntensity >= 1.6`, `toneMapped={false}`). Pure `#07090D` obsidian
 * stays razor-sharp with zero fogging or washout.
 */
export function SelectiveBloomPass({
  intensity = 0.55,
  luminanceThreshold = 1.08,
  luminanceSmoothing = 0.2,
}: SelectiveBloomPassProps) {
  const gpuTier = useSceneStore((s) => s.gpuTier);

  if (gpuTier === "low") {
    return null;
  }

  return (
    <EffectComposer multisampling={0}>
      <Bloom
        mipmapBlur
        luminanceThreshold={luminanceThreshold}
        luminanceSmoothing={luminanceSmoothing}
        intensity={intensity}
      />
    </EffectComposer>
  );
}
