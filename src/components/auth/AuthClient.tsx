"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import {
  AlertCircle,
  CheckCircle2,
  KeyRound,
  Loader2,
  LogIn,
  UserPlus,
} from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { useAuthStore } from "@/stores/auth-store";
import { cn, extractApiErrorMessage, isSafeRedirectPath } from "@/lib/utils";

type AuthTab = "login" | "register" | "forgot";

export function AuthClient() {
  const t = useTranslations("auth");
  const locale = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { hydrate } = useAuthStore();

  const initialTab =
    searchParams.get("tab") === "register"
      ? "register"
      : searchParams.get("tab") === "forgot"
        ? "forgot"
        : "login";

  const [tab, setTab] = useState<AuthTab>(initialTab);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const resetAlerts = () => {
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    resetAlerts();
    setLoading(true);

    try {
      const response = await fetch("/api/session/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ email: email.trim(), password }),
      });

      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        setErrorMsg(extractApiErrorMessage(payload, t("errorGeneric")));
        return;
      }

      await hydrate(true);

      const roles: string[] = Array.isArray(payload?.roles) ? payload.roles : [];
      const redirectParam = searchParams.get("redirect");

      if (isSafeRedirectPath(redirectParam)) {
        if (redirectParam.startsWith("/admin")) {
          window.location.href = redirectParam;
        } else {
          window.location.href = redirectParam;
        }
        return;
      }

      if (roles.includes("Admin")) {
        window.location.href = "/admin";
        return;
      }
      if (roles.includes("ContentEditor")) {
        window.location.href = "/admin/blogs";
        return;
      }

      router.push("/dashboard");
    } catch {
      setErrorMsg(t("errorGeneric"));
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    resetAlerts();

    if (!acceptedTerms) {
      setErrorMsg(t("errorTerms"));
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/session/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          password,
          fullName: fullName.trim() || undefined,
          phoneNumber: phoneNumber.trim() || undefined,
        }),
      });

      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        setErrorMsg(extractApiErrorMessage(payload, t("errorGeneric")));
        return;
      }

      setSuccessMsg(t("registerSuccess"));
      setTab("login");
      setPassword("");
    } catch {
      setErrorMsg(t("errorGeneric"));
    } finally {
      setLoading(false);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    resetAlerts();
    setLoading(true);

    try {
      const response = await fetch("/api/proxy/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });

      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        setErrorMsg(extractApiErrorMessage(payload, t("errorGeneric")));
        return;
      }

      setSuccessMsg(t("forgotSuccess"));
    } catch {
      setErrorMsg(t("errorGeneric"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md">
      <div className="glass-card overflow-hidden p-7 sm:p-8" data-locale={locale}>
        {/* Tab Switcher */}
        {tab !== "forgot" && (
          <div className="mb-6 grid grid-cols-2 gap-1.5 rounded-xl border border-white/[0.08] bg-[#07090D] p-1">
            <button
              type="button"
              onClick={() => {
                setTab("login");
                resetAlerts();
              }}
              className={cn(
                "flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold transition-all",
                tab === "login"
                  ? "bg-white/[0.04] text-[#F5F7FA] shadow-sm"
                  : "text-slate-400 hover:text-slate-200"
              )}
            >
              <LogIn className="h-4 w-4" />
              <span>{t("tabLogin")}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setTab("register");
                resetAlerts();
              }}
              className={cn(
                "flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold transition-all",
                tab === "register"
                  ? "bg-white/[0.04] text-[#F5F7FA] shadow-sm"
                  : "text-slate-400 hover:text-slate-200"
              )}
            >
              <UserPlus className="h-4 w-4" />
              <span>{t("tabRegister")}</span>
            </button>
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div
            role="status"
            className="mb-5 flex items-start gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Login Form */}
        {tab === "login" && (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label
                htmlFor="login-email"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300"
              >
                {t("emailLabel")}
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t("emailPlaceholder")}
                className="input-blueprint"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="login-password"
                  className="text-xs font-semibold uppercase tracking-wider text-slate-300"
                >
                  {t("passwordLabel")}
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setTab("forgot");
                    resetAlerts();
                  }}
                  className="text-xs font-medium text-[#FF4D1C] hover:text-[#FF4D1C]"
                >
                  {t("forgotLink")}
                </button>
              </div>
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t("passwordPlaceholder")}
                className="input-blueprint"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary mt-2 w-full py-3.5"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>{t("loggingIn")}</span>
                </>
              ) : (
                <span>{t("loginButton")}</span>
              )}
            </button>

            <p className="pt-2 text-center text-xs text-slate-400">
              {t("noAccount")}{" "}
              <button
                type="button"
                onClick={() => {
                  setTab("register");
                  resetAlerts();
                }}
                className="font-semibold text-[#FF4D1C] hover:text-[#FF4D1C]"
              >
                {t("tabRegister")}
              </button>
            </p>
          </form>
        )}

        {/* Register Form */}
        {tab === "register" && (
          <form onSubmit={handleRegister} className="space-y-4">
            <div>
              <label
                htmlFor="reg-fullname"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300"
              >
                {t("fullNameLabel")}
              </label>
              <input
                id="reg-fullname"
                type="text"
                autoComplete="name"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={t("fullNamePlaceholder")}
                className="input-blueprint"
              />
            </div>

            <div>
              <label
                htmlFor="reg-email"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300"
              >
                {t("emailLabel")}
              </label>
              <input
                id="reg-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t("emailPlaceholder")}
                className="input-blueprint"
              />
            </div>

            <div>
              <label
                htmlFor="reg-phone"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300"
              >
                {t("phoneLabel")}
              </label>
              <input
                id="reg-phone"
                type="tel"
                autoComplete="tel"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder={t("phonePlaceholder")}
                className="input-blueprint"
              />
            </div>

            <div>
              <label
                htmlFor="reg-password"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300"
              >
                {t("passwordLabel")}
              </label>
              <input
                id="reg-password"
                type="password"
                autoComplete="new-password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t("passwordPlaceholder")}
                className="input-blueprint"
              />
            </div>

            <label className="flex items-start gap-2.5 text-xs text-slate-300">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-600 bg-slate-900 text-[#FF4D1C] focus:ring-[#FF4D1C]"
              />
              <span>{t("agreeTerms")}</span>
            </label>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full py-3.5"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>{t("registering")}</span>
                </>
              ) : (
                <span>{t("registerButton")}</span>
              )}
            </button>

            <p className="pt-2 text-center text-xs text-slate-400">
              {t("haveAccount")}{" "}
              <button
                type="button"
                onClick={() => {
                  setTab("login");
                  resetAlerts();
                }}
                className="font-semibold text-[#FF4D1C] hover:text-[#FF4D1C]"
              >
                {t("tabLogin")}
              </button>
            </p>
          </form>
        )}

        {/* Forgot Password Form */}
        {tab === "forgot" && (
          <form onSubmit={handleForgot} className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.1] bg-white/[0.04] text-[#F5F7FA]">
                <KeyRound className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-lg font-bold text-white">
                  {t("forgotTitle")}
                </h2>
                <p className="text-xs text-slate-400">{t("forgotSubtitle")}</p>
              </div>
            </div>

            <div>
              <label
                htmlFor="forgot-email"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300"
              >
                {t("emailLabel")}
              </label>
              <input
                id="forgot-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t("emailPlaceholder")}
                className="input-blueprint"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full py-3.5"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>{t("sendingReset")}</span>
                </>
              ) : (
                <span>{t("forgotButton")}</span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setTab("login");
                resetAlerts();
              }}
              className="w-full pt-2 text-center text-xs font-semibold text-[#FF4D1C] hover:text-[#FF4D1C]"
            >
              {t("backToLogin")}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
