import Image from "next/image";
import { getTranslations } from "next-intl/server";

const PARTNERS = [
  { name: "DHL", src: "/images/partner/dhl-logo.png" },
  { name: "FedEx", src: "/images/partner/fedex-logo.png" },
  { name: "Maersk", src: "/images/partner/maersk-logo.png" },
  { name: "OOCL", src: "/images/partner/oocl-logo.png" },
  { name: "Vietnam Airlines", src: "/images/partner/vietnamairline-logo.png" },
  { name: "SF Express", src: "/images/partner/sr-logo.png" },
];

export async function PartnerMarquee() {
  const t = await getTranslations("home");

  return (
    <section className="border-y border-white/[0.08] bg-[#07090D] py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#636B78]">
              {t("partnersEyebrow")}
            </p>
            <h2 className="mt-2 font-display text-2xl font-semibold tracking-[-0.03em] text-[#F5F7FA] sm:text-3xl">
              {t("partnersTitle")}
            </h2>
          </div>
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#636B78]">
            06 TIER-1 CARRIERS
          </p>
        </div>

        {/* Monochrome Architectural Partner Strip — ZERO bright white boxes */}
        <div className="group relative mt-10 overflow-hidden py-1 [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
          <div className="flex w-max animate-marquee items-center gap-4 group-hover:[animation-play-state:paused]">
            {[...PARTNERS, ...PARTNERS].map((partner, idx) => (
              <div
                key={`${partner.name}-${idx}`}
                className="flex h-20 w-48 shrink-0 items-center justify-center rounded-md border border-white/[0.06] bg-white/[0.015] px-6 py-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-white/[0.2] hover:bg-white/[0.04] hover:shadow-[0_12px_28px_-14px_rgba(0,0,0,0.85)]"
              >
                <Image
                  src={partner.src}
                  alt={partner.name}
                  width={130}
                  height={44}
                  className="max-h-9 w-auto object-contain brightness-0 invert opacity-55 transition-opacity duration-200 hover:opacity-100"
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
