import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { buildLocalizedMetadata } from "@/lib/seo";
import { HeroInteractiveSection } from "@/components/home/HeroInteractiveSection";
import { SwissMetricsGrid } from "@/components/home/SwissMetricsGrid";
import { EditorialReveal } from "@/components/home/EditorialReveal";
import { SupplyChainScrollytellingSection } from "@/components/home/SupplyChainScrollytellingSection";
import { PartnerMarquee } from "@/components/home/PartnerMarquee";
import { LatestInsightsSection } from "@/components/home/LatestInsightsSection";

export const revalidate = 300;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = (await params) as { locale: AppLocale };
  const t = await getTranslations({ locale, namespace: "seo" });
  return buildLocalizedMetadata({
    locale,
    path: "/",
    title: t("siteTitle"),
    description: t("siteDescription"),
  });
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = (await params) as { locale: AppLocale };
  setRequestLocale(locale);
  const t = await getTranslations("home");
  const tCommon = await getTranslations("common");

  const metrics = [
    {
      index: "01",
      value: t("highlight1Value"),
      label: t("highlight1Label"),
      desc: t("highlight1Desc"),
    },
    {
      index: "02",
      value: t("highlight2Value"),
      label: t("highlight2Label"),
      desc: t("highlight2Desc"),
    },
    {
      index: "03",
      value: t("highlight3Value"),
      label: t("highlight3Label"),
      desc: t("highlight3Desc"),
    },
    {
      index: "04",
      value: t("highlight4Value"),
      label: t("highlight4Label"),
      desc: t("highlight4Desc"),
    },
  ];

  return (
    <div className="bg-[#07090D] overflow-x-clip">
      {/* Touchpoint 1: Full-Bleed 3D Hero Trade Corridors Globe */}
      <HeroInteractiveSection />

      {/* Section 4: Full-Width 4-Column Swiss Editorial Hairline Grid with Animated Count-Up */}
      <SwissMetricsGrid metrics={metrics} />

      {/* Touchpoint 2: Full-Bleed Industrial CAD 3D Scrollytelling */}
      <SupplyChainScrollytellingSection />

      {/* Architectural About Snapshot */}
      <section className="bg-[#07090D] py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-12 lg:grid-cols-12 lg:items-start">
            <div className="space-y-5 lg:col-span-5">
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#636B78]">
                {t("aboutEyebrow")}
              </p>
              <EditorialReveal>
                <h2 className="font-display text-3xl font-semibold leading-[1.08] tracking-[-0.035em] text-[#F5F7FA] sm:text-4xl">
                  {t("aboutTitle")}
                </h2>
              </EditorialReveal>
              <p className="text-sm leading-relaxed text-[#949BA6] sm:text-base">
                {t("aboutIntro")}
              </p>
              <div className="pt-2">
                <Link href="/about" className="btn-secondary">
                  <span>{tCommon("learnMore")}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            <div className="grid gap-px overflow-hidden rounded-md border border-white/[0.08] bg-white/[0.08] sm:grid-cols-2 lg:col-span-7">
              <div className="bg-[#0D1017] p-8">
                <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#FF4D1C]">
                  01 // VISION
                </span>
                <h3 className="mt-4 font-display text-lg font-semibold tracking-[-0.02em] text-[#F5F7FA]">
                  {t("aboutVisionTitle")}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#949BA6]">
                  {t("aboutVisionDesc")}
                </p>
              </div>
              <div className="bg-[#0D1017] p-8">
                <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#636B78]">
                  02 // MISSION
                </span>
                <h3 className="mt-4 font-display text-lg font-semibold tracking-[-0.02em] text-[#F5F7FA]">
                  {t("aboutMissionTitle")}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#949BA6]">
                  {t("aboutMissionDesc")}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Monochrome Architectural Partner Strip */}
      <PartnerMarquee />

      {/* Latest Insights (ISR revalidate = 300, gracefully hides on outage) */}
      <LatestInsightsSection />

      {/* Minimalist Architectural CTA Band */}
      <section className="mx-auto max-w-7xl px-4 pb-24 pt-10 sm:px-6 lg:px-8">
        <div className="rounded-md border border-white/[0.1] bg-[#0D1017] p-8 sm:p-12">
          <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <div className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-[#FF4D1C]" />
                <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#636B78]">
                  {t("ctaEyebrow")}
                </span>
              </div>
              <EditorialReveal>
                <h2 className="mt-4 font-display text-3xl font-semibold leading-[1.08] tracking-[-0.035em] text-[#F5F7FA] sm:text-4xl">
                  {t("ctaTitle")}
                </h2>
              </EditorialReveal>
              <p className="mt-3 text-sm leading-relaxed text-[#949BA6] sm:text-base">
                {t("ctaSubtitle")}
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/quote" className="btn-primary px-6 py-3">
                <span>{t("ctaPrimary")}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/contact" className="btn-secondary px-6 py-3">
                <span>{t("ctaSecondary")}</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
