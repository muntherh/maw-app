"use client";

import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import Image from "next/image";
import { CATEGORIES } from "@/components/brand";
import { ButtonLink } from "@/components/ui/Button";
import { useLang } from "@/context/LanguageContext";
import { landing } from "@/data/landing";
import type { DictKey } from "@/data/i18n";

const h = landing.hero;

export default function Hero() {
  const { L, t, isAr } = useLang();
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

        {/* لوحة الهوية: الشعار والفئات الثلاث فقط — بدون طلبات أو أسعار أو مدن افتراضية */}
        <motion.div {...enter(0.2)} className="relative mx-auto w-full max-w-md">
          <div className="relative rounded-[32px] border border-white/10 bg-white/[0.06] p-6 shadow-2xl shadow-navy-950/50 backdrop-blur-xl md:p-8">
            <div className="mx-auto grid size-32 place-items-center rounded-[32px] bg-white shadow-xl shadow-navy-950/40 animate-drift md:size-36">
              <Image src="/brand/mark.png" alt="مَورِد" width={110} height={110} className="w-[66%]" priority />
            </div>
            <div className="mt-8 space-y-3">
              {CATEGORIES.map(({ type, icon: Icon }) => (
                <div key={type} className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-3.5">
                  <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-teal-500/15 text-teal-400">
                    <Icon className="size-5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-white">{t(type)}</div>
                    <div className="text-xs leading-relaxed text-white/60">{t(`${type}Desc` as DictKey)}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
