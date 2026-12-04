"use client";

import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";

export function LanguageSwitcher() {
  const locale = useLocale() as AppLocale;
  const pathname = usePathname();
  const router = useRouter();
  const t = useTranslations("common");

  const nextLocale: AppLocale = locale === "en" ? "vi" : "en";

  const handleToggle = () => {
    router.replace(pathname, { locale: nextLocale });
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={t("switchLanguage")}
      className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.12] bg-transparent px-2.5 py-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[#949BA6] transition-colors hover:border-white/30 hover:text-[#F5F7FA]"
    >
      <span className="text-[#F5F7FA]">{locale.toUpperCase()}</span>
      <span className="text-white/25">/</span>
      <span>{nextLocale.toUpperCase()}</span>
    </button>
  );
}
