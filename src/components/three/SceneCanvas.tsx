"use client";

import React, { Component, useEffect, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import { useSceneStore } from "@/stores/useSceneStore";
import { cn } from "@/lib/utils";

function detectWebGLSupport(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    const gl =
      canvas.getContext("webgl2") ||
      canvas.getContext("webgl") ||
      canvas.getContext("experimental-webgl");
    return Boolean(gl);
  } catch {
    return false;
  }
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class WebGLErrorBoundary extends Component<
  { children: React.ReactNode; fallback: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode; fallback: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

interface SceneCanvasProps {
  children: React.ReactNode;
  fallback: React.ReactNode;
  className?: string;
  cameraPosition?: [number, number, number];
  fov?: number;
}

export function SceneCanvas({
  children,
  fallback,
  className,
  cameraPosition = [0, 0.25, 5.4],
  fov = 42,
}: SceneCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const cleanupListenersRef = useRef<(() => void) | null>(null);
  const [webglReady, setWebglReady] = useState<boolean | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [inView, setInView] = useState(true);
  const [dpr, setDpr] = useState<number>(1.35);
  const setGpuTier = useSceneStore((s) => s.setGpuTier);

  useEffect(() => {
    const supported = detectWebGLSupport();
    setWebglReady(supported);
    const isSmallViewport =
      typeof window !== "undefined" && window.innerWidth < 768;
    if (isSmallViewport) {
      setDpr(1);
      setGpuTier("medium");
    }
  }, [setGpuTier]);

  // Pause frameloop completely when viewport scrolls off-screen
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setInView(entry.isIntersecting);
        }
      },
      { rootMargin: "150px 0px" }
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      cleanupListenersRef.current?.();
      cleanupListenersRef.current = null;
    };
  }, []);

  if (webglReady === null) {
    return <div className={cn("h-full w-full", className)}>{fallback}</div>;
  }

  if (!webglReady || contextLost) {
    return <div className={cn("h-full w-full", className)}>{fallback}</div>;
  }

  return (
    <div ref={containerRef} className={cn("relative h-full w-full", className)}>
      <WebGLErrorBoundary fallback={fallback}>
        <Canvas
          dpr={dpr}
          frameloop={inView ? "always" : "never"}
          camera={{ position: cameraPosition, fov, near: 0.1, far: 100 }}
          gl={{
            antialias: true,
            alpha: true,
            powerPreference: "high-performance",
          }}
          onCreated={({ gl }) => {
            const canvas = gl.domElement;
            const handleLost = (e: Event) => {
              e.preventDefault();
              setContextLost(true);
            };
            const handleRestored = () => {
              setContextLost(false);
            };
            canvas.addEventListener("webglcontextlost", handleLost, false);
            canvas.addEventListener("webglcontextrestored", handleRestored, false);
            cleanupListenersRef.current?.();
            cleanupListenersRef.current = () => {
              canvas.removeEventListener("webglcontextlost", handleLost, false);
              canvas.removeEventListener("webglcontextrestored", handleRestored, false);
            };
          }}
        >
          <PerformanceMonitor
            onIncline={() => {
              setDpr((prev) => Math.min(1.75, Number((prev + 0.15).toFixed(2))));
              setGpuTier("high");
            }}
            onDecline={() => {
              setDpr(1);
              setGpuTier("low");
            }}
          />
          {children}
        </Canvas>
      </WebGLErrorBoundary>
    </div>
  );
}
