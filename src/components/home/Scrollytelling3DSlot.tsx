import { getTranslations } from "next-intl/server";
import { Box, FileCheck2, Layers, Truck } from "lucide-react";

/**
 * Phase 3 Multimodal Scrollytelling Slot.
 * Pairs narrative freight milestones on the left with a sticky 3D stage anchor on the right.
 */
export async function Scrollytelling3DSlot() {
  const t = await getTranslations("home");

  const stages = [
    {
      icon: Box,
      title: t("scrollyStep1Title"),
      desc: t("scrollyStep1Desc"),
      code: "STAGE-01 // CONSOLIDATION",
    },
    {
      icon: FileCheck2,
      title: t("scrollyStep2Title"),
      desc: t("scrollyStep2Desc"),
      code: "STAGE-02 // CUSTOMS",
    },
    {
      icon: Truck,
      title: t("scrollyStep3Title"),
      desc: t("scrollyStep3Desc"),
      code: "STAGE-03 // TRANSIT & POD",
    },
  ];

  return (
    <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <span className="blueprint-badge">{t("scrollyEyebrow")}</span>
        <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
          {t("scrollyTitle")}
        </h2>
        <p className="mt-3 text-base leading-relaxed text-slate-300">
          {t("scrollySubtitle")}
        </p>
      </div>

      <div className="mt-12 grid gap-8 lg:grid-cols-12 lg:items-start">
        {/* Narrative Steps */}
        <div className="space-y-4 lg:col-span-6">
          {stages.map((stage) => {
            const Icon = stage.icon;
            return (
              <div key={stage.code} className="glass-card-hover p-6">
                <div className="flex items-start gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-cyan-400/30 bg-cyan-500/10 text-cyan-300">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-widest text-cyan-400">
                      {stage.code}
                    </p>
                    <h3 className="mt-1 font-display text-lg font-semibold text-white">
                      {stage.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-300">
                      {stage.desc}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Sticky 3D Stage Anchor */}
        <div
          data-slot="scrollytelling-3d"
          className="relative flex min-h-[380px] flex-col justify-between overflow-hidden rounded-3xl border border-cyan-400/25 bg-[#081026]/90 p-6 lg:sticky lg:top-24 lg:col-span-6 lg:min-h-[430px]"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-blueprint-grid bg-grid-sm opacity-60"
          />
          <div className="relative z-10 flex items-center justify-between">
            <span className="inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-slate-950/75 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-cyan-300">
              <Layers className="h-3.5 w-3.5" />
              {t("scrollySlotBadge")}
            </span>
            <span className="font-mono text-[11px] text-slate-400">
              40HC · SEA · AIR · ROAD
            </span>
          </div>

          <div className="relative z-10 my-auto py-8 text-center">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl border border-cyan-400/30 bg-cyan-500/10 text-cyan-300 shadow-[0_0_40px_-10px_rgba(34,211,238,0.65)]">
              <Box className="h-10 w-10" strokeWidth={1.4} />
            </div>
            <h3 className="mt-5 font-display text-xl font-bold text-white">
              {t("scrollySlotTitle")}
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-300">
              {t("scrollySlotDesc")}
            </p>
          </div>

          <div className="relative z-10 flex items-center justify-between border-t border-cyan-400/15 pt-4 font-mono text-[11px] text-slate-400">
            <span>PIPELINE SYNC: READY</span>
            <span className="text-cyan-300">WEBGL2 / R3F v9 TARGET</span>
          </div>
        </div>
      </div>
    </section>
  );
}
