"use client";

import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, Clock, MapPin } from "lucide-react";
import Image from "next/image";
import { CATEGORIES } from "@/components/brand";
import { ButtonLink } from "@/components/ui/Button";
import { useLang } from "@/context/LanguageContext";
import { landing } from "@/data/landing";

const h = landing.hero;

export default function Hero() {
  const { L, t, isAr, pick, money } = useLang();
  const Arrow = isAr ? ArrowLeft : ArrowRight;
  const enter = (d: number) => ({
    initial: { opacity: 0, y: 24 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.7, delay: d, ease: [0.22, 1, 0.36, 1] as const },
  });

  return (
    <section className="relative overflow-hidden bg-navy-900 text-white">
      <div className="hex-grid absolute inset-0" />
      <div className="absolute -top-40 start-1/3 size-[520px] rounded-full bg-teal-500/25 blur-[120px]" />
      <div className="absolute -bottom-48 -start-24 size-[460px] rounded-full bg-navy-600/50 blur-[110px]" />

      <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-5 pt-32 pb-20 md:px-8 md:pt-40 md:pb-28 lg:grid-cols-[1.1fr_.9fr]">
        <div>
          <motion.div {...enter(0)} className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-[13px] font-medium text-teal-100">
            <span className="size-1.5 rounded-full bg-teal-400" />
            {L(h.eyebrow)}
          </motion.div>
          <motion.h1 {...enter(0.08)} className="mt-6 text-[40px] leading-[1.15] font-bold tracking-tight whitespace-pre-line md:text-6xl md:leading-[1.12]">
            {L(h.title)}
          </motion.h1>
          <motion.p {...enter(0.16)} className="mt-6 max-w-xl text-base leading-relaxed text-white/70 md:text-lg">
            {L(h.sub)}
          </motion.p>
          <motion.div {...enter(0.24)} className="mt-9 flex flex-wrap gap-3">
            <ButtonLink href="/login" variant="accent" size="lg">
              {L(h.primary)}
              <Arrow className="size-4" />
            </ButtonLink>
            <ButtonLink href="#how" variant="light" size="lg">
              {L(h.secondary)}
            </ButtonLink>
          </motion.div>
          <motion.ul {...enter(0.32)} className="mt-10 flex flex-wrap gap-x-6 gap-y-3 text-sm text-white/70">
            {h.points.map((p) => (
              <li key={p.en} className="flex items-center gap-2">
                <span className="grid size-5 place-items-center rounded-full bg-teal-500/20 text-teal-400">
                  <Check className="size-3" strokeWidth={3} />
                </span>
                {L(p)}
              </li>
            ))}
          </motion.ul>
        </div>

        {/* لوحة توضيحية: مثال طلب من المنصة التجريبية (بيانات النموذج نفسها) */}
        <motion.div {...enter(0.2)} className="relative mx-auto w-full max-w-md lg:max-w-none">
          <div className="absolute -top-6 end-4 z-10 grid size-24 place-items-center rounded-[28px] bg-white shadow-2xl shadow-navy-950/40 animate-drift md:size-28">
            <Image src="/brand/mark.png" alt="" width={80} height={80} className="w-[64%]" priority />
          </div>

          <div className="relative rounded-[28px] border border-white/10 bg-white/[0.06] p-3 shadow-2xl shadow-navy-950/50 backdrop-blur-xl">
            <div className="rounded-[22px] bg-white p-5 text-ink md:p-6">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-muted">{pick("طلب جديد", "New request")} · MW-1043</span>
                <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700">{t("pending_provider")}</span>
              </div>
              <div className="mt-5 flex items-center gap-4">
                <div className="grid size-14 place-items-center rounded-2xl bg-gradient-to-br from-teal-600 to-teal-500 text-white">
                  {(() => {
                    const Icon = CATEGORIES[1].icon;
                    return <Icon className="size-6" strokeWidth={1.7} />;
                  })()}
                </div>
                <div>
                  <div className="text-base font-bold">{pick("شاحنة نقل 3 أطنان", "3-ton cargo truck")}</div>
                  <div className="mt-1 flex items-center gap-3 text-xs text-muted">
                    <span className="flex items-center gap-1">
                      <MapPin className="size-3.5" />
                      {pick("صحار", "Sohar")}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="size-3.5" />
                      {pick("يومان", "2 days")}
                    </span>
                  </div>
                </div>
              </div>
              <div className="mt-5 space-y-2.5 border-t border-line pt-4 text-sm">
                <div className="flex justify-between"><span className="text-muted">{t("resourceCost")}</span><b className="tabular-nums">{money(84)}</b></div>
                <div className="flex justify-between"><span className="text-muted">{t("platformCommission")}</span><span className="text-xs text-muted">{pick("تُخصم من المزود", "Deducted from provider")}</span></div>
              </div>
              <div className="mt-5 grid grid-cols-5 gap-1.5">
                {[1, 1, 0, 0, 0].map((on, i) => (
                  <div key={i} className={`h-1.5 rounded-full ${on ? "bg-teal-500" : "bg-line"}`} />
                ))}
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2 p-2 pt-3">
              {CATEGORIES.map(({ type, icon: Icon }) => (
                <div key={type} className="flex items-center justify-center gap-2 rounded-xl bg-white/[0.07] px-2 py-2.5 text-[13px] font-medium text-white/85">
                  <Icon className="size-4 text-teal-400" />
                  {t(type)}
                </div>
              ))}
            </div>
          </div>
          <p className="mt-3 text-center text-[11px] text-white/40">{pick("مثال توضيحي من المنصة التجريبية", "Illustrative example from the demo platform")}</p>
        </motion.div>
      </div>
    </section>
  );
}
