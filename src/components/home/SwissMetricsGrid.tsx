"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export interface SwissMetricItem {
  index: string;
  value: string;
  label: string;
  desc: string;
}

function parseNumericMetric(raw: string): {
  kind: "single" | "ratio" | "text";
  targetA: number;
  targetB: number;
  suffix: string;
} {
  const trimmed = raw.trim();
  const ratioMatch = /^(\d+)\/(\d+)$/.exec(trimmed);
  if (ratioMatch) {
    return {
      kind: "ratio",
      targetA: Number(ratioMatch[1]),
      targetB: Number(ratioMatch[2]),
      suffix: "",
    };
  }
  const singleMatch = /^(\d+)(.*)$/.exec(trimmed);
  if (singleMatch) {
    return {
      kind: "single",
      targetA: Number(singleMatch[1]),
      targetB: 0,
      suffix: singleMatch[2] ?? "",
    };
  }
  return { kind: "text", targetA: 0, targetB: 0, suffix: trimmed };
}

function AnimatedMetricValue({
  value,
  active,
}: {
  value: string;
  active: boolean;
}) {
  const [display, setDisplay] = useState(value);
  const animatedRef = useRef(false);

  useEffect(() => {
    if (!active || animatedRef.current) return;

    const parsed = parseNumericMetric(value);
    if (parsed.kind === "text") {
      animatedRef.current = true;
      return;
    }

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      animatedRef.current = true;
      return;
    }

    animatedRef.current = true;
    const durationMs = 900;
    const start = performance.now();
    let rafId = 0;

    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);

      if (parsed.kind === "ratio") {
        const a = Math.max(1, Math.round(parsed.targetA * eased));
        const b = Math.max(1, Math.round(parsed.targetB * eased));
        setDisplay(`${a}/${b}`);
      } else {
        const a = Math.max(1, Math.round(parsed.targetA * eased));
        setDisplay(`${a}${parsed.suffix}`);
      }

      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        setDisplay(value);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [active, value]);

  const isTextMetric = parseNumericMetric(value).kind === "text";

  return (
    <div className="mt-5 flex min-h-[2.75rem] items-end lg:min-h-[3.25rem]">
      <p
        className={cn(
          "whitespace-nowrap font-display font-semibold leading-none tracking-[-0.03em] tabular-nums text-[#F5F7FA]",
          isTextMetric ? "text-2xl sm:text-3xl lg:text-[32px]" : "text-4xl lg:text-5xl"
        )}
      >
        {display}
      </p>
    </div>
  );
}

export function SwissMetricsGrid({ metrics }: { metrics: SwissMetricItem[] }) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={sectionRef}
      className="border-y border-white/[0.08] bg-[#07090D]"
    >
      <div className="mx-auto max-w-7xl">
        <div className="grid grid-cols-1 divide-y divide-white/[0.08] sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
          {metrics.map((item) => (
            <div
              key={item.index}
              className="group flex flex-col justify-start px-6 py-10 transition-colors duration-200 hover:bg-white/[0.015] sm:border-b sm:border-white/[0.08] lg:border-b-0 lg:px-8"
            >
              <span className="font-mono text-[11px] font-medium tracking-[0.18em] text-[#FF4D1C]">
                {item.index}
              </span>
              <AnimatedMetricValue value={item.value} active={inView} />
              <h2 className="mt-4 font-display text-sm font-semibold tracking-tight text-[#F5F7FA]">
                {item.label}
              </h2>
              <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#949BA6]">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
