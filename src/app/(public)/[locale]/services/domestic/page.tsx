import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowRight, CheckCircle2, Radar, ShieldCheck, Truck } from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { buildLocalizedMetadata } from "@/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = (await params) as { locale: AppLocale };
  const t = await getTranslations({ locale, namespace: "seo" });
  return buildLocalizedMetadata({
    locale,
    path: "/services/domestic",
    title: t("domesticTitle"),
    description: t("domesticDescription"),
  });
}

export default async function DomesticServicesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = (await params) as { locale: AppLocale };
  setRequestLocale(locale);
  const t = await getTranslations("domestic");

  const pillars = [
    {
      icon: Truck,
      title: t("benefitsTitle"),
      intro: t("benefitsIntro"),
      items: [t("benefit1"), t("benefit2"), t("benefit3")],
    },
    {
      icon: Radar,
      title: t("trackingTitle"),
      intro: t("trackingIntro"),
      items: [t("tracking1"), t("tracking2"), t("tracking3")],
    },
    {
      icon: ShieldCheck,
      title: t("safetyTitle"),
      intro: t("safetyIntro"),
      items: [t("safety1"), t("safety2"), t("safety3")],
    },
  ];

  const steps = [
    { title: t("step1Title"), desc: t("step1Desc") },
    { title: t("step2Title"), desc: t("step2Desc") },
    { title: t("step3Title"), desc: t("step3Desc") },
    { title: t("step4Title"), desc: t("step4Desc") },
  ];

  const matrix = [
    { goods: t("row1Goods"), mode: t("row1Mode"), support: t("row1Support") },
    { goods: t("row2Goods"), mode: t("row2Mode"), support: t("row2Support") },
    { goods: t("row3Goods"), mode: t("row3Mode"), support: t("row3Support") },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
      <div className="max-w-3xl">
        <span className="blueprint-badge">{t("eyebrow")}</span>
        <h1 className="mt-4 font-display text-4xl font-bold tracking-tight text-white sm:text-5xl">
          {t("title")}
        </h1>
        <p className="mt-4 text-base leading-relaxed text-slate-300 sm:text-lg">
          {t("subtitle")}
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/quote" className="btn-primary">
            <span>{t("ctaQuote")}</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link href="/tracking" className="btn-secondary">
            <span>{t("ctaTrack")}</span>
          </Link>
        </div>
      </div>

      {/* 3 Pillars */}
      <section className="mt-14 grid gap-6 lg:grid-cols-3">
        {pillars.map((pillar) => {
          const Icon = pillar.icon;
          return (
            <div key={pillar.title} className="glass-card p-7">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/[0.1] bg-white/[0.04] text-[#F5F7FA]">
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="mt-4 font-display text-xl font-bold text-white">
                {pillar.title}
              </h2>
              <p className="mt-2 text-sm text-slate-400">{pillar.intro}</p>
              <ul className="mt-5 space-y-2.5 text-sm text-slate-200">
                {pillar.items.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#FF4D1C]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </section>

      {/* 4-Step Process */}
      <section className="mt-20">
        <h2 className="font-display text-3xl font-bold text-white">
          {t("processTitle")}
        </h2>
        <p className="mt-2 text-sm text-slate-300 sm:text-base">
          {t("processIntro")}
        </p>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step) => (
            <div key={step.title} className="glass-card-hover p-6">
              <h3 className="font-display text-lg font-bold text-[#F5F7FA]">
                {step.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                {step.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Transport Modes Table */}
      <section className="mt-20">
        <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
          {t("modesTitle")}
        </h2>

        <div className="mt-6 overflow-hidden rounded-2xl border border-white/[0.1] bg-[#0D1017]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-white/[0.1] bg-[#07090D] text-xs font-semibold uppercase tracking-wider text-[#F5F7FA]">
                  <th className="px-6 py-4">{t("tableGoods")}</th>
                  <th className="px-6 py-4">{t("tableMode")}</th>
                  <th className="px-6 py-4">{t("tableSupport")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.08] text-slate-200">
                {matrix.map((row) => (
                  <tr key={row.mode} className="hover:bg-white/[0.03]">
                    <td className="px-6 py-4 font-medium text-white">{row.goods}</td>
                    <td className="px-6 py-4 text-[#F5F7FA]">{row.mode}</td>
                    <td className="px-6 py-4 text-slate-300">{row.support}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
