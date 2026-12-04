"use client";

import { useCallback, useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  AlertCircle,
  CheckCircle2,
  Edit3,
  ExternalLink,
  Loader2,
  LogOut,
  Package,
  ShieldAlert,
  User,
} from "lucide-react";
import { Link, useRouter } from "@/i18n/navigation";
import { useAuthStore } from "@/stores/auth-store";
import type { OrderSummary, UserProfile } from "@/lib/types";
import { extractApiErrorMessage, formatDateTime, formatVnd } from "@/lib/utils";

const STATUS_BADGE_STYLES: Record<number, string> = {
  0: "border-slate-600/60 bg-slate-800/70 text-slate-200",
  1: "border-amber-400/35 bg-amber-500/15 text-amber-300",
  2: "border-white/[0.1] bg-white/[0.04] text-[#F5F7FA]",
  3: "border-indigo-400/40 bg-indigo-500/15 text-indigo-300",
  4: "border-white/[0.12] bg-white/[0.04] text-[#F5F7FA]",
  5: "border-emerald-400/40 bg-emerald-500/15 text-emerald-300",
  6: "border-rose-400/40 bg-rose-500/15 text-rose-300",
  7: "border-rose-400/30 bg-rose-500/10 text-rose-300",
};

export function DashboardClient() {
  const t = useTranslations("dashboard");
  const tTrack = useTranslations("tracking");
  const tCommon = useTranslations("common");
  const locale = useLocale();
  const router = useRouter();

  const { user, isAuthenticated, initialized, hydrate, setSession, roles, logout } =
    useAuthStore();

  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [address, setAddress] = useState("");
  const [nationality, setNationality] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [saving, setSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [profileErr, setProfileErr] = useState<string | null>(null);

  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersPreconditionMissing, setOrdersPreconditionMissing] = useState(false);

  const syncFormFromProfile = useCallback((profile: UserProfile) => {
    setFullName(profile.fullName || "");
    setPhoneNumber(profile.phoneNumber || "");
    setAddress(profile.address || "");
    setNationality(profile.nationality || "");
  }, []);

  const loadOrders = useCallback(async () => {
    setOrdersLoading(true);
    setOrdersPreconditionMissing(false);
    try {
      const response = await fetch("/api/proxy/orders/my", {
        method: "GET",
        credentials: "same-origin",
        cache: "no-store",
      });

      if (response.status === 428) {
        setOrdersPreconditionMissing(true);
        setOrders([]);
        return;
      }

      if (!response.ok) {
        setOrders([]);
        return;
      }

      const data = (await response.json()) as OrderSummary[];
      setOrders(Array.isArray(data) ? data : []);
    } catch {
      setOrders([]);
    } finally {
      setOrdersLoading(false);
    }
  }, []);

  useEffect(() => {
    void hydrate(true);
  }, [hydrate]);

  useEffect(() => {
    if (!initialized) return;
    if (!isAuthenticated || !user) {
      router.replace(`/auth?redirect=/${locale}/dashboard`);
      return;
    }

    syncFormFromProfile(user);
    if (user.isProfileComplete) {
      void loadOrders();
    } else {
      setOrdersPreconditionMissing(true);
    }
  }, [initialized, isAuthenticated, user, locale, router, syncFormFromProfile, loadOrders]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    setProfileErr(null);

    if (newPassword && newPassword !== confirmPassword) {
      setProfileErr(t("passwordMismatch"));
      return;
    }

    setSaving(true);
    try {
      const response = await fetch("/api/proxy/auth/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          fullName: fullName.trim(),
          phoneNumber: phoneNumber.trim(),
          address: address.trim(),
          nationality: nationality.trim() || undefined,
          ...(newPassword
            ? {
                currentPassword,
                newPassword,
              }
            : {}),
        }),
      });

      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        setProfileErr(extractApiErrorMessage(payload, "Unable to update profile."));
        return;
      }

      const updated = payload as UserProfile;
      setSession({ user: updated, roles });
      syncFormFromProfile(updated);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setEditing(false);
      setProfileMsg(t("profileUpdated"));

      if (updated.isProfileComplete) {
        void loadOrders();
      }
    } catch {
      setProfileErr("Unable to save profile changes right now.");
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    router.push("/");
  };

  const getStatusLabel = (statusCode: number) => {
    const key = String(statusCode);
    if (["0", "1", "2", "3", "4", "5", "6", "7", "8"].includes(key)) {
      return tTrack(`status.${key as "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8"}`);
    }
    return `Status ${statusCode}`;
  };

  if (!initialized || !user) {
    return (
      <div className="flex min-h-[360px] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[#FF4D1C]" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header Row */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="blueprint-badge">{t("eyebrow")}</span>
          <h1 className="mt-3 font-display text-3xl font-bold text-white sm:text-4xl">
            {t("welcome", { name: user.fullName || user.email })}
          </h1>
          <p className="mt-1.5 text-sm text-slate-300">{t("subtitle")}</p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="btn-secondary self-start border-rose-500/30 text-rose-300 hover:border-rose-400/60 hover:bg-rose-500/10 sm:self-auto"
        >
          <LogOut className="h-4 w-4" />
          <span>{t("signOut")}</span>
        </button>
      </div>

      {/* Incomplete Profile Alert */}
      {(!user.isProfileComplete || ordersPreconditionMissing) && (
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-amber-400/35 bg-amber-500/10 p-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
            <div>
              <h2 className="font-display text-base font-bold text-amber-200">
                {t("completeProfileTitle")}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-amber-100/80 sm:text-sm">
                {t("completeProfileDesc")}
              </p>
            </div>
          </div>
          {!editing && (
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="btn-primary shrink-0 self-start sm:self-auto"
            >
              {t("completeProfileCta")}
            </button>
          )}
        </div>
      )}

      {/* Main Grid: Profile + Orders */}
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Profile Panel */}
        <section className="glass-card p-6 sm:p-7 lg:col-span-5">
          <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.1] bg-white/[0.04] text-[#F5F7FA]">
                <User className="h-4 w-4" />
              </div>
              <h2 className="font-display text-lg font-bold text-white">
                {t("profileTitle")}
              </h2>
            </div>

            {!editing && (
              <button
                type="button"
                onClick={() => {
                  setEditing(true);
                  setProfileMsg(null);
                  setProfileErr(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-[#F5F7FA] hover:bg-white/[0.04]"
              >
                <Edit3 className="h-3.5 w-3.5" />
                <span>{t("editProfile")}</span>
              </button>
            )}
          </div>

          {profileMsg && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-200">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
              <span>{profileMsg}</span>
            </div>
          )}

          {profileErr && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
              <span>{profileErr}</span>
            </div>
          )}

          {!editing ? (
            <dl className="mt-5 space-y-4 text-sm">
              <div>
                <dt className="text-xs uppercase tracking-wider text-slate-400">
                  {t("fullName")}
                </dt>
                <dd className="mt-1 font-medium text-white">
                  {user.fullName || tCommon("dash")}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-slate-400">
                  {t("email")}
                </dt>
                <dd className="mt-1 font-mono text-xs text-[#F5F7FA]">{user.email}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-slate-400">
                  {t("phone")}
                </dt>
                <dd className="mt-1 text-slate-200">
                  {user.phoneNumber || tCommon("dash")}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-slate-400">
                  {t("address")}
                </dt>
                <dd className="mt-1 text-slate-200">
                  {user.address || tCommon("dash")}
                </dd>
              </div>
              <div className="grid grid-cols-2 gap-4 pt-1">
                <div>
                  <dt className="text-xs uppercase tracking-wider text-slate-400">
                    {t("nationality")}
                  </dt>
                  <dd className="mt-1 text-slate-200">
                    {user.nationality || tCommon("dash")}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-wider text-slate-400">
                    {t("tier")}
                  </dt>
                  <dd className="mt-1">
                    <span className="inline-flex rounded-full border border-white/[0.1] bg-white/[0.04] px-2.5 py-0.5 text-xs font-semibold text-[#F5F7FA]">
                      {user.tier || "Bronze"}
                    </span>
                  </dd>
                </div>
              </div>
            </dl>
          ) : (
            <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-300">
                  {t("fullName")}
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="input-blueprint"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-300">
                  {t("phone")}
                </label>
                <input
                  type="tel"
                  required
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  className="input-blueprint"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-300">
                  {t("address")}
                </label>
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="input-blueprint"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-300">
                  {t("nationality")}
                </label>
                <input
                  type="text"
                  value={nationality}
                  onChange={(e) => setNationality(e.target.value)}
                  className="input-blueprint"
                />
              </div>

              <div className="border-t border-white/[0.08] pt-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#F5F7FA]">
                  {t("passwordSectionTitle")}
                </p>
                <p className="mt-1 text-xs text-slate-400">{t("passwordHint")}</p>
                <div className="mt-3 space-y-3">
                  <input
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder={t("currentPassword")}
                    className="input-blueprint"
                  />
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder={t("newPassword")}
                    className="input-blueprint"
                  />
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder={t("confirmPassword")}
                    className="input-blueprint"
                  />
                </div>
              </div>

              <div className="flex gap-2.5 pt-2">
                <button type="submit" disabled={saving} className="btn-primary flex-1">
                  {saving ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>{t("saving")}</span>
                    </>
                  ) : (
                    <span>{t("saveChanges")}</span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditing(false);
                    syncFormFromProfile(user);
                  }}
                  className="btn-secondary"
                >
                  {tCommon("cancel")}
                </button>
              </div>
            </form>
          )}
        </section>

        {/* Orders Table */}
        <section className="glass-card p-6 sm:p-7 lg:col-span-7">
          <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.1] bg-white/[0.04] text-[#F5F7FA]">
                <Package className="h-4 w-4" />
              </div>
              <div>
                <h2 className="font-display text-lg font-bold text-white">
                  {t("ordersTitle")}
                </h2>
                <p className="text-xs text-slate-400">{t("ordersSubtitle")}</p>
              </div>
            </div>
          </div>

          {ordersLoading ? (
            <div className="flex items-center justify-center gap-2 py-14 text-sm text-slate-400">
              <Loader2 className="h-5 w-5 animate-spin text-[#FF4D1C]" />
              <span>{t("ordersLoading")}</span>
            </div>
          ) : orders.length === 0 ? (
            <div className="py-12 text-center">
              <Package className="mx-auto h-10 w-10 text-slate-600" />
              <p className="mt-3 text-sm text-slate-400">{t("ordersEmpty")}</p>
              <Link href="/quote" className="btn-primary mt-5">
                {t("ordersEmptyCta")}
              </Link>
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[540px] border-collapse text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-white/[0.08] text-[11px] uppercase tracking-wider text-slate-400">
                    <th className="py-3 pr-3">{t("colOrderCode")}</th>
                    <th className="py-3 px-3">{t("colCreatedAt")}</th>
                    <th className="py-3 px-3">{t("colStatus")}</th>
                    <th className="py-3 px-3">{t("colPrice")}</th>
                    <th className="py-3 pl-3 text-right">{t("colAction")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.08]">
                  {orders.map((order) => (
                    <tr key={order.id} className="hover:bg-white/[0.03]">
                      <td className="py-3.5 pr-3">
                        <p className="font-mono text-xs font-semibold text-[#F5F7FA]">
                          {order.orderCode}
                        </p>
                        <p className="mt-0.5 max-w-[180px] truncate text-[11px] text-slate-400">
                          {order.pickupAddress} → {order.dropoffAddress}
                        </p>
                      </td>
                      <td className="py-3.5 px-3 text-xs text-slate-300">
                        {formatDateTime(order.createdAt, locale)}
                      </td>
                      <td className="py-3.5 px-3">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                            STATUS_BADGE_STYLES[order.currentStatus] ||
                            STATUS_BADGE_STYLES[0]
                          }`}
                        >
                          {getStatusLabel(order.currentStatus)}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 font-mono text-xs text-white">
                        {formatVnd(order.finalPrice ?? order.estimatedPrice, locale)}
                      </td>
                      <td className="py-3.5 pl-3 text-right">
                        <Link
                          href={`/tracking?code=${encodeURIComponent(order.orderCode)}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-white/[0.1] bg-white/[0.04] px-2.5 py-1 text-xs font-semibold text-[#F5F7FA] hover:bg-white/[0.04]"
                        >
                          <span>{t("trackAction")}</span>
                          <ExternalLink className="h-3 w-3" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
