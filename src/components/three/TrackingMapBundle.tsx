"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Line, OrbitControls } from "@react-three/drei";
import worldLandPoints from "@/lib/world-land-points.json";
import { SceneCanvas } from "@/components/three/SceneCanvas";
import { SelectiveBloomPass } from "@/components/three/SelectiveBloomPass";
import type { Route3DPayload } from "@/lib/schemas/v2-tracking";

const GLOBE_RADIUS = 2.05;
const HDR_ORANGE_ARC = new THREE.Color("#FF4D1C").multiplyScalar(1.65);

function latLngToVec3(lat: number, lng: number, radius: number): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
}

function buildGreatCirclePoints(
  a: THREE.Vector3,
  b: THREE.Vector3,
  segments = 48
): THREE.Vector3[] {
  const na = a.clone().normalize();
  const nb = b.clone().normalize();
  const angle = Math.acos(THREE.MathUtils.clamp(na.dot(nb), -1, 1));
  const arcLift = Math.min(0.45, Math.max(0.08, angle * 0.24));

  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    const interp = new THREE.Vector3().copy(na).lerp(nb, t).normalize();
    const elevation = Math.sin(t * Math.PI) * arcLift;
    pts.push(interp.multiplyScalar(GLOBE_RADIUS + 0.02 + elevation));
  }
  return pts;
}

function FresnelRim() {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.BackSide,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uColor: { value: new THREE.Color("#64748B") },
        },
        vertexShader: `
          varying vec3 vNormal;
          varying vec3 vPositionNormal;
          void main() {
            vNormal = normalize(normalMatrix * normal);
            vPositionNormal = normalize((modelViewMatrix * vec4(position, 1.0)).xyz);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform vec3 uColor;
          varying vec3 vNormal;
          varying vec3 vPositionNormal;
          void main() {
            float intensity = pow(0.62 - dot(vNormal, vPositionNormal), 3.4);
            gl_FragColor = vec4(uColor, clamp(intensity * 0.65, 0.0, 0.55));
          }
        `,
      }),
    []
  );

  useEffect(() => {
    return () => material.dispose();
  }, [material]);

  return (
    <mesh material={material} scale={1.06}>
      <sphereGeometry args={[GLOBE_RADIUS, 48, 48]} />
    </mesh>
  );
}

