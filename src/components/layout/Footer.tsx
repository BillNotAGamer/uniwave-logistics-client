import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { ArrowUpRight, Mail, MapPin, Phone } from "lucide-react";
import { Link } from "@/i18n/navigation";

export async function Footer() {
  const tCommon = await getTranslations("common");
  const tNav = await getTranslations("nav");
  const tFooter = await getTranslations("footer");
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t border-white/[0.08] bg-[#07090D] text-[#949BA6]">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-12">
          {/* Brand & Legal */}
          <div className="space-y-5 lg:col-span-4">
            <div className="flex items-center gap-3">
              <svg
                viewBox="0 0 32 32"
                fill="none"
                aria-hidden="true"
                className="h-8 w-8 shrink-0"
              >
                <rect
                  x="1"
                  y="1"
                  width="30"
                  height="30"
                  rx="4"
                  stroke="#F5F7FA"
                  strokeOpacity="0.2"
                  strokeWidth="1.25"
                />
                <path
                  d="M7.5 11V18.2C7.5 21.1 9.8 23.2 13 23.2C16.2 23.2 18.5 21.1 18.5 18.2V11"
                  stroke="#F5F7FA"
                  strokeWidth="2"
                  strokeLinecap="square"
                />
                <path
                  d="M15.5 18.5C18.2 18.5 19.6 15.2 24.5 15.2"
                  stroke="#F5F7FA"
                  strokeOpacity="0.65"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
                <circle cx="24.5" cy="15.2" r="2.2" fill="#FF4D1C" />
              </svg>
              <div>
                <p className="font-display text-sm font-semibold tracking-tight text-[#F5F7FA]">
                  {tCommon("companyLegalName")}
                </p>
                <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.18em] text-[#636B78]">
                  {tCommon("slogan")}
                </p>
              </div>
            </div>

            <p className="text-xs leading-relaxed text-[#636B78]">
              {tFooter("companyInfo")}
            </p>

            {/* Monochrome Accreditations */}
            <div className="space-y-3 pt-1">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#636B78]">
                {tFooter("membership")}
              </p>
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="flex h-10 items-center rounded border border-white/[0.08] bg-white/[0.02] px-3 py-1.5">
                  <Image
                    src="/images/general/img/Logo-VLA-High-Quality.png"
                    alt="VLA Member"
                    width={64}
                    height={26}
                    className="h-6 w-auto object-contain brightness-0 invert opacity-70 transition-opacity hover:opacity-100"
                  />
                </div>
                <div className="flex h-10 items-center rounded border border-white/[0.08] bg-white/[0.02] px-3 py-1.5">
                  <Image
                    src="/images/general/img/FIATA.PNG"
                    alt="FIATA Member"
                    width={64}
                    height={26}
                    className="h-6 w-auto object-contain brightness-0 invert opacity-70 transition-opacity hover:opacity-100"
                  />
                </div>
              </div>
              <a
                href="/documents/VLA.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-[0.12em] text-[#F5F7FA] transition-colors hover:text-[#FF4D1C]"
              >
                <span>{tFooter("fiataLicense")}</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-4 lg:col-span-2">
            <h3 className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-[#636B78]">
              {tFooter("quickLinks")}
            </h3>
            <ul className="space-y-2.5 text-sm">
              {[
                { href: "/", label: tNav("home") },
                { href: "/about", label: tNav("about") },
                { href: "/quote", label: tNav("quote") },
                { href: "/tracking", label: tNav("tracking") },
                { href: "/blog", label: tNav("blog") },
                { href: "/contact", label: tNav("contact") },
              ].map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="transition-colors hover:text-[#F5F7FA]"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Services Links */}
          <div className="space-y-4 lg:col-span-3">
            <h3 className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-[#636B78]">
              {tFooter("servicesLinks")}
            </h3>
            <ul className="space-y-2.5 text-sm">
              {[
                { href: "/services", label: tNav("servicesOverview") },
                { href: "/services/domestic", label: tNav("domestic") },
                { href: "/services/international", label: tNav("international") },
                { href: "/services/international#vietnam-china", label: tNav("corridorVnCn") },
                { href: "/services/international#ocean-freight", label: tNav("corridorOcean") },
                { href: "/services/international#air-freight", label: tNav("corridorAir") },
              ].map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="transition-colors hover:text-[#F5F7FA]"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact & Social */}
          <div className="space-y-4 lg:col-span-3">
            <h3 className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-[#636B78]">
              {tFooter("contactHeading")}
            </h3>
            <ul className="space-y-3 text-xs leading-relaxed text-[#949BA6]">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#636B78]" />
                <div>
                  <span className="font-medium text-[#F5F7FA]">
                    {tFooter("headquartersLabel")}:{" "}
                  </span>
                  {tCommon("hqAddress")}
                </div>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#636B78]" />
                <div>
                  <span className="font-medium text-[#F5F7FA]">
                    {tFooter("hanoiOfficeLabel")}:{" "}
                  </span>
                  {tCommon("hanoiAddress")}
                </div>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-3.5 w-3.5 shrink-0 text-[#636B78]" />
                <a
                  href="mailto:info@uniwave-logistics.com"
                  className="text-[#F5F7FA] transition-colors hover:text-[#FF4D1C]"
                >
                  {tCommon("email")}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-3.5 w-3.5 shrink-0 text-[#636B78]" />
                <a
                  href="tel:+84775764586"
                  className="font-mono text-[#F5F7FA] transition-colors hover:text-[#FF4D1C]"
                >
                  {tCommon("hotline")}
                </a>
              </li>
            </ul>

            <div className="flex flex-wrap gap-2 pt-2">
              {[
                { label: "Facebook", href: "https://www.facebook.com/Uniwavelogistics" },
                { label: "LinkedIn", href: "https://www.linkedin.com/company/uniwave-logistic/" },
                { label: "Zalo", href: "https://zalo.me/3419211667593921528" },
              ].map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded border border-white/[0.1] px-2.5 py-1 text-xs text-[#949BA6] transition-colors hover:border-white/30 hover:text-[#F5F7FA]"
                >
                  {social.label}
                </a>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="mt-14 flex flex-col items-center justify-between gap-4 border-t border-white/[0.08] pt-6 text-xs text-[#636B78] sm:flex-row">
          <p>{tCommon("copyright", { year: currentYear })}</p>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#636B78]">
            VNSGN · VNHPH · CNSHA · SGSIN · USLAX · NLRTM
          </p>
        </div>
      </div>
    </footer>
  );
}
