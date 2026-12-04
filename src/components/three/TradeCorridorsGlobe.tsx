"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { Line } from "@react-three/drei";
import worldLandPoints from "@/lib/world-land-points.json";
import {
  GLOBAL_HUBS,
  TRADE_CORRIDORS,
  latLngToVector3Tuple,
} from "@/lib/corridors";
import { useSceneStore, type CorridorId } from "@/stores/useSceneStore";
import { SelectiveBloomPass } from "./SelectiveBloomPass";

const GLOBE_RADIUS = 1.92;
const STREAKS_PER_ARC = 2;
const SIGNAL_ORANGE = "#FF4D1C";
const INACTIVE_GRAPHITE = "#525B6B";
const INACTIVE_GRAPHITE_COLOR = new THREE.Color(INACTIVE_GRAPHITE);
// HDR-boosted Signal Orange (>1.08 luminance) for selective bloom with toneMapped={false}
const BLOOM_ORANGE_COLOR = new THREE.Color(SIGNAL_ORANGE).multiplyScalar(1.65);
const BLOOM_ORANGE_SOFT = new THREE.Color(SIGNAL_ORANGE).multiplyScalar(1.25);

const FRESNEL_VERTEX = `
  varying vec3 vNormal;
  varying vec3 vViewPosition;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPosition = -mvPos.xyz;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const FRESNEL_FRAGMENT = `
  uniform vec3 uRimColor;
  varying vec3 vNormal;
  varying vec3 vViewPosition;
  void main() {
    vec3 viewDir = normalize(vViewPosition);
    float fresnel = pow(1.0 - max(dot(vNormal, viewDir), 0.0), 3.4);
    gl_FragColor = vec4(uRimColor, fresnel * 0.42);
  }
