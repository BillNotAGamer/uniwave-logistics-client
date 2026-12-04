"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useLocale, useTranslations } from "next-intl";
import { ArrowRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { GLOBAL_HUBS, TRADE_CORRIDORS } from "@/lib/corridors";
import {
  useSceneStore,
  type CorridorId,
  type HeroSlideIndex,
} from "@/stores/useSceneStore";
import { cn } from "@/lib/utils";

const HeroCanvasBundle = dynamic(
  () => import("@/components/three/HeroCanvasBundle"),
  {
    ssr: false,
    loading: () => <div className="h-full w-full bg-[#07090D]" />,
  }
);

export function HeroInteractiveSection() {
  const t = useTranslations("home");
  const locale = useLocale();
  const isVi = locale === "vi";

  const activeSlide = useSceneStore((s) => s.activeSlide);
  const setActiveSlide = useSceneStore((s) => s.setActiveSlide);
  const activeCorridor = useSceneStore((s) => s.activeCorridor);
  const setActiveCorridor = useSceneStore((s) => s.setActiveCorridor);

  // Subtle auto-advance through the 3 Hero slides when viewing ALL corridors
  useEffect(() => {
    if (activeCorridor !== "ALL") return;
    const timer = setInterval(() => {
      const current = useSceneStore.getState().activeSlide;
      const next = ((current + 1) % 3) as HeroSlideIndex;
      setActiveSlide(next);
    }, 7000);
    return () => clearInterval(timer);
  }, [activeCorridor, setActiveSlide]);

  const slides: Array<{
    index: HeroSlideIndex;
    code: string;
    label: string;
    eyebrow: string;
    title: string;
    subtitle: string;
  }> = [
    {
      index: 0,
      code: "01",
      label: isVi ? "Giải pháp" : "Solutions",
      eyebrow: t("heroEyebrow"),
      title: t("heroTitle"),
      subtitle: t("heroSubtitle"),
    },
    {
      index: 1,
      code: "02",
      label: isVi ? "Đa phương thức" : "Multimodal",
      eyebrow: isVi ? "HÀNH LANG TRUNG QUỐC & ASEAN" : "CHINA & ASEAN CORRIDORS",
      title: isVi
        ? "Vận chuyển Trọn gói Việt – Trung & Nội Á"
        : "One-Stop Multimodal Freight Across China & ASEAN",
      subtitle: isVi
        ? "Đường bộ xuyên biên giới mỗi ngày, gom hàng LCL/FCL tại Quảng Châu, Thâm Quyến, Thượng Hải kết nối mạng lưới nội địa toàn quốc."
        : "Daily cross-border trucking, weekly LCL/FCL consolidation from Guangzhou, Shenzhen, and Shanghai connected to nationwide Vietnam distribution.",
    },
    {
      index: 2,
      code: "03",
      label: isVi ? "Hải quan & 3 Bên" : "Customs & Escrow",
      eyebrow: isVi ? "THÔNG QUAN & THANH TOÁN 3 BÊN" : "CUSTOMS & 3-PARTY SETTLEMENT",
      title: isVi
        ? "Khai báo Hải quan Điện tử & Thanh toán 3 Bên Minh bạch"
        : "Digital Customs Compliance & Third-Party Settlement",
      subtitle: isVi
        ? "Kiểm soát mã HS, C/O, chứng từ xuất nhập khẩu tại cửa khẩu và hỗ trợ thanh toán an toàn giữa nhà cung cấp và người mua."
        : "Rigorous HS classification, C/O issuance, port clearance, and transparent cross-border settlement between suppliers and buyers.",
    },
  ];

  const currentSlide = slides[activeSlide] ?? slides[0]!;
  const activeCorridorMeta =
    activeCorridor === "ALL"
      ? null
      : TRADE_CORRIDORS.find((c) => c.id === activeCorridor) ?? null;

  const activeDestHub = activeCorridorMeta
    ? GLOBAL_HUBS[activeCorridorMeta.destCode]
    : GLOBAL_HUBS.VNSGN;

  const coordReadout = activeDestHub
    ? `${Math.abs(activeDestHub.lat).toFixed(2)}° ${activeDestHub.lat >= 0 ? "N" : "S"}, ${Math.abs(activeDestHub.lng).toFixed(2)}° ${activeDestHub.lng >= 0 ? "E" : "W"}`
    : "10.76° N, 106.79° E";

  const corridorTabs: Array<{ id: CorridorId; label: string }> = [
    { id: "ALL", label: "ALL" },
    ...TRADE_CORRIDORS.map((c) => ({ id: c.id as CorridorId, label: c.id })),
  ];

  const tabsContainerRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [indicatorStyle, setIndicatorStyle] = useState<{
    left: number;
    width: number;
    ready: boolean;
  }>({ left: 0, width: 0, ready: false });

  useEffect(() => {
    const updateIndicator = () => {
      const container = tabsContainerRef.current;
      const activeBtn = tabRefs.current[activeCorridor];
      if (!container || !activeBtn) return;
      const cRect = container.getBoundingClientRect();
      const bRect = activeBtn.getBoundingClientRect();
      setIndicatorStyle({
        left: bRect.left - cRect.left + 8,
        width: Math.max(12, bRect.width - 16),
        ready: true,
      });
    };
    updateIndicator();
    window.addEventListener("resize", updateIndicator);
    return () => window.removeEventListener("resize", updateIndicator);
  }, [activeCorridor]);

  return (
    <section
      id="hero-corridors-stage"
      data-slot="hero-3d"
      className="relative flex min-h-[calc(100vh-4rem)] flex-col justify-between overflow-hidden bg-[#07090D]"
    >
      {/* Full-Bleed 3D Globe Canvas — Zero Box Borders */}
      <div className="absolute inset-0 z-0">
        <HeroCanvasBundle />
      </div>

      {/* Soft Obsidian Left Vignette so editorial typography breathes cleanly over 3D space */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-r from-[#07090D] via-[#07090D]/78 to-transparent lg:via-[#07090D]/55"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-40 bg-gradient-to-t from-[#07090D] via-[#07090D]/75 to-transparent"
      />

      {/* Foreground Editorial Typography */}
      <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 items-center px-4 pb-10 pt-16 sm:px-6 lg:px-8 lg:pt-20">
        <div className="max-w-xl space-y-7">
          {/* Eyebrow + Live Signal Dot */}
          <div key={`eyebrow-${currentSlide.index}`} className="editorial-mask-reveal flex items-center gap-2.5">
            <span className="h-1.5 w-1.5 rounded-full bg-[#FF4D1C]" />
            <span className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-[#949BA6]">
              {currentSlide.eyebrow}
            </span>
          </div>

          <h1
            key={`title-${currentSlide.index}`}
            className="editorial-mask-reveal font-display text-4xl font-semibold leading-[1.04] tracking-[-0.035em] text-[#F5F7FA] sm:text-5xl lg:text-[56px]"
          >
            {currentSlide.title}
          </h1>

          <p
            key={`sub-${currentSlide.index}`}
            className="editorial-mask-reveal max-w-lg text-base leading-relaxed text-[#949BA6] sm:text-[17px]"
            style={{ animationDelay: "70ms" }}
          >
            {currentSlide.subtitle}
          </p>

          {/* Pure Architectural Monochrome CTAs */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link href="/quote" className="btn-primary px-6 py-3">
              <span>{t("heroPrimaryCta")}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/tracking" className="btn-secondary px-6 py-3">
              <span>{t("heroSecondaryCta")}</span>
            </Link>
          </div>

          {/* Architectural Hairline Step Indicator (01 / 02 / 03) */}
          <div
            role="tablist"
            aria-label="Hero showcase slides"
            className="grid max-w-md grid-cols-3 gap-4 pt-6"
          >
            {slides.map((slide) => {
              const selected = activeSlide === slide.index && activeCorridor === "ALL";
              return (
                <button
                  key={slide.index}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => {
                    setActiveCorridor("ALL");
                    setActiveSlide(slide.index);
                  }}
                  className="group text-left focus:outline-none"
                >
                  <div className="h-[2px] w-full overflow-hidden bg-white/[0.1]">
                    <div
                      className={cn(
                        "h-full transition-all duration-300",
                        selected ? "w-full bg-[#FF4D1C]" : "w-0 bg-white/30 group-hover:w-1/2"
                      )}
                    />
                  </div>
                  <div className="mt-2.5 flex items-baseline gap-2">
                    <span
                      className={cn(
                        "font-mono text-[11px] font-medium tracking-[0.14em]",
                        selected ? "text-[#FF4D1C]" : "text-[#636B78]"
                      )}
                    >
                      {slide.code}
                    </span>
                    <span
                      className={cn(
                        "truncate text-xs font-medium transition-colors",
                        selected
                          ? "text-[#F5F7FA]"
                          : "text-[#636B78] group-hover:text-[#949BA6]"
                      )}
                    >
                      {slide.label}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Anchored Architectural Telemetry HUD Bar — ZERO <Html> Overlap or Clipping */}
      <div className="relative z-10 border-t border-white/[0.08] bg-[#07090D]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:pl-8 lg:pr-44">
          {/* Corridor Selector Tabs with Smooth Sliding Signal Orange Indicator */}
          <div
            ref={tabsContainerRef}
            className="relative flex flex-wrap items-center gap-1 sm:gap-2"
          >
            {corridorTabs.map((tab) => {
              const active = activeCorridor === tab.id;
              return (
                <button
                  key={tab.id}
                  ref={(el) => {
                    tabRefs.current[tab.id] = el;
                  }}
                  type="button"
                  onClick={() => setActiveCorridor(tab.id)}
                  className={cn(
                    "relative px-2.5 py-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.16em] transition-colors duration-200",
                    active
                      ? "text-[#F5F7FA]"
                      : "text-[#636B78] hover:text-[#949BA6]"
                  )}
                >
                  {tab.label}
                  {!indicatorStyle.ready && active && (
                    <span className="absolute bottom-0 left-2 right-2 h-[2px] bg-[#FF4D1C]" />
                  )}
                </button>
              );
            })}
            {indicatorStyle.ready && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 h-[2px] bg-[#FF4D1C] transition-all duration-300 ease-out"
                style={{
                  left: `${indicatorStyle.left}px`,
                  width: `${indicatorStyle.width}px`,
                }}
              />
            )}
          </div>

          {/* Live Route Telemetry & Coordinates */}
          <div className="flex flex-wrap items-center gap-x-6 gap-y-1.5 text-xs">
            <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#FF4D1C]" />
              <span className="text-[#F5F7FA]">
                {activeCorridorMeta
                  ? `${activeCorridorMeta.originCode} → ${activeCorridorMeta.destCode}`
                  : "VNSGN / VNHPH"}
              </span>
              <span className="text-[#636B78]">·</span>
              <span className="text-[#636B78]">{coordReadout}</span>
            </div>

            <div className="text-xs text-[#949BA6]">
              {activeCorridorMeta
                ? isVi
                  ? activeCorridorMeta.transitVi
                  : activeCorridorMeta.transitEn
                : isVi
                  ? "5 hành lang toàn cầu · Giám sát 24/7"
                  : "5 Global Corridors · 24/7 Control Tower"}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