function TrackingGlobeScene({ route3D }: { route3D: Route3DPayload }) {
  const globeGroupRef = useRef<THREE.Group | null>(null);
  const pulseRef = useRef<THREE.Mesh | null>(null);

  // Baked Natural Earth landmass dots
  const landGeometry = useMemo(() => {
    const coords = worldLandPoints as number[];
    const count = Math.floor(coords.length / 2);
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      const lat = coords[i * 2];
      const lng = coords[i * 2 + 1];
      if (lat === undefined || lng === undefined) continue;
      const v = latLngToVec3(lat, lng, GLOBE_RADIUS + 0.012);
      positions[i * 3] = v.x;
      positions[i * 3 + 1] = v.y;
      positions[i * 3 + 2] = v.z;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return geo;
  }, []);

  useEffect(() => {
    return () => landGeometry.dispose();
  }, [landGeometry]);

  // Target globe orientation so route midpoint faces camera cleanly
  const targetRotation = useMemo(() => {
    const focusLat =
      route3D.currentPosition?.lat ??
      route3D.origin?.lat ??
      15.5;
    const focusLng =
      route3D.currentPosition?.lng ??
      route3D.origin?.lng ??
      108.0;

    // Rotate globe around Y and X so (focusLat, focusLng) points toward +Z camera
    const targetY = -((focusLng + 90) * (Math.PI / 180));
    const targetX = THREE.MathUtils.clamp(
      focusLat * (Math.PI / 180) * 0.72,
      -0.85,
      0.85
    );
    return { x: targetX, y: targetY };
  }, [route3D]);

  // Build completed & upcoming legs between consecutive waypoints
  const { completedSegments, remainingSegments, waypointVectors, currentVec } =
    useMemo(() => {
      const wps = route3D.waypoints;
      const wpVecs = wps.map((wp) => ({
        wp,
        pos: latLngToVec3(wp.lat, wp.lng, GLOBE_RADIUS + 0.03),
      }));

      const comp: THREE.Vector3[][] = [];
      const rem: THREE.Vector3[][] = [];

      for (let i = 0; i < wpVecs.length - 1; i += 1) {
        const a = wpVecs[i];
        const b = wpVecs[i + 1];
        if (!a || !b) continue;
        const pts = buildGreatCirclePoints(a.pos, b.pos, 44);
        const legCompleted =
          b.wp.status === "completed" ||
          (a.wp.status === "completed" && b.wp.status === "current");

        if (legCompleted) {
          comp.push(pts);
        } else if (
          route3D.progressPercent > 0 &&
          route3D.progressPercent < 100 &&
          wpVecs.length === 2
        ) {
          const splitIdx = Math.max(
            2,
            Math.min(
              pts.length - 2,
              Math.round((route3D.progressPercent / 100) * (pts.length - 1))
            )
          );
          comp.push(pts.slice(0, splitIdx + 1));
          rem.push(pts.slice(splitIdx));
        } else {
          rem.push(pts);
        }
      }

      const curPos = route3D.currentPosition
        ? latLngToVec3(
            route3D.currentPosition.lat,
            route3D.currentPosition.lng,
            GLOBE_RADIUS + 0.045
          )
        : null;

      return {
        completedSegments: comp,
        remainingSegments: rem,
        waypointVectors: wpVecs,
        currentVec: curPos,
      };
    }, [route3D]);

  useFrame((state, delta) => {
    if (globeGroupRef.current) {
      globeGroupRef.current.rotation.y = THREE.MathUtils.damp(
        globeGroupRef.current.rotation.y,
        targetRotation.y,
        3.2,
        delta
      );
      globeGroupRef.current.rotation.x = THREE.MathUtils.damp(
        globeGroupRef.current.rotation.x,
        targetRotation.x,
        3.2,
        delta
      );
    }

    if (pulseRef.current) {
      const s = 1 + ((Math.sin(state.clock.elapsedTime * 3.6) + 1) * 0.5) * 1.15;
      pulseRef.current.scale.setScalar(s);
    }
  });

  return (
    <>
      <color attach="background" args={["#07090D"]} />
      <ambientLight intensity={0.65} color="#DCE6F5" />
      <directionalLight position={[5, 6, 7]} intensity={1.25} color="#F8FAFC" />
      <directionalLight position={[-6, -3, -5]} intensity={0.4} color="#64748B" />

      <SelectiveBloomPass intensity={0.55} luminanceThreshold={1.08} luminanceSmoothing={0.2} />

      <group ref={globeGroupRef}>
        {/* Matte obsidian sphere */}
        <mesh>
          <sphereGeometry args={[GLOBE_RADIUS, 48, 48]} />
          <meshStandardMaterial
            color="#0B0F17"
            roughness={0.86}
            metalness={0.14}
          />
        </mesh>

        {/* Subtle structural wireframe latitude/longitude sphere */}
        <mesh>
          <sphereGeometry args={[GLOBE_RADIUS + 0.004, 24, 18]} />
          <meshBasicMaterial
            color="#1E293B"
            wireframe
            transparent
            opacity={0.18}
          />
        </mesh>

        {/* Natural Earth baked landmass dots */}
        <points geometry={landGeometry}>
          <pointsMaterial
            color="#94A3B8"
            size={0.028}
            sizeAttenuation
            transparent
            opacity={0.72}
          />
        </points>

        <FresnelRim />

        {/* Completed route arcs (HDR Signal Orange Selective Bloom) */}
        {completedSegments.map((pts, idx) => (
          <Line
            key={`comp-${idx}`}
            points={pts}
            color={HDR_ORANGE_ARC}
            lineWidth={2.5}
            toneMapped={false}
          />
        ))}

        {/* Remaining route arcs (Architectural Graphite Dashed) */}
        {remainingSegments.map((pts, idx) => (
          <Line
            key={`rem-${idx}`}
            points={pts}
            color="#64748B"
            lineWidth={1.5}
            dashed
            dashSize={0.08}
            gapSize={0.05}
          />
        ))}

        {/* Geometric Hub Markers (Zero Drei <Html>) */}
        {waypointVectors.map(({ wp, pos }, idx) => (
          <mesh key={`wp-${idx}`} position={pos}>
            <octahedronGeometry args={[0.048, 0]} />
            <meshBasicMaterial
              color={
                wp.status === "completed" || wp.status === "current"
                  ? "#F5F7FA"
                  : "#64748B"
              }
            />
          </mesh>
        ))}

        {/* Live Shipment Beacon (HDR Emissive Signal Orange) */}
        {currentVec && (
          <group position={currentVec}>
            <mesh>
              <sphereGeometry args={[0.058, 16, 16]} />
              <meshStandardMaterial
                color="#FF4D1C"
                emissive="#FF4D1C"
                emissiveIntensity={1.75}
                toneMapped={false}
              />
            </mesh>
            <mesh ref={pulseRef}>
              <sphereGeometry args={[0.08, 16, 16]} />
              <meshStandardMaterial
                color="#FF4D1C"
                emissive="#FF4D1C"
                emissiveIntensity={1.45}
                transparent
                opacity={0.34}
                depthWrite={false}
                toneMapped={false}
              />
            </mesh>
          </group>
        )}
      </group>

      <OrbitControls
        enablePan={false}
        enableDamping
        dampingFactor={0.08}
        minDistance={3.2}
        maxDistance={7.6}
      />
    </>
  );
}

export default function TrackingMapBundle({
  route3D,
  fallback,
}: {
  route3D: Route3DPayload;
  fallback: React.ReactNode;
}) {
  return (
    <SceneCanvas
      fallback={fallback}
      cameraPosition={[0, 0.25, 5.1]}
      fov={38}
      className="h-full w-full"
    >
      <TrackingGlobeScene route3D={route3D} />
    </SceneCanvas>
  );
}
