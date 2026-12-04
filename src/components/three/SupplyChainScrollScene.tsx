"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, Line } from "@react-three/drei";
import { scrollProgressRef } from "@/stores/useSceneStore";
import { SelectiveBloomPass } from "./SelectiveBloomPass";

const BOX_COLS = 6;
const BOX_ROWS = 3;
const BOX_LAYERS = 2;
const TOTAL_BOXES = BOX_COLS * BOX_ROWS * BOX_LAYERS;

const SIGNAL_ORANGE = "#FF4D1C";
const HDR_ORANGE_RGB = new THREE.Color(SIGNAL_ORANGE).multiplyScalar(1.65);
const HDR_ORANGE_SOFT = new THREE.Color(SIGNAL_ORANGE).multiplyScalar(1.3);
const ANODIZED_STEEL = "#262E3D";
const CORRUGATED_RIB = "#323D50";
const BRUSHED_TITANIUM = "#687385";

function buildArc(
  start: THREE.Vector3,
  end: THREE.Vector3,
  lift: number
): THREE.CatmullRomCurve3 {
  const mid = start.clone().lerp(end, 0.5);
  mid.y += lift;
  return new THREE.CatmullRomCurve3([start, mid, end]);
}

function buildEllipsePoints(
  rx: number,
  rz: number,
  y: number,
  segments = 72
): [number, number, number][] {
  const pts: [number, number, number][] = [];
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    pts.push([Math.cos(a) * rx, y, Math.sin(a) * rz]);
  }
  return pts;
}

/**
 * Studio-Lit Industrial CAD 3D Scrollytelling Sculpture (Phase 5 Craft Overhaul).
 * - Stage 1 (0–33%): Pulled-back studio-lit ISO container consolidation with crisp ribs & high-contrast cargo.
 * - Stage 2 (33–66%): Clean floor retraction of Stage 1 -> unobstructed 3-Party Escrow nodes with blooming Signal Orange arcs.
 * - Stage 3 (66–100%): Precision Global Network Constellation (6 Tier-1 carrier gateway nodes + geodesic vector-dart paths) strictly in right viewport half.
 * ZERO Drei <Html> overlays.
 */
