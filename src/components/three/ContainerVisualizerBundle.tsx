"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, OrbitControls } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { SceneCanvas } from "@/components/three/SceneCanvas";
import { SelectiveBloomPass } from "@/components/three/SelectiveBloomPass";
import type {
  QuoteEquipmentSpec,
  QuotePlacement3D,
} from "@/lib/schemas/v2-quote";

interface ContainerSceneContentProps {
  equipment: QuoteEquipmentSpec;
  placements: QuotePlacement3D[];
  resetSignal: number;
}

const DEFAULT_SCALE = 1 / 100; // 100 cm = 1 world unit

function ContainerSceneContent({
  equipment,
  placements,
  resetSignal,
}: ContainerSceneContentProps) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const meshRef = useRef<THREE.InstancedMesh | null>(null);
  const progressRef = useRef(0);
  const { camera } = useThree();

  // Normalize scale so any container or small van frames comfortably around ~6.2 units wide
  const { scale, len, wid, hei } = useMemo(() => {
    const rawL = Math.max(equipment.innerLengthCm, 50) * DEFAULT_SCALE;
    const rawW = Math.max(equipment.innerWidthCm, 40) * DEFAULT_SCALE;
    const rawH = Math.max(equipment.innerHeightCm, 40) * DEFAULT_SCALE;
    const maxDim = Math.max(rawL, rawW, rawH);
    const targetSpan = 6.2;
    const fitScale = targetSpan / maxDim;
    return {
      scale: fitScale * DEFAULT_SCALE,
      len: rawL * fitScale,
      wid: rawW * fitScale,
      hei: rawH * fitScale,
    };
  }, [equipment]);

  const edgesGeo = useMemo(() => {
    const box = new THREE.BoxGeometry(len, hei, wid);
    const edges = new THREE.EdgesGeometry(box);
    box.dispose();
    return edges;
  }, [len, hei, wid]);

  useEffect(() => {
    return () => {
      edgesGeo.dispose();
    };
  }, [edgesGeo]);

  // Reset camera & target whenever resetSignal or equipment code changes
  useEffect(() => {
    const dist = Math.max(len, hei, wid) * 1.32;
    camera.position.set(dist * 0.72, dist * 0.52, dist * 0.88);
    if (controlsRef.current) {
      controlsRef.current.target.set(0, hei * 0.44, 0);
      controlsRef.current.update();
    }
  }, [camera, resetSignal, equipment.code, len, hei, wid]);

  // Restart subtle drop-in animation when placements change
  useEffect(() => {
    progressRef.current = 0;
  }, [placements, equipment.code]);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const colorObj = useMemo(() => new THREE.Color(), []);

  // Precompute instance colors whenever placements array updates
  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const count = placements.length;
    for (let i = 0; i < count; i += 1) {
      const p = placements[i];
      if (!p) continue;
      colorObj.set(p.colorHex || "#94A3B8");
      mesh.setColorAt(i, colorObj);
    }
    if (mesh.instanceColor) {
      mesh.instanceColor.needsUpdate = true;
    }
  }, [placements, colorObj]);

  useFrame((_, delta) => {
    const mesh = meshRef.current;
    if (!mesh || placements.length === 0) return;

    if (progressRef.current < 1) {
      progressRef.current = Math.min(1, progressRef.current + delta * 2.4);
    }
    const eased = 1 - Math.pow(1 - progressRef.current, 3);

    const halfL = len / 2;
    const halfW = wid / 2;

    for (let i = 0; i < placements.length; i += 1) {
      const p = placements[i];
      if (!p) continue;
      const [px, py, pz] = p.posCm;
      const [dl, dw, dh] = p.dimsCm;

      const boxL = Math.max(dl * scale, 0.02);
      const boxW = Math.max(dw * scale, 0.02);
      const boxH = Math.max(dh * scale, 0.02);

      // Stagger entrance lightly by index
      const stagger = Math.min(i * 0.008, 0.35);
      const localT = THREE.MathUtils.clamp((eased - stagger) / (1 - stagger), 0, 1);
      const dropOffset = (1 - localT) * 0.55;
      const scaleFactor = 0.972 * (0.45 + 0.55 * localT);

      const cx = -halfL + px * scale + boxL / 2;
      const cy = py * scale + boxH / 2 + dropOffset;
      const cz = -halfW + pz * scale + boxW / 2;

      dummy.position.set(cx, cy, cz);
      dummy.scale.set(
        boxL * scaleFactor,
        boxH * scaleFactor,
        boxW * scaleFactor
      );
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }

    mesh.instanceMatrix.needsUpdate = true;
  });

  const cornerSize = 0.15;
  const cornerPositions: Array<[number, number, number]> = [
    [-len / 2, 0.015, -wid / 2],
    [len / 2, 0.015, -wid / 2],
    [-len / 2, 0.015, wid / 2],
    [len / 2, 0.015, wid / 2],
  ];
  const topCornerPositions: Array<[number, number, number]> = [
    [-len / 2, hei, -wid / 2],
    [len / 2, hei, -wid / 2],
    [-len / 2, hei, wid / 2],
    [len / 2, hei, wid / 2],
  ];
  const ribCount = Math.max(4, Math.min(12, Math.round(len * 2)));
  const ribXs = useMemo(() => {
    const arr: number[] = [];
    for (let i = 1; i < ribCount; i++) {
      arr.push(-len / 2 + (len * i) / ribCount);
    }
    return arr;
  }, [len, ribCount]);

  return (
    <>
      <color attach="background" args={["#0A0D14"]} />

      {/* Calibrated Studio Key Lighting — Matches Scrollytelling CAD Rig (Zero Crushed Blacks) */}
      <ambientLight intensity={0.44} color="#DCE6F5" />
      <hemisphereLight args={["#EBF2FC", "#161B26", 0.58]} />
      <directionalLight
        position={[7, 11, 8]}
        intensity={1.65}
        color="#F8FAFC"
      />
      <directionalLight
        position={[-7, 5, -6]}
        intensity={0.8}
        color="#CBD5E1"
      />

      <Environment resolution={256} frames={1}>
        {/* 1. Cool overhead softbox */}
        <Lightformer
          form="rect"
          intensity={2.4}
          position={[0, 8, 3]}
          rotation={[Math.PI / 2.2, 0, 0]}
          scale={[14, 5.5, 1]}
          color="#EBF2FC"
        />
        {/* 2. Crisp silver side rim */}
        <Lightformer
          form="rect"
          intensity={3.0}
          position={[8, 3, -5]}
          rotation={[0, -Math.PI / 3, 0]}
          scale={[10, 4.5, 1]}
          color="#FFFFFF"
        />
        {/* 3. Front-left architectural fill */}
        <Lightformer
          form="rect"
          intensity={1.4}
          position={[-8, 3, 5]}
          rotation={[0, Math.PI / 3, 0]}
          scale={[9, 4, 1]}
          color="#CBD5E1"
        />
        {/* 4. Subtle Signal Orange architectural under-bounce */}
        <Lightformer
          form="rect"
          intensity={0.85}
          position={[-3, -4, 4]}
          rotation={[-Math.PI / 2.2, 0, 0]}
          scale={[7, 3, 1]}
          color="#FF4D1C"
        />
      </Environment>

      <SelectiveBloomPass intensity={0.45} luminanceThreshold={1.12} luminanceSmoothing={0.22} />

      {/* Container / Vehicle Deck & Architectural Grid */}
      <group>
        {/* Anodized steel floor deck */}
        <mesh position={[0, -0.025, 0]} receiveShadow>
          <boxGeometry args={[len + 0.08, 0.05, wid + 0.08]} />
          <meshStandardMaterial
            color="#262E3D"
            roughness={0.34}
            metalness={0.62}
          />
        </mesh>

        {/* Subtle structural floor grid */}
        <gridHelper
          args={[Math.max(len, wid) * 1.45, 22, "#2A3446", "#161C27"]}
          position={[0, -0.052, 0]}
        />

        {/* Back architectural structural ribs for spatial depth */}
        {ribXs.map((rx, idx) => (
          <mesh key={`rib-${idx}`} position={[rx, hei / 2, -wid / 2 - 0.012]}>
            <boxGeometry args={[0.032, hei - 0.06, 0.022]} />
            <meshStandardMaterial
              color="#323D50"
              roughness={0.32}
              metalness={0.7}
              transparent
              opacity={0.55}
            />
          </mesh>
        ))}

        {/* Translucent outer CAD shell */}
        <mesh position={[0, hei / 2, 0]}>
          <boxGeometry args={[len, hei, wid]} />
          <meshStandardMaterial
            color="#334155"
            transparent
            opacity={0.08}
            roughness={0.32}
            metalness={0.55}
            depthWrite={false}
          />
        </mesh>

        {/* Crisp CAD wireframe edges */}
        <lineSegments geometry={edgesGeo} position={[0, hei / 2, 0]}>
          <lineBasicMaterial color="#CBD5E1" transparent opacity={0.62} />
        </lineSegments>

        {/* Brushed titanium top ISO corner castings */}
        {topCornerPositions.map((pos, idx) => (
          <mesh key={`top-cast-${idx}`} position={pos}>
            <boxGeometry args={[0.13, 0.13, 0.13]} />
            <meshStandardMaterial
              color="#687385"
              metalness={0.82}
              roughness={0.25}
            />
          </mesh>
        ))}

        {/* Emissive Signal Orange base corner fiducials */}
        {cornerPositions.map((pos, idx) => (
          <mesh key={idx} position={pos}>
            <boxGeometry args={[cornerSize, 0.032, cornerSize]} />
            <meshStandardMaterial
              color="#FF4D1C"
              emissive="#FF4D1C"
              emissiveIntensity={1.6}
              toneMapped={false}
            />
          </mesh>
        ))}

        {/* Single InstancedMesh draw call for all cargo blocks */}
        {placements.length > 0 && (
          <instancedMesh
            key={`cargo-${placements.length}-${equipment.code}`}
            ref={meshRef}
            args={[undefined, undefined, placements.length]}
          >
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial
              roughness={0.36}
              metalness={0.26}
              color="#FFFFFF"
            />
          </instancedMesh>
        )}
      </group>

      <OrbitControls
        ref={controlsRef}
        enableDamping
        dampingFactor={0.07}
        enablePan={false}
        minPolarAngle={0.18}
        maxPolarAngle={Math.PI / 2 - 0.04}
        minDistance={2.6}
        maxDistance={15}
      />
    </>
  );
}

