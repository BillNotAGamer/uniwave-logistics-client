import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import {
  ArrowRight,
  CheckCircle2,
  FileCheck2,
  Globe2,
  Plane,
  Radio,
  Ship,
  Truck,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { buildLocalizedMetadata } from "@/lib/seo";
import { PartnerMarquee } from "@/components/home/PartnerMarquee";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = (await params) as { locale: AppLocale };
  const t = await getTranslations({ locale, namespace: "seo" });
  return buildLocalizedMetadata({
    locale,
    path: "/services/international",
    title: t("internationalTitle"),
    description: t("internationalDescription"),
  });
}

export default async function InternationalServicesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = (await params) as { locale: AppLocale };
  setRequestLocale(locale);
  const t = await getTranslations("international");

  const serviceLines = [
    {
      id: "ocean-freight",
      icon: Ship,
      title: t("oceanTitle"),
      desc: t("oceanDesc"),
      items: [t("ocean1"), t("ocean2"), t("ocean3")],
    },
    {
      id: "air-freight",
      icon: Plane,
      title: t("airTitle"),
      desc: t("airDesc"),
      items: [t("air1"), t("air2"), t("air3")],
    },
    {
      id: "cross-border",
      icon: Truck,
      title: t("truckingTitle"),
      desc: t("truckingDesc"),
      items: [t("trucking1"), t("trucking2"), t("trucking3")],
    },
    {
      id: "customs",
      icon: FileCheck2,
      title: t("customsTitle"),
      desc: t("customsDesc"),
      items: [t("customs1"), t("customs2"), t("customs3")],
    },
  ];

  const corridors = [
    {
      id: "vietnam-china",
      badge: t("corridorVnCnBadge"),
      title: t("corridorVnCnTitle"),
      desc: t("corridorVnCnDesc"),
      route: "VNHPH / VNSGN ↔ CNSHA / CNSZX",
    },
    {
      id: "southeast-asia",
      badge: t("corridorSeaBadge"),
      title: t("corridorSeaTitle"),
      desc: t("corridorSeaDesc"),
      route: "VN ↔ TH / SG / MY / ID / KH",
    },
    {
      id: "global-exports",
      badge: t("corridorEuUsAuBadge"),
      title: t("corridorEuUsAuTitle"),
      desc: t("corridorEuUsAuDesc"),
      route: "VN ↔ NLRTM / USLAX / AUSYD",
    },
  ];

  const steps = [
    { num: "01", title: t("step1Title"), desc: t("step1Desc") },
    { num: "02", title: t("step2Title"), desc: t("step2Desc") },
    { num: "03", title: t("step3Title"), desc: t("step3Desc") },
    { num: "04", title: t("step4Title"), desc: t("step4Desc") },
  ];

  return (
    <div>
      {/* Hero */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
          <div className="space-y-5 lg:col-span-7">
            <span className="blueprint-badge">{t("eyebrow")}</span>
            <h1 className="font-display text-4xl font-bold tracking-tight text-white sm:text-5xl">
              {t("title")}
            </h1>
            <p className="text-base leading-relaxed text-slate-300 sm:text-lg">
              {t("subtitle")}
            </p>

            <div className="flex flex-wrap gap-2">
              {[t("tagSeaAir"), t("tagCrossBorder"), t("tagCustoms"), t("tagTracking")].map(
                (tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-white/[0.12] bg-[#0D1017] px-3 py-1 text-xs font-medium text-slate-200"
                  >
                    {tag}
                  </span>
                )
              )}
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link href="/quote" className="btn-primary">
                <span>{t("ctaQuote")}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/contact" className="btn-secondary">
                <span>{t("ctaExpert")}</span>
              </Link>
            </div>
          </div>

          {/* Control Tower Card */}
          <div className="glass-card space-y-6 p-7 lg:col-span-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.1] bg-white/[0.04] text-[#F5F7FA]">
                <Radio className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-lg font-bold text-white">
                  {t("controlTowerTitle")}
                </h2>
                <p className="font-mono text-[11px] uppercase tracking-wider text-emerald-400">
                  OPERATIONAL TELEMETRY ACTIVE
                </p>
              </div>
            </div>
            <p className="text-sm leading-relaxed text-slate-300">
              {t("controlTowerDesc")}
            </p>
            <div className="grid grid-cols-3 gap-3 border-t border-white/[0.1] pt-5">
              <div>
                <p className="font-display text-2xl font-bold text-[#F5F7FA]">
                  {t("statPortsValue")}
                </p>
                <p className="mt-0.5 text-xs text-slate-400">{t("statPortsLabel")}</p>
              </div>
              <div>
                <p className="font-display text-2xl font-bold text-white">
                  {t("statVisibilityValue")}
                </p>
                <p className="mt-0.5 text-xs text-slate-400">
                  {t("statVisibilityLabel")}
                </p>
              </div>
              <div>
                <p className="font-display text-2xl font-bold text-emerald-400">
                  {t("statOntimeValue")}
                </p>
                <p className="mt-0.5 text-xs text-slate-400">{t("statOntimeLabel")}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Service Lines (#ocean-freight, #air-freight, #cross-border, #customs) */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <span className="blueprint-badge">{t("linesEyebrow")}</span>
        <h2 className="mt-4 font-display text-3xl font-bold text-white">
          {t("linesTitle")}
        </h2>
        <p className="mt-2 max-w-2xl text-sm text-slate-300 sm:text-base">
          {t("linesDesc")}
        </p>

        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {serviceLines.map((line) => {
            const Icon = line.icon;
            return (
              <div
                key={line.id}
                id={line.id}
                className="glass-card-hover scroll-mt-24 p-7"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/[0.1] bg-white/[0.04] text-[#F5F7FA]">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 font-display text-xl font-bold text-white">
                  {line.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">
                  {line.desc}
                </p>
                <ul className="mt-5 space-y-2 border-t border-white/[0.08] pt-4 text-sm text-slate-200">
                  {line.items.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#FF4D1C]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </section>

      {/* Key Trade Corridors (#vietnam-china, #southeast-asia, #global-exports) */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <span className="blueprint-badge">{t("corridorsEyebrow")}</span>
        <h2 className="mt-4 font-display text-3xl font-bold text-white">
          {t("corridorsTitle")}
        </h2>
        <p className="mt-2 max-w-2xl text-sm text-slate-300 sm:text-base">
          {t("corridorsDesc")}
        </p>

        <div className="mt-8 grid gap-6 lg:grid-cols-3">
          {corridors.map((corridor) => (
            <div
              key={corridor.id}
              id={corridor.id}
              className="glass-card-hover scroll-mt-24 flex flex-col justify-between p-7"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full border border-white/[0.1] bg-white/[0.04] px-3 py-1 text-xs font-semibold text-[#F5F7FA]">
                    {corridor.badge}
                  </span>
                  <Globe2 className="h-5 w-5 text-slate-500" />
                </div>
                <h3 className="mt-4 font-display text-xl font-bold text-white">
                  {corridor.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
                  {corridor.desc}
                </p>
              </div>
              <p className="mt-6 border-t border-white/[0.08] pt-4 font-mono text-xs text-[#FF4D1C]">
                {corridor.route}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-8 grid gap-4 rounded-2xl border border-white/[0.1] bg-[#0D1017] p-6 md:grid-cols-3">
          {[t("networkFeature1"), t("networkFeature2"), t("networkFeature3")].map(
            (feat) => (
              <div key={feat} className="flex items-start gap-2.5 text-sm text-slate-200">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#FF4D1C]" />
                <span>{feat}</span>
              </div>
            )
          )}
        </div>
      </section>

      {/* 4-Step Execution Workflow */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <span className="blueprint-badge">{t("processEyebrow")}</span>
        <h2 className="mt-4 font-display text-3xl font-bold text-white">
          {t("processTitle")}
        </h2>
        <p className="mt-2 max-w-2xl text-sm text-slate-300 sm:text-base">
          {t("processDesc")}
        </p>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step) => (
            <div key={step.num} className="glass-card p-6">
              <span className="font-mono text-xs font-bold text-[#FF4D1C]">
                STEP {step.num}
              </span>
              <h3 className="mt-2 font-display text-lg font-bold text-white">
                {step.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">
                {step.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      <PartnerMarquee />

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="glass-card flex flex-col justify-between gap-6 p-8 sm:p-10 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
              {t("ctaTitle")}
            </h2>
            <p className="mt-2 text-sm text-slate-300 sm:text-base">
              {t("ctaDesc")}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/contact" className="btn-primary">
              <span>{t("ctaPrimary")}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/auth" className="btn-secondary">
              <span>{t("ctaSecondary")}</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
