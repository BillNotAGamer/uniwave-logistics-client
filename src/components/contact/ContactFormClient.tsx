"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { z } from "zod";
import { CheckCircle2, Loader2, Send, AlertCircle } from "lucide-react";
import { extractApiErrorMessage } from "@/lib/utils";

export function ContactFormClient() {
  const t = useTranslations("contact");

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const schema = z.object({
    name: z.string().trim().min(2, t("validationName")),
    phone: z.string().trim().min(7, t("validationPhone")),
    email: z.string().trim().email(t("validationEmail")),
    message: z.string().trim().min(10, t("validationMessage")),
  });

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrorMsg(null);

    const parsed = schema.safeParse({ name, phone, email, message });
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      setErrorMsg(firstIssue?.message || t("errorGeneric"));
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/proxy/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...parsed.data,
          source: "uniwave-web-v2-contact",
        }),
      });

      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        setErrorMsg(extractApiErrorMessage(payload, t("errorGeneric")));
        return;
      }

      setSubmitted(true);
      setName("");
      setPhone("");
      setEmail("");
      setMessage("");
    } catch {
      setErrorMsg(t("errorGeneric"));
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="glass-card p-8 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-400/30 bg-emerald-500/15 text-emerald-300">
          <CheckCircle2 className="h-7 w-7" />
        </div>
        <h2 className="mt-4 font-display text-2xl font-bold text-white">
          {t("successTitle")}
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-300">
          {t("successMessage")}
        </p>
        <button
          type="button"
          onClick={() => setSubmitted(false)}
          className="btn-secondary mt-6"
        >
          {t("formTitle")}
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="glass-card space-y-5 p-7 sm:p-8" noValidate>
      <div>
        <h2 className="font-display text-2xl font-bold text-white">
          {t("formTitle")}
        </h2>
        <p className="mt-1 text-sm text-slate-400">{t("formSubtitle")}</p>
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

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="contact-name"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300"
          >
            {t("nameLabel")}
          </label>
          <input
            id="contact-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t("namePlaceholder")}
            className="input-blueprint"
          />
        </div>

        <div>
          <label
            htmlFor="contact-phone"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300"
          >
            {t("phoneLabelInput")}
          </label>
          <input
            id="contact-phone"
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder={t("phonePlaceholder")}
            className="input-blueprint"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="contact-email"
          className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300"
        >
          {t("emailLabelInput")}
        </label>
        <input
          id="contact-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={t("emailPlaceholder")}
          className="input-blueprint"
        />
      </div>

      <div>
        <label
          htmlFor="contact-message"
          className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300"
        >
          {t("messageLabel")}
        </label>
        <textarea
          id="contact-message"
          rows={5}
          required
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={t("messagePlaceholder")}
          className="input-blueprint resize-y"
        />
      </div>

      <button type="submit" disabled={submitting} className="btn-primary w-full py-3.5">
        {submitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>{t("submitting")}</span>
          </>
        ) : (
          <>
            <Send className="h-4 w-4" />
            <span>{t("submitButton")}</span>
          </>
        )}
      </button>
    </form>
  );
}
