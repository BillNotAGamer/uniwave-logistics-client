import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Globe, Mail, MapPin, Phone } from "lucide-react";
import type { AppLocale } from "@/i18n/routing";
import { buildLocalizedMetadata } from "@/lib/seo";
import { ContactFormClient } from "@/components/contact/ContactFormClient";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = (await params) as { locale: AppLocale };
  const t = await getTranslations({ locale, namespace: "seo" });
  return buildLocalizedMetadata({
    locale,
    path: "/contact",
    title: t("contactTitle"),
    description: t("contactDescription"),
  });
}

export default async function ContactPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = (await params) as { locale: AppLocale };
  setRequestLocale(locale);
  const t = await getTranslations("contact");
  const tCommon = await getTranslations("common");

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
      </div>

      <div className="mt-12 grid gap-8 lg:grid-cols-12">
        {/* Office & Direct Info */}
        <div className="space-y-6 lg:col-span-5">
          <div className="glass-card space-y-5 p-7">
            <h2 className="font-display text-xl font-bold text-white">
              {t("infoTitle")}
            </h2>

            <div className="space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#FF4D1C]" />
                <div>
                  <p className="font-semibold text-white">{t("hqTitle")}</p>
                  <p className="mt-1 text-slate-400">{tCommon("hqAddress")}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#949BA6]" />
                <div>
                  <p className="font-semibold text-white">{t("hanoiTitle")}</p>
                  <p className="mt-1 text-slate-400">{tCommon("hanoiAddress")}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 border-t border-white/[0.08] pt-4">
                <Mail className="h-5 w-5 shrink-0 text-[#FF4D1C]" />
                <div>
                  <p className="text-xs uppercase tracking-wider text-slate-400">
                    {t("emailLabel")}
                  </p>
                  <a
                    href="mailto:info@uniwave-logistics.com"
                    className="font-medium text-[#F5F7FA] hover:underline"
                  >
                    {tCommon("email")}
                  </a>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Phone className="h-5 w-5 shrink-0 text-[#FF4D1C]" />
                <div>
                  <p className="text-xs uppercase tracking-wider text-slate-400">
                    {t("phoneLabel")}
                  </p>
                  <a
                    href="tel:+84775764586"
                    className="font-medium text-white hover:text-[#FF4D1C]"
                  >
                    {tCommon("hotline")}
                  </a>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Globe className="h-5 w-5 shrink-0 text-[#FF4D1C]" />
                <div>
                  <p className="text-xs uppercase tracking-wider text-slate-400">
                    {t("websiteLabel")}
                  </p>
                  <p className="font-medium text-slate-200">
                    www.uniwave-logistics.com
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-white/[0.1] bg-[#0D1017]">
            <iframe
              title="Uniwave Logistics Headquarters Map"
              src="https://www.google.com/maps?q=10.839775,106.842186&z=15&output=embed"
              className="h-64 w-full border-0 grayscale-[20%] contrast-[1.05]"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>

        {/* Form */}
        <div className="lg:col-span-7">
          <ContactFormClient />
        </div>
      </div>
    </div>
  );
}
