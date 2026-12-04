"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { AlertCircle, CheckCircle2, KeyRound, Loader2 } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { extractApiErrorMessage } from "@/lib/utils";

type ValidationState = "checking" | "valid" | "invalid" | "success";

export function ResetPasswordClient() {
  const t = useTranslations("resetPassword");
  const searchParams = useSearchParams();

  const token = searchParams.get("token")?.trim() || "";
  const email = searchParams.get("email")?.trim() || "";

  const [state, setState] = useState<ValidationState>("checking");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function validateToken() {
      if (!token || !email) {
        if (active) setState("invalid");
        return;
      }
      try {
        const query = new URLSearchParams({ token, email });
        const response = await fetch(
          `/api/proxy/auth/reset-password/validate?${query.toString()}`,
          { cache: "no-store" }
        );
        const payload = (await response.json().catch(() => null)) as {
          isValid?: boolean;
        } | null;

        if (!active) return;
        setState(response.ok && payload?.isValid ? "valid" : "invalid");
      } catch {
        if (active) setState("invalid");
      }
    }

    void validateToken();
    return () => {
      active = false;
    };
  }, [token, email]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (newPassword !== confirmPassword) {
      setErrorMsg(t("mismatchError"));
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/proxy/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          resetToken: token,
          newPassword,
          confirmPassword,
        }),
      });

      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        setErrorMsg(extractApiErrorMessage(payload, t("errorGeneric")));
        return;
      }

      setState("success");
    } catch {
      setErrorMsg(t("errorGeneric"));
    } finally {
      setSubmitting(false);
    }
  };

  if (state === "checking") {
    return (
      <div className="glass-card mx-auto max-w-md p-8 text-center">
        <Loader2 className="mx-auto h-8 w-8 animate-spin text-[#FF4D1C]" />
        <p className="mt-4 text-sm text-slate-300">{t("validating")}</p>
      </div>
    );
  }

  if (state === "invalid") {
    return (
      <div className="glass-card mx-auto max-w-md p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-400">
          <AlertCircle className="h-6 w-6" />
        </div>
        <h2 className="mt-4 font-display text-xl font-bold text-white">
          {t("invalidTitle")}
        </h2>
        <p className="mt-2 text-sm text-slate-400">{t("invalidDesc")}</p>
        <div className="mt-6">
          <Link href="/auth?tab=forgot" className="btn-primary w-full justify-center">
            {t("requestNewLink")}
          </Link>
        </div>
      </div>
    );
  }

  if (state === "success") {
    return (
      <div className="glass-card mx-auto max-w-md p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <h2 className="mt-4 font-display text-xl font-bold text-white">
          {t("successTitle")}
        </h2>
        <p className="mt-2 text-sm text-slate-300">{t("successDesc")}</p>
        <div className="mt-6">
          <Link href="/auth" className="btn-primary w-full justify-center">
            {t("goToLogin")}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="glass-card mx-auto max-w-md space-y-4 p-7 sm:p-8"
    >
      <div className="flex items-center gap-3 pb-1">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.1] bg-white/[0.04] text-[#F5F7FA]">
          <KeyRound className="h-5 w-5" />
        </div>
        <p className="truncate font-mono text-xs text-slate-300">{email}</p>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div>
        <label
          htmlFor="reset-new-password"
          className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300"
        >
          {t("newPasswordLabel")}
        </label>
        <input
          id="reset-new-password"
          type="password"
          required
          minLength={8}
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          placeholder={t("newPasswordPlaceholder")}
          className="input-blueprint"
        />
      </div>

      <div>
        <label
          htmlFor="reset-confirm-password"
          className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300"
        >
          {t("confirmPasswordLabel")}
        </label>
        <input
          id="reset-confirm-password"
          type="password"
          required
          minLength={8}
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          placeholder={t("confirmPasswordPlaceholder")}
          className="input-blueprint"
        />
      </div>

      <p className="text-xs leading-relaxed text-slate-400">{t("policyHint")}</p>

      <button type="submit" disabled={submitting} className="btn-primary w-full py-3.5">
        {submitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>{t("submitting")}</span>
          </>
        ) : (
          <span>{t("submitButton")}</span>
        )}
      </button>
    </form>
  );
}