`;

function buildArc(
  originLat: number,
  originLng: number,
  destLat: number,
  destLng: number,
  liftBoost: number
): { curve: THREE.CatmullRomCurve3; sampled: [number, number, number][] } {
  const start = new THREE.Vector3(
    ...latLngToVector3Tuple(originLat, originLng, GLOBE_RADIUS)
  );
  const end = new THREE.Vector3(
    ...latLngToVector3Tuple(destLat, destLng, GLOBE_RADIUS)
  );

  const chordDist = start.distanceTo(end);
  const peakRadius = GLOBE_RADIUS + Math.min(0.88, chordDist * 0.27) + liftBoost;

  const q1 = start.clone().lerp(end, 0.25).normalize().multiplyScalar(
    GLOBE_RADIUS + (peakRadius - GLOBE_RADIUS) * 0.72
  );
  const mid = start.clone().lerp(end, 0.5).normalize().multiplyScalar(peakRadius);
  const q3 = start.clone().lerp(end, 0.75).normalize().multiplyScalar(
    GLOBE_RADIUS + (peakRadius - GLOBE_RADIUS) * 0.72
  );

  const curve = new THREE.CatmullRomCurve3([start, q1, mid, q3, end]);
  const sampled = curve
    .getPoints(56)
    .map((pt) => [pt.x, pt.y, pt.z] as [number, number, number]);

  return { curve, sampled };
}

/**
 * Full-bleed Architectural 3D Globe powered by real Natural Earth land points.
 * ZERO Drei <Html> overlays — all telemetry lives cleanly in the DOM HUD bar.
 */
export function TradeCorridorsGlobe() {
  const stageOffsetRef = useRef<THREE.Group | null>(null);
  const globeGroupRef = useRef<THREE.Group | null>(null);
  const scannerRingRef = useRef<THREE.Mesh | null>(null);
  const streaksRef = useRef<THREE.InstancedMesh | null>(null);
  const pulseRingsRef = useRef<THREE.Group | null>(null);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const tangentVec = useMemo(() => new THREE.Vector3(), []);
  const upVec = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  const quatHelper = useMemo(() => new THREE.Quaternion(), []);
  const colorHelper = useMemo(() => new THREE.Color(), []);

  const viewportWidth = useThree((s) => s.viewport.width);
  const activeSlide = useSceneStore((s) => s.activeSlide);
  const activeCorridor = useSceneStore((s) => s.activeCorridor);
  const setActiveCorridor = useSceneStore((s) => s.setActiveCorridor);

  // Build real-world dot-matrix geometry & APAC-weighted silver vertex colors
  const { landPositions, landColors } = useMemo(() => {
    const raw = worldLandPoints as number[];
    const count = Math.floor(raw.length / 2);
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    const mutedSilver = new THREE.Color("#7E8899");
    const brightApac = new THREE.Color("#D5DCE6");
    const scratch = new THREE.Color();

    for (let i = 0; i < count; i++) {
      const lat = raw[i * 2] ?? 0;
      const lng = raw[i * 2 + 1] ?? 0;
      const [x, y, z] = latLngToVector3Tuple(lat, lng, GLOBE_RADIUS + 0.008);
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;

      // Subtle luminosity lift across Vietnam / East & Southeast Asia hubs
      const inApac = lat >= -12 && lat <= 42 && lng >= 94 && lng <= 135;
      scratch.copy(inApac ? brightApac : mutedSilver);
      colors[i * 3] = scratch.r;
      colors[i * 3 + 1] = scratch.g;
      colors[i * 3 + 2] = scratch.b;
    }

    return { landPositions: positions, landColors: colors };
  }, []);

  // Razor-thin silver-graphite Fresnel shader material
  const fresnelMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uRimColor: { value: new THREE.Color("#3A4354") },
        },
        vertexShader: FRESNEL_VERTEX,
        fragmentShader: FRESNEL_FRAGMENT,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    []
  );

  useEffect(() => {
    return () => {
      fresnelMaterial.dispose();
    };
  }, [fresnelMaterial]);

  // Precompute 5 geodesic corridor curves
  const corridorArcs = useMemo(() => {
    return TRADE_CORRIDORS.map((corridor, idx) => {
      const origin = GLOBAL_HUBS[corridor.originCode] ?? GLOBAL_HUBS.VNSGN!;
      const dest = GLOBAL_HUBS[corridor.destCode] ?? GLOBAL_HUBS.CNGZG!;
      const { curve, sampled } = buildArc(
        origin.lat,
        origin.lng,
        dest.lat,
        dest.lng,
        idx === 0 ? 0.08 : 0.03
      );
      return { corridor, curve, sampled };
    });
  }, []);

  // Surface-aligned hub nodes with tangent orientations for concentric pulse rings
  const hubNodes = useMemo(() => {
    return Object.values(GLOBAL_HUBS).map((hub) => {
      const posArr = latLngToVector3Tuple(hub.lat, hub.lng, GLOBE_RADIUS + 0.015);
      const normal = new THREE.Vector3(...posArr).normalize();
      const q = new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(0, 0, 1),
        normal
      );
      return { hub, position: posArr, quaternion: q };
    });
  }, []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.getElapsedTime();

    // Offset globe cleanly to the right on wide viewports; centered & lowered slightly on narrow mobile
    if (stageOffsetRef.current) {
      const targetX = viewportWidth >= 5.2 ? 1.42 : 0.0;
      const targetY = viewportWidth >= 5.2 ? 0.05 : -0.35;
      stageOffsetRef.current.position.x = THREE.MathUtils.damp(
        stageOffsetRef.current.position.x,
        targetX,
        4,
        dt
      );
      stageOffsetRef.current.position.y = THREE.MathUtils.damp(
        stageOffsetRef.current.position.y,
        targetY,
        4,
        dt
      );
    }

    // Damped globe rotation synced to activeCorridor & activeSlide
    if (globeGroupRef.current) {
      let targetRotX = 0.24;
      let targetRotY = -3.56 + Math.sin(t * 0.16) * 0.12;
      let targetScale = 1.0;

      if (activeCorridor !== "ALL") {
        const meta = TRADE_CORRIDORS.find((c) => c.id === activeCorridor);
        if (meta) {
          targetRotX = meta.focusRotation[0];
          targetRotY = meta.focusRotation[1] + Math.sin(t * 0.25) * 0.035;
          targetScale = 1.08;
        }
      } else if (activeSlide === 1) {
        targetRotX = 0.26;
        targetRotY = -3.54 + Math.sin(t * 0.2) * 0.06;
        targetScale = 1.12;
      } else if (activeSlide === 2) {
        targetRotX = 0.28;
        targetRotY = -3.48 + Math.sin(t * 0.28) * 0.05;
        targetScale = 1.09;
      }

      globeGroupRef.current.rotation.x = THREE.MathUtils.damp(
        globeGroupRef.current.rotation.x,
        targetRotX,
        3.4,
        dt
      );
      globeGroupRef.current.rotation.y = THREE.MathUtils.damp(
        globeGroupRef.current.rotation.y,
        targetRotY,
        3.4,
        dt
      );
      const nextScale = THREE.MathUtils.damp(
        globeGroupRef.current.scale.x,
        targetScale,
        3.4,
        dt
      );
      globeGroupRef.current.scale.setScalar(nextScale);
    }

    // Slide 2 razor-thin customs compliance sweep ring
    if (scannerRingRef.current) {
      const scannerActive = activeSlide === 2;
      const mat = scannerRingRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = THREE.MathUtils.damp(mat.opacity, scannerActive ? 0.45 : 0.0, 4, dt);
      scannerRingRef.current.position.y = Math.sin(t * 1.15) * (GLOBE_RADIUS * 0.74);
      const rScale = Math.sqrt(
        Math.max(0.2, 1 - (scannerRingRef.current.position.y / GLOBE_RADIUS) ** 2)
      );
      scannerRingRef.current.scale.set(rScale, rScale, 1);
    }

    // Pulse concentric beacon rings gently at active origin & destination hubs
    if (pulseRingsRef.current) {
      const pulse = 1 + ((t * 0.85) % 1) * 1.35;
      pulseRingsRef.current.children.forEach((child) => {
        child.scale.setScalar(pulse);
      });
    }

    // Fine tangent-aligned Signal Orange light streaks travelling along geodesic arcs
    if (streaksRef.current) {
      let instanceIdx = 0;
      for (let arcIdx = 0; arcIdx < corridorArcs.length; arcIdx++) {
        const item = corridorArcs[arcIdx]!;
        const isActive =
          activeCorridor === "ALL" || activeCorridor === item.corridor.id;

        colorHelper.copy(isActive ? BLOOM_ORANGE_COLOR : INACTIVE_GRAPHITE_COLOR);

        for (let s = 0; s < STREAKS_PER_ARC; s++) {
          const speed = isActive ? 0.19 : 0.08;
          const u = (t * speed + s / STREAKS_PER_ARC + arcIdx * 0.17) % 1;
          const pos = item.curve.getPointAt(u);
          item.curve.getTangentAt(u, tangentVec).normalize();
          quatHelper.setFromUnitVectors(upVec, tangentVec);

          dummy.position.copy(pos);
          dummy.quaternion.copy(quatHelper);
          dummy.scale.set(
            isActive ? 1.0 : 0.45,
            isActive ? 1.35 : 0.6,
            isActive ? 1.0 : 0.45
          );
          dummy.updateMatrix();
          streaksRef.current.setMatrixAt(instanceIdx, dummy.matrix);
          streaksRef.current.setColorAt(instanceIdx, colorHelper);
          instanceIdx++;
        }
      }
      streaksRef.current.instanceMatrix.needsUpdate = true;
      if (streaksRef.current.instanceColor) {
        streaksRef.current.instanceColor.needsUpdate = true;
      }
    }
  });

  const handlePinClick = (hubCode: string) => {
    const match = TRADE_CORRIDORS.find(
      (c) => c.originCode === hubCode || c.destCode === hubCode
    );
    const nextId: CorridorId = match ? match.id : "ALL";
    setActiveCorridor(nextId);
  };

  return (
    <>
      <color attach="background" args={["#07090D"]} />
      <ambientLight intensity={0.45} />
      <directionalLight position={[6, 5, 6]} intensity={0.95} color="#F5F7FA" />
      <directionalLight position={[-5, -3, 2]} intensity={0.38} color="#7A8699" />

      <SelectiveBloomPass intensity={0.55} luminanceThreshold={1.08} luminanceSmoothing={0.2} />

      <group ref={stageOffsetRef} position={[1.42, 0.05, 0]}>
        <group ref={globeGroupRef} rotation={[0.24, -3.56, 0]}>
          {/* Deep Matte Obsidian Core Sphere */}
          <mesh>
            <sphereGeometry args={[GLOBE_RADIUS, 64, 64]} />
            <meshStandardMaterial
              color="#0A0D14"
              roughness={0.94}
              metalness={0.08}
            />
          </mesh>

          {/* Subtle Silver-Graphite Fresnel Rim Shader */}
          <mesh material={fresnelMaterial}>
            <sphereGeometry args={[GLOBE_RADIUS + 0.025, 64, 64]} />
          </mesh>

          {/* Ultra-Thin Latitude / Longitude Graticule */}
          <mesh>
            <sphereGeometry args={[GLOBE_RADIUS + 0.004, 32, 18]} />
            <meshBasicMaterial
              color="#949BA6"
              wireframe
              transparent
              opacity={0.05}
            />
          </mesh>

          {/* Real World Geography Dot-Matrix Landmasses */}
          <points>
            <bufferGeometry>
              <bufferAttribute
                attach="attributes-position"
                args={[landPositions, 3]}
              />
              <bufferAttribute
                attach="attributes-color"
                args={[landColors, 3]}
              />
            </bufferGeometry>
            <pointsMaterial
              vertexColors
              size={0.024}
              sizeAttenuation
              transparent
              opacity={0.92}
            />
          </points>

          {/* Slide 2 Subtle Signal Orange Scanner Ring */}
          <mesh ref={scannerRingRef} rotation={[Math.PI / 2, 0, 0]}>
            <ringGeometry args={[GLOBE_RADIUS + 0.03, GLOBE_RADIUS + 0.055, 96]} />
            <meshBasicMaterial
              color={BLOOM_ORANGE_COLOR}
              side={THREE.DoubleSide}
              transparent
              opacity={0}
              toneMapped={false}
            />
          </mesh>

          {/* Razor-Thin Geodesic Trade Corridor Arcs */}
          {corridorArcs.map(({ corridor, sampled }) => {
            const isHighlighted =
              activeCorridor === "ALL" || activeCorridor === corridor.id;
            const isExplicitFocus = activeCorridor === corridor.id;
            return (
              <Line
                key={corridor.id}
                points={sampled}
                color={
                  isExplicitFocus
                    ? BLOOM_ORANGE_COLOR
                    : isHighlighted
                      ? BLOOM_ORANGE_SOFT
                      : INACTIVE_GRAPHITE
                }
                lineWidth={isExplicitFocus ? 2.2 : isHighlighted ? 1.4 : 0.8}
                transparent
                opacity={isExplicitFocus ? 0.96 : isHighlighted ? 0.68 : 0.22}
                toneMapped={false}
              />
            );
          })}

          {/* Fine Tangent-Aligned Travelling Signal Orange Light Streaks */}
          <instancedMesh
            ref={streaksRef}
            args={[undefined, undefined, TRADE_CORRIDORS.length * STREAKS_PER_ARC]}
          >
            <capsuleGeometry args={[0.01, 0.12, 4, 8]} />
            <meshBasicMaterial toneMapped={false} />
          </instancedMesh>

          {/* Hub Beacons & Concentric Surface Rings */}
          {hubNodes.map(({ hub, position, quaternion }) => {
            const isFocusedHub =
              hub.code === "VNSGN" ||
              (activeCorridor !== "ALL" &&
                TRADE_CORRIDORS.some(
                  (c) =>
                    c.id === activeCorridor &&
                    (c.originCode === hub.code || c.destCode === hub.code)
                ));
            return (
              <group key={hub.code} position={position} quaternion={quaternion}>
                <mesh
                  onClick={(e) => {
                    e.stopPropagation();
                    handlePinClick(hub.code);
                  }}
                >
                  <circleGeometry args={[hub.isVietnam ? 0.028 : 0.02, 20]} />
                  {isFocusedHub ? (
                    <meshStandardMaterial
                      color={SIGNAL_ORANGE}
                      emissive={SIGNAL_ORANGE}
                      emissiveIntensity={1.65}
                      side={THREE.DoubleSide}
                      toneMapped={false}
                    />
                  ) : (
                    <meshBasicMaterial
                      color="#949BA6"
                      side={THREE.DoubleSide}
                    />
                  )}
                </mesh>
                {isFocusedHub && (
                  <mesh position={[0, 0, 0.002]}>
                    <ringGeometry args={[0.042, 0.052, 28]} />
                    <meshBasicMaterial
                      color={BLOOM_ORANGE_COLOR}
                      side={THREE.DoubleSide}
                      transparent
                      opacity={0.78}
                      toneMapped={false}
                    />
                  </mesh>
                )}
              </group>
            );
          })}

          {/* Animated Outer Concentric Pulse Rings at Active Hubs */}
          <group ref={pulseRingsRef}>
            {hubNodes
              .filter(
                ({ hub }) =>
                  hub.code === "VNSGN" ||
                  (activeCorridor !== "ALL" &&
                    TRADE_CORRIDORS.some(
                      (c) =>
                        c.id === activeCorridor &&
                        (c.originCode === hub.code || c.destCode === hub.code)
                    ))
              )
              .map(({ hub, position, quaternion }) => (
                <group
                  key={`pulse-${hub.code}`}
                  position={position}
                  quaternion={quaternion}
                >
                  <mesh position={[0, 0, 0.003]}>
                    <ringGeometry args={[0.048, 0.055, 28]} />
                    <meshBasicMaterial
                      color={SIGNAL_ORANGE}
                      side={THREE.DoubleSide}
                      transparent
                      opacity={0.35}
                    />
                  </mesh>
                </group>
              ))}
          </group>
        </group>
      </group>
    </>
  );
}
