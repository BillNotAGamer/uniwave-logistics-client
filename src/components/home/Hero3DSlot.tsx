import { getTranslations } from "next-intl/server";
import { Compass, Globe2, Radio } from "lucide-react";

/**
 * Phase 3 3D Hero Viewport Slot.
 * Preserves exact responsive bounding dimensions and telemetry HUD overlay
 * so React Three Fiber's Global Corridor Globe drops in without layout shift.
 */
export async function Hero3DSlot() {
  const t = await getTranslations("home");

  return (
    <div
      data-slot="hero-3d"
      className="relative flex min-h-[380px] flex-col justify-between overflow-hidden rounded-3xl border border-cyan-400/25 bg-[#081026]/90 p-6 shadow-[0_24px_80px_-24px_rgba(6,182,212,0.45)] sm:min-h-[440px] lg:min-h-[500px]"
    >
      {/* Blueprint coordinate grid & glowing radar rings */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-blueprint-grid bg-grid-sm opacity-70"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-cyan-500/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-blue-600/20 blur-3xl"
      />

      {/* Stylized orbital blueprint graphic */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center"
      >
        <div className="relative h-64 w-64 sm:h-72 sm:w-72">
          <div className="absolute inset-0 rounded-full border border-cyan-400/25" />
          <div className="absolute inset-5 rounded-full border border-dashed border-cyan-400/25" />
          <div className="absolute inset-12 rounded-full border border-blue-400/30" />
          <div className="absolute inset-0 flex items-center justify-center">
            <Globe2 className="h-24 w-24 text-cyan-400/35" strokeWidth={1} />
          </div>
          {/* Pulsing corridor nodes */}
          <span className="absolute left-6 top-16 h-2.5 w-2.5 rounded-full bg-cyan-400 shadow-[0_0_16px_rgba(34,211,238,0.95)]" />
          <span className="absolute right-8 top-12 h-2 w-2 rounded-full bg-blue-400 shadow-[0_0_14px_rgba(59,130,246,0.95)]" />
          <span className="absolute bottom-14 right-10 h-2.5 w-2.5 rounded-full bg-amber-400 shadow-[0_0_14px_rgba(251,191,36,0.95)]" />
        </div>
      </div>

      {/* Top HUD Bar */}
      <div className="relative z-10 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-slate-950/75 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-cyan-300">
          <Radio className="h-3.5 w-3.5 animate-pulse text-cyan-400" />
          {t("heroSlotBadge")}
        </span>
        <span className="hidden rounded-md border border-slate-700/80 bg-slate-950/80 px-2.5 py-1 font-mono text-[11px] text-slate-400 sm:inline-block">
          10.8398° N, 106.8422° E
        </span>
      </div>

      {/* Center Caption */}
      <div className="relative z-10 my-auto max-w-md py-6">
        <div className="inline-flex items-center gap-2 text-cyan-300">
          <Compass className="h-4 w-4" />
          <span className="font-mono text-xs uppercase tracking-widest">
            R3F STAGE READY
          </span>
        </div>
        <h2 className="mt-2 font-display text-xl font-bold text-white sm:text-2xl">
          {t("heroSlotTitle")}
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
          {t("heroSlotDesc")}
        </p>
      </div>

      {/* Bottom Telemetry Strip */}
      <div className="relative z-10 grid grid-cols-3 gap-2 rounded-2xl border border-cyan-400/20 bg-slate-950/80 p-3 backdrop-blur-md">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
            {t("heroTelemetryOrigin")}
          </p>
          <p className="mt-0.5 font-mono text-xs font-semibold text-cyan-300">
            {t("heroTelemetryOriginVal")}
          </p>
        </div>
        <div>
          <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
            {t("heroTelemetryLanes")}
          </p>
          <p className="mt-0.5 font-mono text-xs font-semibold text-white">
            {t("heroTelemetryLanesVal")}
          </p>
        </div>
        <div>
          <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
            {t("heroTelemetryStatus")}
          </p>
          <p className="mt-0.5 font-mono text-xs font-semibold text-emerald-400">
            {t("heroTelemetryStatusVal")}
          </p>
        </div>
      </div>
    </div>
  );
}
