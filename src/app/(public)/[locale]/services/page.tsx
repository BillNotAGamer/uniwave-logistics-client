import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import {
  ArrowRight,
  Boxes,
  Check,
  Cog,
  FileCheck2,
  Ship,
  Truck,
  Warehouse,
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
    path: "/services",
    title: t("servicesTitle"),
    description: t("servicesDescription"),
  });
}

export default async function ServicesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = (await params) as { locale: AppLocale };
  setRequestLocale(locale);
  const t = await getTranslations("services");
  const tCommon = await getTranslations("common");

  const coreServices = [
    {
      icon: Ship,
      title: t("item1Title"),
      desc: t("item1Desc"),
      bullets: [t("item1Bullet1"), t("item1Bullet2"), t("item1Bullet3")],
      href: "/services/international",
    },
    {
      icon: FileCheck2,
      title: t("item2Title"),
      desc: t("item2Desc"),
      bullets: [t("item2Bullet1"), t("item2Bullet2"), t("item2Bullet3")],
      href: "/services/international#customs",
    },
    {
      icon: Truck,
      title: t("item3Title"),
      desc: t("item3Desc"),
      bullets: [t("item3Bullet1"), t("item3Bullet2"), t("item3Bullet3")],
      href: "/services/domestic",
    },
    {
      icon: Warehouse,
      title: t("item4Title"),
      desc: t("item4Desc"),
      bullets: [t("item4Bullet1"), t("item4Bullet2"), t("item4Bullet3")],
      href: "/contact",
    },
    {
      icon: Cog,
      title: t("item5Title"),
      desc: t("item5Desc"),
      bullets: [t("item5Bullet1"), t("item5Bullet2"), t("item5Bullet3")],
      href: "/contact",
    },
    {
      icon: Boxes,
      title: t("item6Title"),
      desc: t("item6Desc"),
      bullets: [t("item6Bullet1"), t("item6Bullet2"), t("item6Bullet3")],
      href: "/services/international#vietnam-china",
    },
  ];

  const highlights = [
    {
      title: t("highlightChinaTitle"),
      desc: t("highlightChinaDesc"),
      href: "/services/international#vietnam-china",
      badge: "VN ↔ CN",
    },
    {
      title: t("highlightDomesticTitle"),
      desc: t("highlightDomesticDesc"),
      href: "/services/domestic",
      badge: "DOMESTIC",
    },
    {
      title: t("highlightSeaTitle"),
      desc: t("highlightSeaDesc"),
      href: "/services/international#southeast-asia",
      badge: "ASEAN / GLOBAL",
    },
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
          <Link href="/services/domestic" className="btn-primary">
            <span>{t("ctaDomestic")}</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link href="/services/international" className="btn-secondary">
            <span>{t("ctaInternational")}</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link href="/about" className="btn-secondary">
            <span>{t("ctaAbout")}</span>
          </Link>
        </div>
      </div>

      {/* 6 Core Services Grid */}
      <section className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {coreServices.map((service) => {
          const Icon = service.icon;
          return (
            <div key={service.title} className="glass-card-hover flex flex-col p-7">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/[0.1] bg-white/[0.04] text-[#F5F7FA]">
                <Icon className="h-6 w-6" />
              </div>
              <h2 className="mt-5 font-display text-xl font-bold text-white">
                {service.title}
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
                {service.desc}
              </p>
              <ul className="mt-5 flex-1 space-y-2 border-t border-white/[0.08] pt-4 text-xs text-slate-300">
                {service.bullets.map((bullet) => (
                  <li key={bullet} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#FF4D1C]" />
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-6">
                <Link
                  href={service.href}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#FF4D1C] transition-colors hover:text-[#FF4D1C]"
                >
                  <span>{tCommon("learnMore")}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          );
        })}
      </section>

      {/* Highlight Trade Programs */}
      <section className="mt-20">
        <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
          {t("highlightsTitle")}
        </h2>
        <div className="mt-6 grid gap-5 md:grid-cols-3">
          {highlights.map((item) => (
            <Link
              key={item.title}
              href={item.href}
              className="glass-card-hover group flex flex-col justify-between p-6"
            >
              <div>
                <span className="rounded-md border border-white/[0.1] bg-white/[0.04] px-2.5 py-1 font-mono text-[11px] font-semibold text-[#F5F7FA]">
                  {item.badge}
                </span>
                <h3 className="mt-4 font-display text-lg font-bold text-white group-hover:text-[#FF4D1C]">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm text-slate-400">{item.desc}</p>
              </div>
              <div className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#FF4D1C]">
                <span>{tCommon("learnMore")}</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
