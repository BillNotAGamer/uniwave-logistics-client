import { Suspense } from "react";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { AppLocale } from "@/i18n/routing";
import { buildLocalizedMetadata } from "@/lib/seo";
import { TrackingClient } from "@/components/tracking/TrackingClient";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = (await params) as { locale: AppLocale };
  const t = await getTranslations({ locale, namespace: "seo" });
  return buildLocalizedMetadata({
    locale,
    path: "/tracking",
    title: t("trackingTitle"),
    description: t("trackingDescription"),
  });
}

export default async function TrackingPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = (await params) as { locale: AppLocale };
  setRequestLocale(locale);
  const t = await getTranslations("tracking");

  return (
    <div className="min-h-screen bg-[#07090D]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="mb-10 max-w-3xl border-b border-white/[0.08] pb-8">
          <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-[#949BA6]">
            <span className="h-1.5 w-1.5 bg-[#FF4D1C]" />
            {t("eyebrow")}
          </div>
          <h1 className="mt-4 font-display text-3xl font-bold tracking-[-0.025em] text-[#F5F7FA] sm:text-4xl lg:text-5xl">
            {t("title")}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#949BA6] sm:text-base">
            {t("subtitle")}
          </p>
        </div>

        <Suspense
          fallback={
            <div className="h-96 animate-pulse border border-white/[0.08] bg-[#0D1017]" />
          }
        >
          <TrackingClient />
        </Suspense>
      </div>
    </div>
  );
}
