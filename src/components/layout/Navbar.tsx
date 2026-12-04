"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  X,
} from "lucide-react";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { useAuthStore } from "@/stores/auth-store";
import { cn } from "@/lib/utils";
import { LanguageSwitcher } from "./LanguageSwitcher";

/** Dark-native architectural monochrome brand mark integrated directly on #07090D */
function UniwaveMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={cn("h-7 w-7 shrink-0", className)}
    >
      <rect
        x="1"
        y="1"
        width="30"
        height="30"
        rx="4"
        stroke="currentColor"
        strokeOpacity="0.22"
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
  );
}

export function Navbar() {
  const t = useTranslations("nav");
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);

  const { isAuthenticated, user, roles, hydrate, logout } = useAuthStore();

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  const hasAdminRole = roles.includes("Admin") || roles.includes("ContentEditor");

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    router.push("/");
  };

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header className="sticky top-0 z-50 border-b border-white/[0.08] bg-[#07090D]/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Dark-Native Architectural Brand Lockup */}
        <Link
          href="/"
          className="flex items-center gap-3 text-[#F5F7FA] focus:outline-none"
          onClick={() => setMobileOpen(false)}
        >
          <UniwaveMark />
          <div className="flex flex-col leading-none">
            <span className="font-display text-[15px] font-bold tracking-[0.04em] text-[#F5F7FA]">
              UNIWAVE
            </span>
            <span className="mt-0.5 font-mono text-[9px] font-medium uppercase tracking-[0.24em] text-[#636B78]">
              LOGISTICS
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
          {[
            { href: "/", label: t("home") },
            { href: "/about", label: t("about") },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "relative rounded-md px-3 py-2 text-[13px] font-medium transition-colors",
                isActive(item.href)
                  ? "text-[#F5F7FA]"
                  : "text-[#949BA6] hover:text-[#F5F7FA]"
              )}
            >
              {item.label}
              {isActive(item.href) && (
                <span className="absolute bottom-0 left-3 right-3 h-[1.5px] bg-[#FF4D1C]" />
              )}
            </Link>
          ))}

          {/* Services Dropdown */}
          <div
            className="relative"
            onMouseEnter={() => setServicesOpen(true)}
            onMouseLeave={() => setServicesOpen(false)}
          >
            <button
              type="button"
              onClick={() => setServicesOpen((prev) => !prev)}
              className={cn(
                "relative inline-flex items-center gap-1 rounded-md px-3 py-2 text-[13px] font-medium transition-colors",
                isActive("/services")
                  ? "text-[#F5F7FA]"
                  : "text-[#949BA6] hover:text-[#F5F7FA]"
              )}
              aria-expanded={servicesOpen}
            >
              <span>{t("services")}</span>
              <ChevronDown
                className={cn(
                  "h-3.5 w-3.5 transition-transform duration-200",
                  servicesOpen && "rotate-180"
                )}
              />
              {isActive("/services") && (
                <span className="absolute bottom-0 left-3 right-3 h-[1.5px] bg-[#FF4D1C]" />
              )}
            </button>

            {servicesOpen && (
              <div className="absolute left-0 top-full w-64 pt-2">
                <div className="rounded-md border border-white/[0.1] bg-[#0D1017]/98 p-1.5 shadow-2xl backdrop-blur-xl">
                  <Link
                    href="/services"
                    onClick={() => setServicesOpen(false)}
                    className="block rounded px-3 py-2 text-[13px] font-medium text-[#F5F7FA] transition-colors hover:bg-white/[0.05]"
                  >
                    {t("servicesOverview")}
                  </Link>
                  <Link
                    href="/services/domestic"
                    onClick={() => setServicesOpen(false)}
                    className="block rounded px-3 py-2 text-[13px] font-medium text-[#F5F7FA] transition-colors hover:bg-white/[0.05]"
                  >
                    {t("domestic")}
                  </Link>
                  <Link
                    href="/services/international"
                    onClick={() => setServicesOpen(false)}
                    className="block rounded px-3 py-2 text-[13px] font-medium text-[#F5F7FA] transition-colors hover:bg-white/[0.05]"
                  >
                    {t("international")}
                  </Link>
                  <div className="my-1.5 border-t border-white/[0.08]" />
                  {[
                    { href: "/services/international#vietnam-china", label: t("corridorVnCn") },
                    { href: "/services/international#southeast-asia", label: t("corridorSea") },
                    { href: "/services/international#ocean-freight", label: t("corridorOcean") },
                    { href: "/services/international#air-freight", label: t("corridorAir") },
                  ].map((sub) => (
                    <Link
                      key={sub.href}
                      href={sub.href}
                      onClick={() => setServicesOpen(false)}
                      className="block rounded px-3 py-1.5 text-xs text-[#949BA6] transition-colors hover:bg-white/[0.04] hover:text-[#F5F7FA]"
                    >
                      {sub.label}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          {[
            { href: "/quote", label: t("quote") },
            { href: "/tracking", label: t("tracking") },
            { href: "/blog", label: t("blog") },
            { href: "/contact", label: t("contact") },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "relative rounded-md px-3 py-2 text-[13px] font-medium transition-colors",
                isActive(item.href)
                  ? "text-[#F5F7FA]"
                  : "text-[#949BA6] hover:text-[#F5F7FA]"
              )}
            >
              {item.label}
              {isActive(item.href) && (
                <span className="absolute bottom-0 left-3 right-3 h-[1.5px] bg-[#FF4D1C]" />
              )}
            </Link>
          ))}
        </nav>

        {/* Right Utility Controls */}
        <div className="hidden items-center gap-2.5 lg:flex">
          <LanguageSwitcher />

          {isAuthenticated && user ? (
            <div className="flex items-center gap-2">
              {hasAdminRole && (
                <a
                  href={roles.includes("Admin") ? "/admin" : "/admin/blogs"}
                  className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-[#F5F7FA] transition-colors hover:border-[#FF4D1C]/60"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-[#FF4D1C]" />
                  <span>{t("adminPanel")}</span>
                </a>
              )}
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-md border border-white/15 px-3 py-1.5 text-xs font-medium text-[#F5F7FA] transition-colors hover:border-white/35"
              >
                <LayoutDashboard className="h-3.5 w-3.5 text-[#949BA6]" />
                <span className="max-w-[110px] truncate">
                  {user.fullName || t("dashboard")}
                </span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                title={t("signOut")}
                aria-label={t("signOut")}
                className="rounded-md border border-white/[0.1] p-1.5 text-[#949BA6] transition-colors hover:border-white/30 hover:text-[#F5F7FA]"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <Link
              href="/auth"
              className="inline-flex items-center rounded-md bg-[#F5F7FA] px-4 py-1.5 text-xs font-medium text-[#07090D] transition-colors hover:bg-white"
            >
              {t("signIn")}
            </Link>
          )}
        </div>

        {/* Mobile Buttons */}
        <div className="flex items-center gap-2 lg:hidden">
          <LanguageSwitcher />
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? t("closeMenu") : t("openMenu")}
            className="rounded-md border border-white/15 bg-[#0D1017] p-2 text-[#F5F7FA] hover:border-white/35"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-white/[0.08] bg-[#07090D] px-4 pb-6 pt-4 lg:hidden">
          <nav className="flex flex-col gap-1" aria-label={`Mobile navigation (${locale})`}>
            {[
              { href: "/", label: t("home") },
              { href: "/about", label: t("about") },
              { href: "/services", label: t("servicesOverview") },
              { href: "/services/domestic", label: `— ${t("domestic")}` },
              { href: "/services/international", label: `— ${t("international")}` },
              { href: "/quote", label: t("quote") },
              { href: "/tracking", label: t("tracking") },
              { href: "/blog", label: t("blog") },
              { href: "/contact", label: t("contact") },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "rounded-md px-3 py-2.5 text-sm font-medium",
                  isActive(item.href)
                    ? "bg-white/[0.06] text-[#F5F7FA]"
                    : "text-[#949BA6] hover:bg-white/[0.03] hover:text-[#F5F7FA]"
                )}
              >
                {item.label}
              </Link>
            ))}

            <div className="mt-3 border-t border-white/[0.08] pt-3">
              {isAuthenticated && user ? (
                <div className="flex flex-col gap-2">
                  <Link
                    href="/dashboard"
                    onClick={() => setMobileOpen(false)}
                    className="btn-secondary w-full justify-center"
                  >
                    <LayoutDashboard className="h-4 w-4" />
                    <span>{t("dashboard")}</span>
                  </Link>
                  {hasAdminRole && (
                    <a
                      href={roles.includes("Admin") ? "/admin" : "/admin/blogs"}
                      className="btn-secondary w-full justify-center"
                    >
                      <ShieldCheck className="h-4 w-4 text-[#FF4D1C]" />
                      <span>{t("adminPanel")}</span>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="btn-secondary w-full justify-center text-[#949BA6]"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>{t("signOut")}</span>
                  </button>
                </div>
              ) : (
                <Link
                  href="/auth"
                  onClick={() => setMobileOpen(false)}
                  className="btn-primary w-full justify-center"
                >
                  {t("signIn")}
                </Link>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
