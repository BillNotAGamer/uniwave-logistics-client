"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface EditorialRevealProps {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
}

/**
 * Hydration-safe clip-path upward mask reveal for architectural headings.
 * Respects `prefers-reduced-motion` and never leaves content invisible on SSR.
 */
export function EditorialReveal({
  children,
  className,
  delayMs = 0,
}: EditorialRevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced || typeof IntersectionObserver === "undefined") {
      setRevealed(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setRevealed(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15, rootMargin: "0px 0px -40px 0px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={revealed && delayMs > 0 ? { animationDelay: `${delayMs}ms` } : undefined}
      className={cn(
        revealed ? "editorial-mask-reveal" : "opacity-100",
        className
      )}
    >
      {children}
    </div>
  );
}