export function SupplyChainScrollScene() {
  const stageOffsetRef = useRef<THREE.Group | null>(null);
  const stage1RootRef = useRef<THREE.Group | null>(null);
  const stage2GroupRef = useRef<THREE.Group | null>(null);
  const stage3GroupRef = useRef<THREE.Group | null>(null);

  // Stage 1 refs
  const roofPanelRef = useRef<THREE.Group | null>(null);
  const frontWallRef = useRef<THREE.Group | null>(null);
  const blueprintEdgesMatRef = useRef<THREE.LineBasicMaterial | null>(null);
  const boxesRef = useRef<THREE.InstancedMesh | null>(null);

  // Stage 2 refs
  const ringLeftRef = useRef<THREE.Mesh | null>(null);
  const ringCenterOuterRef = useRef<THREE.Mesh | null>(null);
  const ringCenterInnerRef = useRef<THREE.Mesh | null>(null);
  const ringRightRef = useRef<THREE.Mesh | null>(null);
  const pulse1Ref = useRef<THREE.Mesh | null>(null);
  const pulse2Ref = useRef<THREE.Mesh | null>(null);
  const pulse3Ref = useRef<THREE.Mesh | null>(null);

  // Stage 3 constellation refs
  const constellationSpinRef = useRef<THREE.Group | null>(null);
  const nexusRingRef = useRef<THREE.Mesh | null>(null);
  const dartsRef = useRef<THREE.InstancedMesh | null>(null);

  const viewportWidth = useThree((s) => s.viewport.width);
  const camera = useThree((s) => s.camera);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const tangentVec = useMemo(() => new THREE.Vector3(), []);
  const upVec = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  const quatHelper = useMemo(() => new THREE.Quaternion(), []);
  const lookAtTarget = useRef(new THREE.Vector3(0, -0.18, 0));
  const smoothProgress = useRef(0);

  // Stage 1: Crisp CAD EdgesGeometry around container shell
  const containerEdgesGeo = useMemo(() => {
    const box = new THREE.BoxGeometry(2.86, 1.24, 1.2);
    const edges = new THREE.EdgesGeometry(box);
    box.dispose();
    return edges;
  }, []);

  useEffect(() => {
    return () => {
      containerEdgesGeo.dispose();
    };
  }, [containerEdgesGeo]);

  // 8 ISO structural corner castings
  const cornerOffsets = useMemo<[number, number, number][]>(() => {
    const xs = [-1.42, 1.42];
    const ys = [-0.61, 0.61];
    const zs = [-0.59, 0.59];
    const pts: [number, number, number][] = [];
    for (const x of xs) {
      for (const y of ys) {
        for (const z of zs) {
          pts.push([x, y, z]);
        }
      }
    }
    return pts;
  }, []);

  // Corrugated back-wall ribs
  const ribPositionsX = useMemo(() => {
    const arr: number[] = [];
    for (let i = -11; i <= 11; i++) {
      arr.push(i * 0.115);
    }
    return arr;
  }, []);

  // Stage 1: High-contrast architectural cargo blocks (#475569, #94A3B8, and #FF4D1C priority crates)
  const crateSpecs = useMemo(() => {
    const list: Array<{
      packed: THREE.Vector3;
      staged: THREE.Vector3;
      color: THREE.Color;
    }> = [];
    const slateMid = new THREE.Color("#475569");
    const coolSilver = new THREE.Color("#94A3B8");
    const signal = new THREE.Color(SIGNAL_ORANGE);
    const priorityIndices = new Set([5, 16, 28]);

    let idx = 0;
    for (let x = 0; x < BOX_COLS; x++) {
      for (let y = 0; y < BOX_ROWS; y++) {
        for (let z = 0; z < BOX_LAYERS; z++) {
          const px = (x - (BOX_COLS - 1) / 2) * 0.43;
          const py = (y - (BOX_ROWS - 1) / 2) * 0.35 - 0.02;
          const pz = (z - (BOX_LAYERS - 1) / 2) * 0.48;
          const packed = new THREE.Vector3(px, py, pz);
          // Controlled lift height so top tier stays cleanly below Navbar
          const staged = new THREE.Vector3(
            px,
            py + 0.72 + y * 0.16,
            pz + (z === 1 ? 0.48 : -0.14)
          );
          const color = priorityIndices.has(idx)
            ? signal
            : (x + y + z) % 2 === 0
              ? slateMid
              : coolSilver;
          list.push({ packed, staged, color });
          idx++;
        }
      }
    }
    return list;
  }, []);

  // Initialize Stage 1 cargo instance colors once
  useEffect(() => {
    const mesh = boxesRef.current;
    if (!mesh) return;
    for (let i = 0; i < TOTAL_BOXES; i++) {
      mesh.setColorAt(i, crateSpecs[i]!.color);
    }
    if (mesh.instanceColor) {
      mesh.instanceColor.needsUpdate = true;
    }
  }, [crateSpecs]);

  // Stage 2: Unobstructed 3-Party Settlement Nodes (01. Supplier — 02. UniWave Escrow — 03. Buyer)
  const settlement = useMemo(() => {
    const supplier = new THREE.Vector3(-1.26, 0.05, 0.0);
    const uniwave = new THREE.Vector3(0, 0.05, 0.0);
    const buyer = new THREE.Vector3(1.26, 0.05, 0.0);

    const arcLeftTop = buildArc(supplier, uniwave, 0.56);
    const arcRightTop = buildArc(uniwave, buyer, 0.56);
    const arcReturn = buildArc(buyer, supplier, -0.4);

    const baseline: [number, number, number][] = [
      [-1.26, 0.05, 0],
      [1.26, 0.05, 0],
    ];

    return {
      supplier,
      uniwave,
      buyer,
      arcLeftTop,
      arcRightTop,
      arcReturn,
      baseline,
      ptsLeft: arcLeftTop
        .getPoints(44)
        .map((v) => [v.x, v.y, v.z] as [number, number, number]),
      ptsRight: arcRightTop
        .getPoints(44)
        .map((v) => [v.x, v.y, v.z] as [number, number, number]),
      ptsReturn: arcReturn
        .getPoints(48)
        .map((v) => [v.x, v.y, v.z] as [number, number, number]),
    };
  }, []);

  // Stage 3: Precision Global Network Constellation (6 Tier-1 Carrier Gateways bounded cleanly in right viewport half)
  const constellation = useMemo(() => {
    const nexus = new THREE.Vector3(0, 0.14, 0);
    // 6 balanced gateway port nodes (Vietnam Airlines, DHL, FedEx, Maersk, OOCL, SF Express)
    // Max radius <= 1.28 so when placed at world X = 1.62 on desktop, every node stays strictly >= 0.34 (> 0.15)
    const gatewayConfigs: Array<{
      id: string;
      angle: number;
      radiusX: number;
      radiusZ: number;
      y: number;
      lift: number;
    }> = [
      { id: "VN-AIR", angle: 0.25, radiusX: 1.22, radiusZ: 0.96, y: 0.28, lift: 0.42 },
      { id: "DHL", angle: 1.3, radiusX: 1.15, radiusZ: 0.92, y: -0.04, lift: 0.38 },
      { id: "FEDEX", angle: 2.35, radiusX: 1.24, radiusZ: 0.98, y: 0.18, lift: 0.44 },
      { id: "MAERSK", angle: 3.4, radiusX: 1.18, radiusZ: 0.94, y: -0.1, lift: 0.35 },
      { id: "OOCL", angle: 4.45, radiusX: 1.22, radiusZ: 0.95, y: 0.14, lift: 0.4 },
      { id: "SF-EXP", angle: 5.5, radiusX: 1.14, radiusZ: 0.9, y: -0.02, lift: 0.36 },
    ];

    const gateways = gatewayConfigs.map((cfg) => {
      const pos = new THREE.Vector3(
        Math.cos(cfg.angle) * cfg.radiusX,
        cfg.y,
        Math.sin(cfg.angle) * cfg.radiusZ
      );
      const curve = buildArc(nexus, pos, cfg.lift);
      const sampled = curve
        .getPoints(36)
        .map((v) => [v.x, v.y, v.z] as [number, number, number]);
      return { id: cfg.id, pos, curve, sampled };
    });

    // Curved architectural horizon rings (geodesic orbital grid)
    const horizonInner = buildEllipsePoints(0.68, 0.54, -0.26, 64);
    const horizonMid = buildEllipsePoints(1.06, 0.84, -0.34, 72);
    const horizonOuter = buildEllipsePoints(1.32, 1.05, -0.44, 80);

    // Subtle radial meridian spokes on the curved horizon deck
    const spokes: Array<[number, number, number][]> = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.25;
      spokes.push([
        [Math.cos(a) * 0.24, -0.22, Math.sin(a) * 0.2],
        [Math.cos(a) * 1.32, -0.44, Math.sin(a) * 1.05],
      ]);
    }

    return {
      nexus,
      gateways,
      horizonInner,
      horizonMid,
      horizonOuter,
      spokes,
    };
  }, []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.getElapsedTime();

    smoothProgress.current = THREE.MathUtils.damp(
      smoothProgress.current,
      scrollProgressRef.current,
      6.0,
      dt
    );
    const p = smoothProgress.current;

    const s1 = THREE.MathUtils.clamp(p / 0.33, 0, 1);
    const s2Weight = THREE.MathUtils.smoothstep(p, 0.3, 0.4) * (1 - THREE.MathUtils.smoothstep(p, 0.62, 0.7));
    const s3Weight = THREE.MathUtils.smoothstep(p, 0.64, 0.76);

    const isDesktop = viewportWidth >= 5.4;

    // Choreographed Camera Rig across all 3 chapters
    // Stage 1: Pulled back (~22%) & lower lookAt so roof + cargo clear the fixed Navbar cleanly
    // Stage 2: Elevated 3/4 isometric view over the 3-Party Settlement axis
    // Stage 3: Authoritative orbital view focused strictly on right-half Network Constellation
    const targetCamX = isDesktop
      ? THREE.MathUtils.lerp(0.0, 0.32, s2Weight) + s3Weight * 0.15
      : 0.0;
    const targetCamY = 1.02 + s2Weight * 0.92 + s3Weight * 0.58;
    const targetCamZ = 6.45 - s2Weight * 0.55 - s3Weight * 0.25;

    camera.position.x = THREE.MathUtils.damp(camera.position.x, targetCamX, 3.8, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, targetCamY, 3.8, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, targetCamZ, 3.8, dt);

    const lookX = isDesktop ? 0.18 + s3Weight * 0.2 : 0.0;
    const lookY = -0.18 + s2Weight * 0.14 + s3Weight * 0.12;
    lookAtTarget.current.x = THREE.MathUtils.damp(lookAtTarget.current.x, lookX, 3.8, dt);
    lookAtTarget.current.y = THREE.MathUtils.damp(lookAtTarget.current.y, lookY, 3.8, dt);
    camera.lookAt(lookAtTarget.current);

    // Offset sculpture to right viewport half on desktop so left editorial copy never collides
    if (stageOffsetRef.current) {
      const targetOffsetX = isDesktop ? 1.56 : 0.0;
      const targetOffsetY = isDesktop ? -0.1 : -0.45;
      stageOffsetRef.current.position.x = THREE.MathUtils.damp(
        stageOffsetRef.current.position.x,
        targetOffsetX,
        4.2,
        dt
      );
      stageOffsetRef.current.position.y = THREE.MathUtils.damp(
        stageOffsetRef.current.position.y,
        targetOffsetY,
        4.2,
        dt
      );
    }

    // -----------------------------------------------------------------------
    // STAGE 1 (0%–33%): ISO Container Consolidation + Clean Floor Retraction (0.28–0.36)
    // -----------------------------------------------------------------------
    const stage1Retract = THREE.MathUtils.smoothstep(p, 0.28, 0.36);
    const stage1Scale = Math.max(0, 1 - stage1Retract);

    if (stage1RootRef.current) {
      stage1RootRef.current.visible = stage1Scale > 0.015;
      if (stage1RootRef.current.visible) {
        stage1RootRef.current.scale.set(
          stage1Scale,
          Math.max(0.001, stage1Scale * stage1Scale),
          stage1Scale
        );
        stage1RootRef.current.position.y = -stage1Retract * 0.68;
        stage1RootRef.current.rotation.y = -0.54 + s1 * 0.42 + Math.sin(t * 0.28) * 0.035;
        stage1RootRef.current.rotation.x = 0.16;
      }
    }

    const cutawayOpen = p < 0.3 ? Math.sin(Math.min(1, p / 0.28) * Math.PI) : 0;
    if (roofPanelRef.current) {
      roofPanelRef.current.position.y = 0.62 + cutawayOpen * 0.56;
    }
    if (frontWallRef.current) {
      frontWallRef.current.position.z = 0.6 + cutawayOpen * 0.52;
    }
    if (blueprintEdgesMatRef.current) {
      blueprintEdgesMatRef.current.opacity = 0.36 * stage1Scale;
    }

    if (boxesRef.current && stage1Scale > 0.015) {
      const packFactor = THREE.MathUtils.smoothstep(s1, 0.05, 0.85);
      for (let i = 0; i < TOTAL_BOXES; i++) {
        const spec = crateSpecs[i]!;
        dummy.position.lerpVectors(spec.staged, spec.packed, packFactor);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        boxesRef.current.setMatrixAt(i, dummy.matrix);
      }
      boxesRef.current.instanceMatrix.needsUpdate = true;
    }

    // -----------------------------------------------------------------------
    // STAGE 2 (33%–66%): Completely Unobstructed 3-Party Settlement Nodes
    // -----------------------------------------------------------------------
    if (stage2GroupRef.current) {
      stage2GroupRef.current.visible = s2Weight > 0.015;
      if (stage2GroupRef.current.visible) {
        const scale2 = 0.72 + s2Weight * 0.28;
        stage2GroupRef.current.scale.setScalar(scale2);
        stage2GroupRef.current.position.y = (1 - s2Weight) * -0.45;
        stage2GroupRef.current.rotation.y = Math.sin(t * 0.26) * 0.09 - 0.14;
      }
    }

    if (ringLeftRef.current) ringLeftRef.current.rotation.z = t * 0.55;
    if (ringCenterOuterRef.current) ringCenterOuterRef.current.rotation.z = -t * 0.7;
    if (ringCenterInnerRef.current) {
      ringCenterInnerRef.current.rotation.x = t * 0.85;
      ringCenterInnerRef.current.rotation.y = t * 0.45;
    }
    if (ringRightRef.current) ringRightRef.current.rotation.z = t * 0.55;

    if (pulse1Ref.current && pulse2Ref.current && pulse3Ref.current) {
      const u1 = (t * 0.46) % 1;
      const u2 = (t * 0.46 + 0.5) % 1;
      const u3 = (t * 0.28) % 1;
      pulse1Ref.current.position.copy(settlement.arcLeftTop.getPointAt(u1));
      pulse2Ref.current.position.copy(settlement.arcRightTop.getPointAt(u2));
      pulse3Ref.current.position.copy(settlement.arcReturn.getPointAt(u3));
    }

    // -----------------------------------------------------------------------
    // STAGE 3 (66%–100%): Precision Global Network Constellation
    // -----------------------------------------------------------------------
    if (stage3GroupRef.current) {
      stage3GroupRef.current.visible = s3Weight > 0.015;
      if (stage3GroupRef.current.visible) {
        const scale3 = 0.78 + s3Weight * 0.22;
        stage3GroupRef.current.scale.setScalar(scale3);
        stage3GroupRef.current.position.y = (1 - s3Weight) * -0.4;
      }
    }

    if (constellationSpinRef.current) {
      constellationSpinRef.current.rotation.y = t * 0.12;
    }
    if (nexusRingRef.current) {
      nexusRingRef.current.rotation.z = -t * 0.6;
    }

    // Glide 6 minimalist vector-dart transit markers along glowing geodesic paths
    if (dartsRef.current && s3Weight > 0.015) {
      for (let i = 0; i < constellation.gateways.length; i++) {
        const gw = constellation.gateways[i]!;
        const u = (t * 0.34 + i * 0.17) % 1;
        const pos = gw.curve.getPointAt(u);
        gw.curve.getTangentAt(u, tangentVec).normalize();
        quatHelper.setFromUnitVectors(upVec, tangentVec);

        dummy.position.copy(pos);
        dummy.quaternion.copy(quatHelper);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        dartsRef.current.setMatrixAt(i, dummy.matrix);
      }
      dartsRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <>
      <color attach="background" args={["#07090D"]} />

      {/* Calibrated Studio Key Lighting — Zero Crushed Blacks */}
      <Environment resolution={256} frames={1}>
        {/* 1. Overhead cool-white softbox */}
        <Lightformer
          form="rect"
          intensity={2.4}
          color="#EBF2FC"
          position={[0, 6.5, 1.5]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[11, 5.5, 1]}
        />
        {/* 2. Strong silver side rim light */}
        <Lightformer
          form="rect"
          intensity={3.0}
          color="#FFFFFF"
          position={[6.5, 2.6, -4.5]}
          rotation={[0, -Math.PI / 3, 0]}
          scale={[7, 4.5, 1]}
        />
        {/* 3. Front-left architectural fill */}
        <Lightformer
          form="rect"
          intensity={1.35}
          color="#CBD5E1"
          position={[-5.5, 2.2, 5.0]}
          rotation={[0, Math.PI / 3.5, 0]}
          scale={[7, 4, 1]}
        />
        {/* 4. Subtle Signal Orange architectural under-bounce */}
        <Lightformer
          form="rect"
          intensity={0.95}
          color={SIGNAL_ORANGE}
          position={[-3, -4, 3]}
          rotation={[-Math.PI / 2.2, 0, 0]}
          scale={[6, 3, 1]}
        />
      </Environment>

      <ambientLight intensity={0.42} color="#DCE6F5" />
      <hemisphereLight args={["#E8F0FF", "#161C27", 0.5]} />
      <directionalLight position={[5.5, 8.5, 6]} intensity={1.35} color="#F8FAFC" />

      <SelectiveBloomPass intensity={0.55} luminanceThreshold={1.08} luminanceSmoothing={0.2} />

      <group ref={stageOffsetRef} position={[1.56, -0.1, 0]}>
        {/* Subtle Architectural Ground Grid Plane */}
        <gridHelper
          args={[10, 20, "#4B5563", "#2A313D"]}
          position={[0, -0.92, 0]}
        >
          <lineBasicMaterial
            color="#949BA6"
            transparent
            opacity={0.06}
            attach="material"
          />
        </gridHelper>

        {/* =============================================================== */}
        {/* STAGE 1: Industrial Anodized Dark-Steel ISO Container & Cargo   */}
        {/* =============================================================== */}
        <group ref={stage1RootRef}>
          {/* Crisp Silver CAD EdgesGeometry */}
          <lineSegments geometry={containerEdgesGeo}>
            <lineBasicMaterial
              ref={blueprintEdgesMatRef}
              color="#94A3B8"
              transparent
              opacity={0.36}
            />
          </lineSegments>

          {/* Base Floor Deck */}
          <mesh position={[0, -0.6, 0]}>
            <boxGeometry args={[2.84, 0.06, 1.18]} />
            <meshStandardMaterial
              color={ANODIZED_STEEL}
              metalness={0.65}
              roughness={0.32}
            />
          </mesh>

          {/* Back Wall + Corrugated Structural Ribs */}
          <mesh position={[0, 0, -0.58]}>
            <boxGeometry args={[2.82, 1.18, 0.04]} />
            <meshStandardMaterial
              color={ANODIZED_STEEL}
              metalness={0.65}
              roughness={0.32}
            />
          </mesh>
          {ribPositionsX.map((rx) => (
            <mesh key={rx} position={[rx, 0, -0.548]}>
              <boxGeometry args={[0.036, 1.14, 0.032]} />
              <meshStandardMaterial
                color={CORRUGATED_RIB}
                metalness={0.72}
                roughness={0.28}
              />
            </mesh>
          ))}

          {/* Left & Right End Bulkheads */}
          <mesh position={[-1.4, 0, 0]}>
            <boxGeometry args={[0.05, 1.18, 1.18]} />
            <meshStandardMaterial
              color={ANODIZED_STEEL}
              metalness={0.65}
              roughness={0.32}
            />
          </mesh>
          <mesh position={[1.4, 0, 0]}>
            <boxGeometry args={[0.05, 1.18, 1.18]} />
            <meshStandardMaterial
              color={ANODIZED_STEEL}
              metalness={0.65}
              roughness={0.32}
            />
          </mesh>

          {/* 8 Brushed Titanium ISO Corner Castings */}
          {cornerOffsets.map((pos, idx) => (
            <mesh key={`corner-${idx}`} position={pos}>
              <boxGeometry args={[0.115, 0.115, 0.115]} />
              <meshStandardMaterial
                color={BRUSHED_TITANIUM}
                metalness={0.82}
                roughness={0.25}
              />
            </mesh>
          ))}

          {/* Orthogonal Sliding Roof Panel + Emissive Signal Orange Stencil Band */}
          <group ref={roofPanelRef} position={[0, 0.62, 0]}>
            <mesh>
              <boxGeometry args={[2.84, 0.05, 1.18]} />
              <meshStandardMaterial
                color="#2C3546"
                metalness={0.66}
                roughness={0.3}
              />
            </mesh>
            <mesh position={[0, 0.005, 0.595]}>
              <boxGeometry args={[2.6, 0.024, 0.014]} />
              <meshStandardMaterial
                color={SIGNAL_ORANGE}
                emissive={SIGNAL_ORANGE}
                emissiveIntensity={1.6}
                toneMapped={false}
              />
            </mesh>
          </group>

          {/* Orthogonal Sliding Front Cutaway Wall */}
          <group ref={frontWallRef} position={[0, 0, 0.6]}>
            <mesh>
              <boxGeometry args={[2.76, 1.12, 0.03]} />
              <meshStandardMaterial
                color="#1E2634"
                metalness={0.65}
                roughness={0.34}
                transparent
                opacity={0.32}
                depthWrite={false}
              />
            </mesh>
          </group>

          {/* Disciplined High-Contrast CAD Cargo Cartons (Single InstancedMesh) */}
          <instancedMesh ref={boxesRef} args={[undefined, undefined, TOTAL_BOXES]}>
            <boxGeometry args={[0.37, 0.29, 0.41]} />
            <meshStandardMaterial metalness={0.28} roughness={0.38} color="#FFFFFF" />
          </instancedMesh>
        </group>

        {/* =============================================================== */}
        {/* STAGE 2: Unobstructed 3-Party Machined Settlement Nodes         */}
        {/* =============================================================== */}
        <group ref={stage2GroupRef} visible={false}>
          {/* 01. Supplier Machined Hex Node */}
          <group position={settlement.supplier}>
            <mesh>
              <cylinderGeometry args={[0.26, 0.28, 0.14, 6]} />
              <meshStandardMaterial
                color="#3A4456"
                metalness={0.78}
                roughness={0.26}
              />
            </mesh>
            <mesh position={[0, 0.09, 0]}>
              <cylinderGeometry args={[0.12, 0.12, 0.03, 6]} />
              <meshStandardMaterial
                color="#CBD5E1"
                metalness={0.85}
                roughness={0.2}
              />
            </mesh>
            <mesh ref={ringLeftRef} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.39, 0.012, 12, 48]} />
              <meshBasicMaterial color="#94A3B8" transparent opacity={0.65} />
            </mesh>
          </group>

          {/* 02. UniWave Escrow Central Precision Hub */}
          <group position={settlement.uniwave}>
            <mesh>
              <octahedronGeometry args={[0.3, 0]} />
              <meshStandardMaterial
                color="#F5F7FA"
                metalness={0.85}
                roughness={0.18}
              />
            </mesh>
            <mesh ref={ringCenterOuterRef} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.52, 0.014, 12, 64]} />
              <meshStandardMaterial
                color={SIGNAL_ORANGE}
                emissive={SIGNAL_ORANGE}
                emissiveIntensity={1.6}
                toneMapped={false}
              />
            </mesh>
            <mesh ref={ringCenterInnerRef}>
              <torusGeometry args={[0.41, 0.009, 10, 48]} />
              <meshBasicMaterial color="#CBD5E1" transparent opacity={0.55} />
            </mesh>
          </group>

          {/* 03. Buyer Machined Hex Node */}
          <group position={settlement.buyer}>
            <mesh>
              <cylinderGeometry args={[0.26, 0.28, 0.14, 6]} />
              <meshStandardMaterial
                color="#3A4456"
                metalness={0.78}
                roughness={0.26}
              />
            </mesh>
            <mesh position={[0, 0.09, 0]}>
              <cylinderGeometry args={[0.12, 0.12, 0.03, 6]} />
              <meshStandardMaterial
                color="#CBD5E1"
                metalness={0.85}
                roughness={0.2}
              />
            </mesh>
            <mesh ref={ringRightRef} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.39, 0.012, 12, 48]} />
              <meshBasicMaterial color="#94A3B8" transparent opacity={0.65} />
            </mesh>
          </group>

          {/* Structural Baseline & Glowing Signal Orange Value-Transfer Arcs */}
          <Line
            points={settlement.baseline}
            color="#64748B"
            lineWidth={1.0}
            transparent
            opacity={0.5}
          />
          <Line
            points={settlement.ptsLeft}
            color={HDR_ORANGE_RGB}
            lineWidth={2.2}
            toneMapped={false}
          />
          <Line
            points={settlement.ptsRight}
            color={HDR_ORANGE_RGB}
            lineWidth={2.2}
            toneMapped={false}
          />
          <Line
            points={settlement.ptsReturn}
            color="#64748B"
            lineWidth={1.1}
            dashed
            dashSize={0.08}
            gapSize={0.05}
            transparent
            opacity={0.55}
          />

          {/* Synchronized Glowing Pulse Particles */}
          <mesh ref={pulse1Ref}>
            <sphereGeometry args={[0.055, 16, 16]} />
            <meshStandardMaterial
              color={SIGNAL_ORANGE}
              emissive={SIGNAL_ORANGE}
              emissiveIntensity={1.75}
              toneMapped={false}
            />
          </mesh>
          <mesh ref={pulse2Ref}>
            <sphereGeometry args={[0.055, 16, 16]} />
            <meshStandardMaterial
              color={SIGNAL_ORANGE}
              emissive={SIGNAL_ORANGE}
              emissiveIntensity={1.75}
              toneMapped={false}
            />
          </mesh>
          <mesh ref={pulse3Ref}>
            <sphereGeometry args={[0.04, 12, 12]} />
            <meshBasicMaterial color="#F5F7FA" />
          </mesh>
        </group>

        {/* =============================================================== */}
        {/* STAGE 3: Precision Global Network Constellation (Right Half)    */}
        {/* =============================================================== */}
        <group ref={stage3GroupRef} visible={false}>
          <group ref={constellationSpinRef}>
            {/* Curved Architectural Horizon Grid */}
            <Line
              points={constellation.horizonInner}
              color="#64748B"
              lineWidth={0.9}
              transparent
              opacity={0.35}
            />
            <Line
              points={constellation.horizonMid}
              color="#64748B"
              lineWidth={0.95}
              transparent
              opacity={0.28}
            />
            <Line
              points={constellation.horizonOuter}
              color="#475569"
              lineWidth={1.0}
              transparent
              opacity={0.42}
            />
            {constellation.spokes.map((pts, idx) => (
              <Line
                key={`spoke-${idx}`}
                points={pts}
                color="#475569"
                lineWidth={0.8}
                transparent
                opacity={0.28}
              />
            ))}

            {/* Central Uniwave Control Tower Nexus */}
            <group position={constellation.nexus}>
              <mesh>
                <octahedronGeometry args={[0.18, 0]} />
                <meshStandardMaterial
                  color="#F5F7FA"
                  metalness={0.85}
                  roughness={0.2}
                />
              </mesh>
              <mesh ref={nexusRingRef} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.32, 0.011, 12, 48]} />
                <meshStandardMaterial
                  color={SIGNAL_ORANGE}
                  emissive={SIGNAL_ORANGE}
                  emissiveIntensity={1.6}
                  toneMapped={false}
                />
              </mesh>
            </group>

            {/* 6 Tier-1 Carrier Gateway Nodes + Glowing Geodesic Paths */}
            {constellation.gateways.map((gw) => (
              <group key={gw.id}>
                <Line
                  points={gw.sampled}
                  color={HDR_ORANGE_SOFT}
                  lineWidth={1.6}
                  transparent
                  opacity={0.85}
                  toneMapped={false}
                />
                <group position={gw.pos}>
                  <mesh>
                    <octahedronGeometry args={[0.075, 0]} />
                    <meshStandardMaterial
                      color="#CBD5E1"
                      metalness={0.8}
                      roughness={0.22}
                    />
                  </mesh>
                  <mesh rotation={[Math.PI / 2, 0, 0]}>
                    <ringGeometry args={[0.11, 0.135, 24]} />
                    <meshStandardMaterial
                      color={SIGNAL_ORANGE}
                      emissive={SIGNAL_ORANGE}
                      emissiveIntensity={1.55}
                      side={THREE.DoubleSide}
                      toneMapped={false}
                    />
                  </mesh>
                </group>
              </group>
            ))}

            {/* Minimalist Vector-Dart Transit Markers Gliding Along Geodesic Arcs */}
            <instancedMesh
              ref={dartsRef}
              args={[undefined, undefined, constellation.gateways.length]}
            >
              <coneGeometry args={[0.032, 0.12, 4]} />
              <meshStandardMaterial
                color={SIGNAL_ORANGE}
                emissive={SIGNAL_ORANGE}
                emissiveIntensity={1.7}
                toneMapped={false}
              />
            </instancedMesh>
          </group>
        </group>
      </group>
    </>
  );
}
