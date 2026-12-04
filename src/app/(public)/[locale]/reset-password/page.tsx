import { Suspense } from "react";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { AppLocale } from "@/i18n/routing";
import { buildLocalizedMetadata } from "@/lib/seo";
import { ResetPasswordClient } from "@/components/auth/ResetPasswordClient";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = (await params) as { locale: AppLocale };
  const t = await getTranslations({ locale, namespace: "seo" });
  return buildLocalizedMetadata({
    locale,
    path: "/reset-password",
    title: t("resetPasswordTitle"),
    description: t("authDescription"),
    noIndex: true,
  });
}

export default async function ResetPasswordPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = (await params) as { locale: AppLocale };
  setRequestLocale(locale);
  const t = await getTranslations("resetPassword");

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
      <div className="mx-auto mb-10 max-w-xl text-center">
        <span className="blueprint-badge">{t("eyebrow")}</span>
        <h1 className="mt-4 font-display text-3xl font-bold text-white sm:text-4xl">
          {t("title")}
        </h1>
        <p className="mt-2 text-sm text-slate-300 sm:text-base">{t("subtitle")}</p>
      </div>

      <Suspense
        fallback={
          <div className="mx-auto h-64 max-w-md animate-pulse rounded-2xl border border-white/[0.1] bg-[#0D1017]" />
        }
      >
        <ResetPasswordClient />
      </Suspense>
    </div>
  );
}