export interface ContainerVisualizerBundleProps {
  equipment: QuoteEquipmentSpec;
  placements: QuotePlacement3D[];
  resetSignal: number;
  fallbackLabel: string;
}

export default function ContainerVisualizerBundle({
  equipment,
  placements,
  resetSignal,
  fallbackLabel,
}: ContainerVisualizerBundleProps) {
  const fallback = (
    <div className="flex h-full w-full flex-col items-center justify-center bg-[#0A0D14] p-6 text-center">
      <div className="w-full max-w-md border border-white/[0.12] bg-[#0D1017] p-5">
        <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#949BA6]">
          {equipment.code} · {equipment.innerLengthCm} × {equipment.innerWidthCm} ×{" "}
          {equipment.innerHeightCm} cm
        </div>
        <div className="mt-4 flex h-28 items-end justify-start gap-1 border border-dashed border-white/[0.14] bg-[#07090D] p-2">
          {placements.slice(0, 18).map((p, i) => (
            <div
              key={i}
              className="h-full flex-1"
              style={{
                backgroundColor: p.colorHex,
                opacity: 0.85,
                maxWidth: "24px",
                height: `${Math.min(100, Math.max(25, (p.dimsCm[2] / Math.max(equipment.innerHeightCm, 1)) * 100))}%`,
              }}
            />
          ))}
        </div>
        <p className="mt-3 font-mono text-[11px] text-[#636B78]">{fallbackLabel}</p>
      </div>
    </div>
  );

  return (
    <SceneCanvas
      fallback={fallback}
      cameraPosition={[6.4, 4.4, 7.2]}
      fov={38}
      className="h-full w-full"
    >
      <ContainerSceneContent
        equipment={equipment}
        placements={placements}
        resetSignal={resetSignal}
      />
    </SceneCanvas>
  );
}
