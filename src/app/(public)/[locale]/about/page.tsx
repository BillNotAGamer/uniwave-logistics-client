import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import {
  Award,
  CheckCircle2,
  Compass,
  ExternalLink,
  FileText,
  ShieldCheck,
  Target,
} from "lucide-react";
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
    path: "/about",
    title: t("aboutTitle"),
    description: t("aboutDescription"),
  });
}

export default async function AboutPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = (await params) as { locale: AppLocale };
  setRequestLocale(locale);
  const t = await getTranslations("about");
  const tHome = await getTranslations("home");

  const coreValues = [
    { num: "01", title: t("value1Title"), desc: t("value1Desc") },
    { num: "02", title: t("value2Title"), desc: t("value2Desc") },
    { num: "03", title: t("value3Title"), desc: t("value3Desc") },
    { num: "04", title: t("value4Title"), desc: t("value4Desc") },
    { num: "05", title: t("value5Title"), desc: t("value5Desc") },
  ];

  const reasons = [
    { title: t("reason1Title"), desc: t("reason1Desc") },
    { title: t("reason2Title"), desc: t("reason2Desc") },
    { title: t("reason3Title"), desc: t("reason3Desc") },
    { title: t("reason4Title"), desc: t("reason4Desc") },
    { title: t("reason5Title"), desc: t("reason5Desc") },
    { title: t("reason6Title"), desc: t("reason6Desc") },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
      {/* Header */}
      <div className="max-w-3xl">
        <span className="blueprint-badge">{t("eyebrow")}</span>
        <h1 className="mt-4 font-display text-4xl font-bold tracking-tight text-white sm:text-5xl">
          {t("title")}
        </h1>
        <p className="mt-4 text-base leading-relaxed text-slate-300 sm:text-lg">
          {t("subtitle")}
        </p>
      </div>

      {/* Overview & License */}
      <section className="mt-14 grid gap-8 lg:grid-cols-12 lg:items-center">
        <div className="glass-card space-y-5 p-8 lg:col-span-7">
          <p className="font-mono text-xs uppercase tracking-widest text-[#FF4D1C]">
            {t("overviewTitle")}
          </p>
          <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
            {t("companyName")}
          </h2>
          <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
            {t("overviewDesc")}
          </p>
          <div className="rounded-xl border border-white/[0.1] bg-[#07090D] px-4 py-3 font-mono text-xs text-[#F5F7FA]">
            {t("registrationBadge")}
          </div>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <a
              href="/documents/VLA.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary"
            >
              <FileText className="h-4 w-4" />
              <span>{t("downloadLicense")}</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <Link href="/contact" className="btn-secondary">
              {tHome("ctaSecondary")}
            </Link>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-3xl border border-white/[0.1] bg-[#0D1017] lg:col-span-5">
          <div className="relative aspect-[4/3] w-full">
            <Image
              src="/images/introduce/img/uniwave-truck-team.png"
              alt="Uniwave Logistics Fleet & Operations"
              fill
              sizes="(max-width: 1024px) 100vw, 40vw"
              className="object-cover"
            />
          </div>
          <div className="flex items-center justify-between border-t border-white/[0.1] bg-[#07090D] px-5 py-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#F5F7FA]">
              <Award className="h-4 w-4" />
              <span>VLA & FIATA ACCREDITED</span>
            </div>
            <span className="font-mono text-xs text-slate-400">EST. 03/2025</span>
          </div>
        </div>
      </section>

      {/* Vision & Mission */}
      <section className="mt-16 grid gap-6 md:grid-cols-2">
        <div className="glass-card p-8">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/[0.1] bg-white/[0.04] text-[#F5F7FA]">
            <Compass className="h-5 w-5" />
          </div>
          <h2 className="mt-4 font-display text-2xl font-bold text-white">
            {t("visionTitle")}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
            {t("visionDesc")}
          </p>
        </div>

        <div className="glass-card p-8">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/[0.12] bg-white/[0.04] text-[#F5F7FA]">
            <Target className="h-5 w-5" />
          </div>
          <h2 className="mt-4 font-display text-2xl font-bold text-white">
            {t("missionTitle")}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
            {t("missionDesc")}
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            {[t("pillarAccuracy"), t("pillarOptimization"), t("pillarReliability")].map(
              (pillar) => (
                <span
                  key={pillar}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.1] bg-white/[0.04] px-3 py-1 text-xs font-semibold text-[#F5F7FA]"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {pillar}
                </span>
              )
            )}
          </div>
        </div>
      </section>

      {/* 5 Core Values */}
      <section className="mt-20">
        <span className="blueprint-badge">{t("valuesEyebrow")}</span>
        <h2 className="mt-4 font-display text-3xl font-bold text-white">
          {t("valuesTitle")}
        </h2>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
          {coreValues.map((val) => (
            <div key={val.num} className="glass-card-hover p-6">
              <span className="font-mono text-xs font-semibold text-[#FF4D1C]">
                {val.num}
              </span>
              <h3 className="mt-2 font-display text-lg font-bold text-white">
                {val.title}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-400">
                {val.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 6 Why Choose Uniwave */}
      <section className="mt-20">
        <span className="blueprint-badge">{t("reasonsEyebrow")}</span>
        <h2 className="mt-4 font-display text-3xl font-bold text-white">
          {t("reasonsTitle")}
        </h2>
        <p className="mt-2 max-w-2xl text-sm text-slate-300 sm:text-base">
          {t("reasonsSubtitle")}
        </p>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {reasons.map((reason) => (
            <div key={reason.title} className="glass-card-hover p-6">
              <ShieldCheck className="h-5 w-5 text-[#FF4D1C]" />
              <h3 className="mt-3 font-display text-lg font-semibold text-white">
                {reason.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">
                {reason.desc}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
