"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useLocale } from "next-intl";
import { ArrowRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { scrollProgressRef } from "@/stores/useSceneStore";
import { cn } from "@/lib/utils";

const ScrollCanvasBundle = dynamic(
  () => import("@/components/three/ScrollCanvasBundle"),
  {
    ssr: false,
    loading: () => <div className="h-full w-full bg-[#07090D]" />,
  }
);

const CARRIER_NAMES = [
  "Vietnam Airlines",
  "DHL",
  "FedEx",
  "Maersk",
  "OOCL",
  "SF Express",
];

export function SupplyChainScrollytellingSection() {
  const locale = useLocale();
  const isVi = locale === "vi";
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [activeStage, setActiveStage] = useState<0 | 1 | 2>(0);

  // Scoped Lenis smooth scroll + GSAP ScrollTrigger strictly inside Homepage Scrollytelling
  useEffect(() => {
    const container = trackRef.current;
    if (!container) return;

    let rafId = 0;
    let cleanupScrollTrigger: (() => void) | null = null;
    let lenisDestroy: (() => void) | null = null;
    let mounted = true;

    async function setupScrollPipeline() {
      const [{ default: gsap }, { ScrollTrigger }, { default: Lenis }] =
        await Promise.all([
          import("gsap"),
          import("gsap/ScrollTrigger"),
          import("lenis"),
        ]);

      if (!mounted || !trackRef.current) return;

      gsap.registerPlugin(ScrollTrigger);

      const lenis = new Lenis({
        duration: 1.05,
        smoothWheel: true,
        touchMultiplier: 1.4,
      });

      lenis.on("scroll", ScrollTrigger.update);

      const tick = (time: number) => {
        lenis.raf(time);
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
      lenisDestroy = () => {
        cancelAnimationFrame(rafId);
        lenis.destroy();
      };

      const st = ScrollTrigger.create({
        trigger: trackRef.current,
        start: "top top",
        end: "bottom bottom",
        scrub: true,
        onUpdate: (self) => {
          // Transient write -> ZERO React re-renders per scroll pixel
          scrollProgressRef.current = self.progress;
          const nextStage: 0 | 1 | 2 =
            self.progress < 0.33 ? 0 : self.progress < 0.66 ? 1 : 2;
          setActiveStage((prev) => (prev === nextStage ? prev : nextStage));
        },
      });

      cleanupScrollTrigger = () => {
        st.kill();
      };
    }

    void setupScrollPipeline();

    return () => {
      mounted = false;
      cleanupScrollTrigger?.();
      lenisDestroy?.();
    };
  }, []);

  const stages = [
    {
      index: 0 as const,
      code: "01",
      eyebrow: isVi ? "GOM HÀNG LCL/FCL & NỘI ĐỊA" : "SMART LCL / FCL CONSOLIDATION",
      title: isVi
        ? "Đóng hàng Tiêu chuẩn ISO — Tối ưu Không gian Container"
        : "Precision Container Consolidation — China–Vietnam & Domestic",
      desc: isVi
        ? "Gom hàng LCL/FCL từ Quảng Châu, Thâm Quyến, Thượng Hải kết hợp đội xe nội địa đa tải trọng (500kg – 2 tấn), tối ưu hệ số lấp đầy CBM và bảo vệ hàng hóa."
        : "Multi-supplier LCL/FCL consolidation from Guangzhou, Shenzhen, and Shanghai paired with nationwide Vietnam fleets engineered for maximum CBM density.",
      specs: isVi
        ? [
            "Gom hàng đa nhà cung cấp tại kho đầu nguồn Trung Quốc",
            "Giao hàng nội địa nhanh 24–72h kèm vận đơn điện tử",
            "Định danh mã vạch/QR và kiểm kê niêm phong minh bạch",
          ]
        : [
            "Origin hub consolidation across Guangzhou & Shenzhen",
            "24–72h nationwide Vietnam delivery with digital POD",
            "Barcode/QR cargo verification & shockproof handling",
          ],
      ctaHref: "/services/domestic",
      ctaLabel: isVi ? "Khám phá Vận tải Nội địa" : "Explore Domestic & Consolidation",
    },
    {
      index: 1 as const,
      code: "02",
      eyebrow: isVi ? "THANH TOÁN 3 BÊN & GIÁ MINH BẠCH" : "THIRD-PARTY ESCROW & TRANSPARENCY",
      title: isVi
        ? "Thanh toán 3 Bên An toàn & Biểu giá Không Phí Ẩn"
        : "Third-Party Settlement & Itemized Cost Transparency",
      desc: isVi
        ? "Kết nối trơn tru giữa Nhà cung cấp, Uniwave Escrow và Doanh nghiệp mua hàng với chứng từ đối soát rõ ràng, không phát sinh phụ phí ẩn."
        : "Streamlined settlement bridging Supplier, Uniwave Escrow, and Buyer — backed by itemized landed-cost tariffs and audit-ready customs documentation.",
      specs: isVi
        ? [
            "Thanh toán hộ 3 bên nhanh chóng, minh bạch tỷ giá",
            "Bóc tách rõ cước vận tải, phí cảng và thuế hải quan",
            "Theo dõi mốc vận đơn trực tuyến 24/7 theo thời gian thực",
          ]
        : [
            "Verified 3-party supplier settlement with audit trails",
            "Itemized freight, THC, and customs tariff clarity",
            "24/7 real-time shipment telemetry and exception alerts",
          ],
      ctaHref: "/quote",
      ctaLabel: isVi ? "Ước tính Cước phí Ngay" : "Calculate Transparent Quote",
    },
    {
      index: 2 as const,
      code: "03",
      eyebrow: isVi ? "MẠNG LƯỚI HÃNG VẬN CHUYỂN HẠNG 1" : "GLOBAL CARRIER SYNCHRONIZATION",
      title: isVi
        ? "Kết nối Đường biển & Hàng không Toàn cầu"
        : "Ocean & Air Linehaul Backed by Tier-1 Carriers",
      desc: isVi
        ? "Bảo vệ chỗ tàu và tải bay ổn định sang ASEAN, Châu Âu, Hoa Kỳ và Úc thông qua mạng lưới đối tác chiến lược toàn cầu."
        : "Protected container allocations and priority air uplift across ASEAN, Europe, the USA, and Australia through direct Tier-1 carrier contracts.",
      specs: isVi
        ? [
            "60+ cảng cửa ngõ quốc tế · Tỷ lệ đúng hạn 98%",
            "Thành viên chính thức Hiệp hội VLA & FIATA",
            "Đội ngũ điều hành chuyên trách xử lý ngoại lệ 24/7",
          ]
        : [
            "60+ international gateway ports · 98% milestone reliability",
            "Official VLA & FIATA accredited freight forwarder",
            "Dedicated control tower coordination across every lane",
          ],
      ctaHref: "/services/international",
      ctaLabel: isVi ? "Khám phá Tuyến Quốc tế" : "Explore Global Freight Lanes",
    },
  ];

  const currentStage = stages[activeStage] ?? stages[0]!;

  return (
    <section
      ref={trackRef}
      data-slot="scrollytelling-3d"
      className="relative h-[350vh] border-b border-white/[0.08] bg-[#07090D]"
    >
      {/* Full-Bleed Sticky Stage seamlessly merged into #07090D — ZERO box border */}
      <div className="sticky top-0 flex h-screen flex-col justify-between overflow-hidden pt-16">
        {/* Full-Bleed 3D CAD Canvas */}
        <div className="absolute inset-0 z-0">
          <ScrollCanvasBundle />
        </div>

        {/* Left Obsidian Editorial Vignette */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-r from-[#07090D] via-[#07090D]/82 to-transparent lg:via-[#07090D]/55"
        />

        {/* Editorial Narrative Content (Left Half) */}
        <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 items-center px-4 sm:px-6 lg:px-8">
          <div className="max-w-lg space-y-6">
            {/* Hairline Stage Progress Track */}
            <div className="flex items-center gap-3">
              {stages.map((st) => (
                <div
                  key={st.index}
                  className="h-[2px] flex-1 overflow-hidden bg-white/[0.1]"
                >
                  <div
                    className={cn(
                      "h-full transition-all duration-300",
                      activeStage === st.index
                        ? "w-full bg-[#FF4D1C]"
                        : activeStage > st.index
                          ? "w-full bg-[#F5F7FA]/45"
                          : "w-0"
                    )}
                  />
                </div>
              ))}
              <span className="font-mono text-[11px] font-medium tracking-[0.18em] text-[#636B78]">
                {currentStage.code} / 03
              </span>
            </div>

            <div
              key={`st-eye-${currentStage.index}`}
              className="editorial-mask-reveal flex items-center gap-2"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#FF4D1C]" />
              <span className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-[#949BA6]">
                {currentStage.eyebrow}
              </span>
            </div>

            <h2
              key={`st-title-${currentStage.index}`}
              className="editorial-mask-reveal font-display text-3xl font-semibold leading-[1.06] tracking-[-0.035em] text-[#F5F7FA] sm:text-4xl"
            >
              {currentStage.title}
            </h2>

            <p
              key={`st-desc-${currentStage.index}`}
              className="editorial-mask-reveal text-sm leading-relaxed text-[#949BA6] sm:text-base"
              style={{ animationDelay: "60ms" }}
            >
              {currentStage.desc}
            </p>

            <ul className="space-y-2.5 border-t border-white/[0.08] pt-5 text-xs text-[#F5F7FA]/90 sm:text-sm">
              {currentStage.specs.map((spec) => (
                <li key={spec} className="flex items-start gap-3">
                  <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#FF4D1C]" />
                  <span>{spec}</span>
                </li>
              ))}
            </ul>

            <div className="pt-2">
              <Link href={currentStage.ctaHref} className="btn-primary">
                <span>{currentStage.ctaLabel}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>

        {/* Bottom DOM Telemetry Bar strictly keyed to activeStage — ZERO cross-stage label leakage */}
        <div className="relative z-10 border-t border-white/[0.08] bg-[#07090D]/85 backdrop-blur-md">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:pl-8 lg:pr-44">
            {activeStage === 0 && (
              <>
                <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#F5F7FA]">
                  ISO 40HC · 12.03M × 2.35M × 2.69M · 67.7 CBM
                </span>
                <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#636B78]">
                  {isVi ? "CUỘN XUỐNG ĐỂ CHUYỂN GIAI ĐOẠN" : "SCROLL TO ADVANCE PIPELINE"}
                </span>
              </>
            )}

            {activeStage === 1 && (
              <>
                <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] uppercase tracking-[0.16em]">
                  <span className="text-[#949BA6]">
                    {isVi ? "01. NHÀ CUNG CẤP" : "01. SUPPLIER"}
                  </span>
                  <span className="text-[#FF4D1C]">──</span>
                  <span className="text-[#F5F7FA]">02. UNIWAVE ESCROW</span>
                  <span className="text-[#FF4D1C]">──</span>
                  <span className="text-[#949BA6]">
                    {isVi ? "03. DOANH NGHIỆP MUA" : "03. BUYER"}
                  </span>
                </div>
                <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#636B78]">
                  {isVi ? "ĐỐI SOÁT 3 BÊN MINH BẠCH" : "VERIFIED 3-PARTY SETTLEMENT"}
                </span>
              </>
            )}

            {activeStage === 2 && (
              <>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1 font-mono text-[11px] uppercase tracking-[0.16em] text-[#949BA6]">
                  {CARRIER_NAMES.map((name) => (
                    <span key={name} className="text-[#F5F7FA]/85">
                      {name}
                    </span>
                  ))}
                </div>
                <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#FF4D1C]">
                  60+ GLOBAL PORTS · 98% ON-TIME
                </span>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
