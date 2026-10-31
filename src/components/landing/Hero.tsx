"use client";

import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowLeft, ArrowRight, ArrowDown } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { CATEGORIES, NodeGlyph } from "@/components/brand";
import ResourceNetwork from "@/components/motion/ResourceNetwork";
import { ButtonLink } from "@/components/ui/Button";
import { useLang } from "@/context/LanguageContext";
import { landing } from "@/data/landing";
import type { Category } from "@/lib/domain/types";

const h = landing.hero;
const EASE = [0.16, 1, 0.3, 1] as const;

export default function Hero() {
  const { L, isAr } = useLang();
  const section = useRef<HTMLElement>(null);
  const [hover, setHover] = useState<Category | null>(null);
  const [pinned, setPinned] = useState<Category | null>(null);
  const focus = hover ?? pinned;
  const Arrow = isAr ? ArrowLeft : ArrowRight;

  // المركز في الجهة المقابلة للنص، وينعكس مع اتجاه اللغة
  const desktop = useMemo(() => ({ hubX: isAr ? 0.27 : 0.73, hubY: 0.54, radius: 0.31 }), [isAr]);
  const mobile = useMemo(() => ({ hubX: 0.5, hubY: 0.5, radius: 0.47 }), []);

  // سرد مرتبط بالتمرير: النص يرتفع ببطء والشبكة تخفت أثناء مغادرة البطل (transform/opacity فقط)
  const reduce = useRef(false);
  useEffect(() => {
    reduce.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);
  const { scrollYProgress } = useScroll({ target: section, offset: ["start start", "end start"] });
  const textY = useTransform(scrollYProgress, (p) => (reduce.current ? 0 : p * -70));
  const netOpacity = useTransform(scrollYProgress, (p) => (reduce.current ? 1 : 1 - p * 0.7));

  const enter = (d: number) => ({
    initial: { opacity: 0, y: 18 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.8, delay: d, ease: EASE },
  });

  return (
    <section ref={section} className="on-dark relative isolate overflow-hidden bg-navy-900 text-white" aria-labelledby="hero-title">
      {/* إضاءة عميقة خلف المركز — تدرج دائري واحد بدل طبقات زجاجية */}
      <div
        className="absolute inset-0 -z-10"
        style={{ background: `radial-gradient(60% 70% at ${desktop.hubX * 100}% ${desktop.hubY * 100}%, #173b74 0%, rgba(10,31,69,0) 70%), linear-gradient(180deg, #0a1f45 0%, #071733 100%)` }}
        aria-hidden
      />

      <motion.div style={{ opacity: netOpacity }} className="absolute inset-0 hidden lg:block">
        <ResourceNetwork className="size-full" config={desktop} focus={focus} pointerTarget={section} label={L(h.aria)} markSize={60} />
      </motion.div>
      {/* ستارة خفيفة خلف عمود النص لضمان وضوح القراءة */}
      <div className="pointer-events-none absolute inset-y-0 start-0 hidden w-[58%] from-navy-900 via-navy-900/70 to-transparent lg:block ltr:bg-gradient-to-r rtl:bg-gradient-to-l" aria-hidden />

      <div className="pointer-events-none relative mx-auto flex max-w-7xl items-center px-5 pt-28 pb-6 md:px-8 lg:min-h-[min(100svh,940px)] lg:pt-24 lg:pb-16">
        <motion.div style={{ y: textY }} className="pointer-events-auto w-full max-w-[640px]">
          <motion.div {...enter(0)} className="inline-flex items-center gap-2.5 text-[13px] font-semibold text-teal-300">
            <span className="relative flex size-2">
              <span className="absolute inset-0 animate-ping-soft rounded-full bg-teal-400" />
              <span className="relative size-2 rounded-full bg-teal-400" />
            </span>
            {L(h.eyebrow)}
          </motion.div>

          <motion.h1 id="hero-title" {...enter(0.08)} className="type-hero mt-6 whitespace-pre-line text-balance">
            {L(h.title)}
          </motion.h1>

          <motion.p {...enter(0.18)} className="mt-6 max-w-xl text-base leading-relaxed text-white/72 md:text-lg md:leading-relaxed">
            {L(h.sub)}
          </motion.p>

          <motion.div {...enter(0.28)} className="mt-9 flex flex-wrap gap-3">
            <ButtonLink href="/login?next=/explore" variant="accent" size="lg" className="group">
              {L(h.primary)}
              <Arrow className="size-4 transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
            </ButtonLink>
            <ButtonLink href="/login?role=provider" variant="light" size="lg">
              {L(h.secondary)}
            </ButtonLink>
          </motion.div>

          {/* أسطورة الشبكة = مفاتيح استكشاف الخدمات: التمرير فوقها يضيء قطاعها في الشبكة */}
          <motion.div {...enter(0.4)} className="mt-12">
            <div className="type-eyebrow text-white/45">{L(h.explore)}</div>
            <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label={L(h.explore)}>
              {CATEGORIES.map(({ type }) => {
                const on = focus === type;
                return (
                  <button
                    key={type}
                    type="button"
                    aria-pressed={pinned === type}
                    onMouseEnter={() => setHover(type)}
                    onMouseLeave={() => setHover(null)}
                    onFocus={() => setHover(type)}
                    onBlur={() => setHover(null)}
                    onClick={() => setPinned((p) => (p === type ? null : type))}
                    className={`flex h-10 items-center gap-2.5 rounded-full border px-4 text-[13px] font-semibold transition-[background-color,border-color,color] duration-200 ${on ? "border-teal-400/60 bg-teal-500/15 text-white" : "border-white/12 bg-white/[0.04] text-white/70 hover:text-white"}`}
                  >
                    <NodeGlyph type={type} size={11} className={on ? "text-teal-300" : "text-teal-400/80"} />
                    {L(landing.services.items[type].name)}
                  </button>
                );
              })}
              <span className="flex h-10 items-center gap-2.5 px-2 text-[13px] text-white/45">
                <NodeGlyph type="business" size={12} />
                {L(h.business)}
              </span>
            </div>
            <p className="mt-4 hidden text-xs text-white/40 lg:block">{L(h.hint)}</p>
          </motion.div>
        </motion.div>
      </div>

      {/* الجوال والأجهزة اللوحية: الشبكة كتلة مستقلة تحت النص (لا خلف النص) */}
      <div className="relative lg:hidden">
        <ResourceNetwork className="h-[min(92vw,420px)] w-full" config={mobile} focus={focus} label={L(h.aria)} markSize={44} />
        <p className="pb-6 text-center text-xs text-white/40">{L(h.hintTouch)}</p>
      </div>

      <a href="#services" className="absolute bottom-6 start-1/2 hidden size-10 -translate-x-1/2 place-items-center rounded-full border border-white/15 text-white/60 transition-colors hover:text-white lg:grid rtl:translate-x-1/2" aria-label={L(landing.nav[0])}>
        <ArrowDown className="size-4" />
      </a>
    </section>
  );
}
