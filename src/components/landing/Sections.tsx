"use client";

import { AnimatePresence, motion, useInView, useMotionValueEvent, useScroll, useTransform } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, Info } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { CATEGORIES, Logo, NodeGlyph } from "@/components/brand";
import { ButtonLink } from "@/components/ui/Button";
import { Segmented } from "@/components/ui";
import { useLang } from "@/context/LanguageContext";
import { landing } from "@/data/landing";
import { PLATFORM_FEE } from "@/data/seed";
import type { Category } from "@/lib/domain/types";
import ServiceVisual from "./ServiceVisual";

// المشاهد أسفل الصفحة تُحمَّل بعد الحاجة إليها فقط
const TangleCanvas = dynamic(() => import("@/components/motion/TangleCanvas"), { ssr: false });
const ConvergeCanvas = dynamic(() => import("@/components/motion/ConvergeCanvas"), { ssr: false });

export function Heading({ kicker, title, sub, light, id, compact }: { kicker: string; title: string; sub?: string; light?: boolean; id: string; compact?: boolean }) {
  return (
    <div className="reveal max-w-2xl">
      <div className={`type-eyebrow flex items-center gap-2.5 ${light ? "text-teal-300" : "text-teal-700"}`}>
        <svg viewBox="0 0 12 12" className="size-3" aria-hidden>
          <path d="M6 .8l4.5 2.6v5.2L6 11.2 1.5 8.6V3.4z" fill="currentColor" />
        </svg>
        {kicker}
      </div>
      <h2 id={id} className={`type-display mt-4 whitespace-pre-line text-balance ${compact ? "lg:mt-3 lg:text-[2.4rem] short:mt-2 short:text-[1.9rem] short:whitespace-normal" : ""} ${light ? "text-white" : "text-ink"}`}>
        {title}
      </h2>
      {sub && <p className={`mt-5 max-w-xl text-base leading-relaxed md:text-lg md:leading-relaxed ${compact ? "lg:mt-3 lg:text-base lg:leading-relaxed short:mt-2 short:text-sm" : ""} ${light ? "text-white/65" : "text-muted"}`}>{sub}</p>}
    </div>
  );
}

export const loginTo = (next: string) => `/login?next=${encodeURIComponent(next)}`;

/* ———————————————— الخدمات ———————————————— */

export function Services() {
  const { L, isAr } = useLang();
  const s = landing.services;
  const [active, setActive] = useState<Category>("employees");
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const Arrow = isAr ? ArrowLeft : ArrowRight;
  const item = s.items[active];

  // أسهم لوحة المفاتيح تتنقل بين التبويبات (نمط tablist القياسي)
  function onKey(e: KeyboardEvent, i: number) {
    const keys: Record<string, number> = { ArrowDown: 1, ArrowUp: -1, ArrowRight: isAr ? -1 : 1, ArrowLeft: isAr ? 1 : -1 };
    let next = i;
    if (e.key in keys) next = (i + keys[e.key] + CATEGORIES.length) % CATEGORIES.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = CATEGORIES.length - 1;
    else return;
    e.preventDefault();
    setActive(CATEGORIES[next].type);
    tabs.current[next]?.focus();
  }

  return (
    <section id="services" className="scroll-mt-16 bg-canvas py-24 md:py-32" aria-labelledby="services-title">
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <Heading id="services-title" kicker={L(s.kicker)} title={L(s.title)} />
        <div className="reveal mt-12 grid gap-5 md:mt-16 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-10">
          <div role="tablist" aria-label={L(s.kicker)} aria-orientation="vertical" className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 lg:mx-0 lg:flex-col lg:gap-1.5 lg:overflow-visible lg:px-0">
            {CATEGORIES.map(({ type }, i) => {
              const on = active === type;
              const it = s.items[type];
              return (
                <button
                  key={type}
                  ref={(el) => {
                    tabs.current[i] = el;
                  }}
                  role="tab"
                  id={`svc-tab-${type}`}
                  aria-selected={on}
                  aria-controls="svc-panel"
                  tabIndex={on ? 0 : -1}
                  onClick={() => setActive(type)}
                  onKeyDown={(e) => onKey(e, i)}
                  className="group relative shrink-0 rounded-2xl px-4 py-3.5 text-start lg:px-6 lg:py-6"
                >
                  {on && <motion.span layoutId="svc-active" className="absolute inset-0 rounded-2xl bg-surface shadow-raised ring-1 ring-line" transition={{ type: "spring", stiffness: 420, damping: 38 }} />}
                  <span className="relative flex items-start gap-4">
                    <span className={`num hidden pt-1 font-display text-sm lg:block ${on ? "text-teal-600" : "text-subtle"}`}>0{i + 1}</span>
                    <span className="min-w-0">
                      <span className={`flex items-center gap-2.5 font-display text-[15px] font-semibold whitespace-nowrap transition-colors lg:text-xl ${on ? "text-ink" : "text-muted group-hover:text-ink"}`}>
                        <NodeGlyph type={type} size={10} className={on ? "text-teal-500" : "text-line-strong"} />
                        {L(it.name)}
                      </span>
                      <span className={`mt-1.5 hidden max-w-sm text-sm leading-relaxed transition-colors lg:block ${on ? "text-muted" : "text-subtle"}`}>{L(it.short)}</span>
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          <div role="tabpanel" id="svc-panel" aria-labelledby={`svc-tab-${active}`} tabIndex={0} className="overflow-hidden rounded-[28px] border border-line bg-surface shadow-raised">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={active} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}>
                <div className="hex-grid relative h-52 bg-navy-900 md:h-64">
                  <ServiceVisual type={active} />
                </div>
                <div className="grid gap-8 p-6 md:grid-cols-[1.25fr_1fr] md:p-8">
                  <div>
                    <h3 className="type-title text-ink">{L(item.name)}</h3>
                    <p className="mt-3 text-[15px] leading-relaxed text-muted">{L(item.body)}</p>
                    <ButtonLink href={loginTo(`/explore?type=${active}`)} variant="primary" className="group mt-7">
                      {L(item.cta)}
                      <Arrow className="size-4 transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
                    </ButtonLink>
                  </div>
                  <dl className="space-y-5 text-sm">
                    <div>
                      <dt className="text-xs font-semibold text-subtle">{L(s.examplesLabel)}</dt>
                      <dd className="mt-2 flex flex-wrap gap-1.5">
                        {(isAr ? item.examples.ar : item.examples.en).map((x) => (
                          <span key={x} className="rounded-full bg-sunken px-3 py-1.5 text-[13px] font-medium text-ink-2">
                            {x}
                          </span>
                        ))}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold text-subtle">{L(s.specifyLabel)}</dt>
                      <dd className="mt-1.5 leading-relaxed text-ink">{L(item.specify)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold text-subtle">{L(s.pricingLabel)}</dt>
                      <dd className="mt-1.5 font-semibold text-teal-700">{L(item.unit)}</dd>
                    </div>
                  </dl>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ———————————————— كيف تعمل ———————————————— */

export function How() {
  const { L, isAr } = useLang();
  const h = landing.how;
  const list = useRef<HTMLOListElement>(null);
  const [reached, setReached] = useState(0);
  // تقدم مرتبط بالتمرير: خط يمتلئ (scaleY) وكل خطوة تُضاء عند وصول الخط إليها
  const { scrollYProgress } = useScroll({ target: list, offset: ["start 75%", "end 60%"] });
  const fill = useTransform(scrollYProgress, [0, 1], [0, 1]);
  useMotionValueEvent(scrollYProgress, "change", (v) => setReached(Math.min(h.steps.length - 1, Math.floor(v * (h.steps.length - 1) + 0.25))));

  return (
    <section id="how" className="scroll-mt-16 bg-surface py-24 md:py-32" aria-labelledby="how-title">
      <div className="mx-auto grid max-w-7xl gap-14 px-5 md:px-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <Heading id="how-title" kicker={L(h.kicker)} title={L(h.title)} />
          <div className="reveal mt-8 flex max-w-md gap-3 rounded-2xl border border-line bg-canvas p-4 text-[13px] leading-relaxed text-muted">
            <Info className="mt-0.5 size-4 shrink-0 text-navy-600" aria-hidden />
            <p>{L(h.note)}</p>
          </div>
        </div>

        <ol ref={list} className="relative">
          <div className="absolute top-6 bottom-6 start-[23px] w-px bg-line" aria-hidden>
            <motion.div style={{ scaleY: fill }} className="size-full origin-top bg-teal-500" />
          </div>
          {h.steps.map((st, i) => {
            const [title, body] = isAr ? st.ar : st.en;
            const on = i <= reached;
            return (
              <li key={i} className="relative grid grid-cols-[48px_minmax(0,1fr)] gap-5 pb-14 last:pb-0 md:gap-7">
                <span className="relative grid size-12 place-items-center" aria-hidden>
                  <svg viewBox="0 0 48 48" className="absolute inset-0 size-full">
                    <path d="M24 2l19 11v22L24 46 5 35V13z" className={`transition-[fill,stroke] duration-500 ${on ? "fill-navy-800 stroke-navy-800" : "fill-surface stroke-line-strong"}`} strokeWidth="1.5" />
                  </svg>
                  <span className={`num relative font-display text-sm font-semibold transition-colors duration-500 ${on ? "text-white" : "text-muted"}`}>{i + 1}</span>
                </span>
                <div className="pt-2.5">
                  <h3 className={`font-display text-xl font-semibold transition-colors duration-500 md:text-2xl ${on ? "text-ink" : "text-subtle"}`}>{title}</h3>
                  <p className="mt-2 max-w-lg text-[15px] leading-relaxed text-muted">{body}</p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

/* ———————————————— لماذا مَورِد ———————————————— */

export function Why() {
  const { L, isAr, pick } = useLang();
  const w = landing.why;
  const diagram = useRef<HTMLDivElement>(null);
  const inView = useInView(diagram, { once: true, margin: "-20% 0px" });
  const [connected, setConnected] = useState(false);
  const [touched, setTouched] = useState(false);

  // يبدأ التحول تلقائياً مرة واحدة عند الوصول للرسم، ما لم يتحكم المستخدم بنفسه
  useEffect(() => {
    if (!inView || touched) return;
    const id = setTimeout(() => setConnected(true), 1300);
    return () => clearTimeout(id);
  }, [inView, touched]);

  const count = connected ? 5 + 6 : 5 * 6;

  return (
    <section id="why" className="scroll-mt-16 bg-surface py-24 md:py-32" aria-labelledby="why-title">
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <Heading id="why-title" kicker={L(w.kicker)} title={L(w.title)} sub={L(w.sub)} />
        <div className="mt-12 grid gap-6 md:mt-16 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-10">
          <div ref={diagram} className="reveal overflow-hidden rounded-[28px] border border-line bg-surface shadow-raised">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line px-5 py-4 md:px-6">
              <Segmented
                label={L(w.kicker)}
                size="sm"
                value={connected ? "with" : "without"}
                onChange={(v) => {
                  setTouched(true);
                  setConnected(v === "with");
                }}
                options={[
                  { value: "without", label: L(w.without) },
                  { value: "with", label: L(w.with) },
                ]}
              />
              <div className="flex items-baseline gap-2" aria-live="polite">
                <span className="num font-display text-3xl font-semibold text-ink">{count}</span>
                <span className="text-sm text-muted">{connected ? L(w.via) : L(w.direct)}</span>
              </div>
            </div>
            <div className="hex-grid-ink relative h-[300px] md:h-[380px]">
              <TangleCanvas connected={connected} label={L(w.aria)} />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-3.5 text-xs text-muted md:px-6">
              <span>{L(w.caption)}</span>
              <span className="flex items-center gap-4">
                <span className="flex items-center gap-1.5">
                  <NodeGlyph type="business" size={11} className="text-navy-800" />
                  {pick("شركة", "Business")}
                </span>
                <span className="flex items-center gap-1.5">
                  <NodeGlyph type="employees" size={9} className="text-teal-600" />
                  {pick("مزود", "Supplier")}
                </span>
              </span>
            </div>
          </div>

          <ol className="divide-y divide-line">
            {w.items.map((it, i) => {
              const [title, body] = isAr ? it.ar : it.en;
              return (
                <li key={i} className="reveal flex gap-5 py-5 first:pt-0 lg:first:pt-2">
                  <span className="num pt-0.5 font-display text-sm font-semibold text-teal-600">0{i + 1}</span>
                  <div>
                    <h3 className="text-[17px] font-bold text-ink">{title}</h3>
                    <p className="mt-1.5 text-[15px] leading-relaxed text-muted">{body}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}

/* ———————————————— للمزودين ———————————————— */

export function ForProviders() {
  const { L, isAr } = useLang();
  const p = landing.providers;
  const Arrow = isAr ? ArrowLeft : ArrowRight;
  const fee = Math.round(PLATFORM_FEE * 100);

  return (
    <section id="providers" className="on-dark relative isolate scroll-mt-16 overflow-hidden bg-navy-900 py-24 text-white md:py-32" aria-labelledby="providers-title">
      <div className="hex-grid absolute inset-0 -z-10" aria-hidden />
      <div className="glow-teal absolute -end-40 top-0 -z-10 size-[560px] rounded-full opacity-60" aria-hidden />
      <div className="mx-auto grid max-w-7xl gap-14 px-5 md:px-8 lg:grid-cols-2 lg:items-start lg:gap-20">
        <div>
          <Heading id="providers-title" kicker={L(p.kicker)} title={L(p.title)} sub={L(p.sub)} light />
          <div className="reveal mt-9">
            <ButtonLink href="/login?role=provider" variant="accent" size="lg" className="group">
              {L(p.cta)}
              <Arrow className="size-4 transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
            </ButtonLink>
          </div>

          {/* تقسيم العمولة: الحقيقة الوحيدة الرقمية في الصفحة، من منطق المنصة نفسه */}
          <div className="reveal mt-12 max-w-md">
            <div className="flex items-end justify-between gap-6">
              <div>
                <div className="num font-display text-4xl font-semibold text-teal-300">{100 - fee}%</div>
                <div className="mt-1 text-xs text-white/60">{L(p.net)}</div>
              </div>
              <div className="text-end">
                <div className="num font-display text-4xl font-semibold text-white/80">{fee}%</div>
                <div className="mt-1 text-xs text-white/60">{L(p.fee)}</div>
              </div>
            </div>
            <div className="mt-4 flex h-2.5 gap-1 overflow-hidden rounded-full" aria-hidden>
              <div className="rounded-full bg-teal-400" style={{ flexBasis: `${100 - fee}%` }} />
              <div className="rounded-full bg-white/30" style={{ flexBasis: `${fee}%` }} />
            </div>
            <p className="mt-3 text-xs leading-relaxed text-white/50">{L(p.feeNote)}</p>
          </div>
        </div>

        <div className="reveal edge-light rounded-[28px] bg-white/[0.04] p-6 md:p-9">
          <h3 className="type-eyebrow text-white/55">{L(p.journeyTitle)}</h3>
          <ol className="relative mt-6 space-y-6">
            <div className="absolute top-5 bottom-5 start-[19px] w-px bg-white/12" aria-hidden />
            {p.steps.map((st, i) => (
              <li key={i} className="relative flex items-center gap-4">
                <span className="relative grid size-10 shrink-0 place-items-center">
                  <svg viewBox="0 0 40 40" className="absolute inset-0 size-full" aria-hidden>
                    <path d="M20 1.5l16.5 9.5v19L20 39.5 3.5 30V11z" fill="#0a1f45" stroke="rgb(111 184 178 / .5)" strokeWidth="1.2" />
                  </svg>
                  <span className="num relative text-sm font-semibold text-teal-300">{i + 1}</span>
                </span>
                <span className="text-[15px] font-medium text-white/90">{L(st)}</span>
              </li>
            ))}
          </ol>
          <div className="my-8 h-px bg-white/10" />
          <h3 className="type-eyebrow text-white/55">{L(p.manageTitle)}</h3>
          <ul className="mt-5 grid gap-x-6 gap-y-3.5 sm:grid-cols-2">
            {p.manage.map((m) => (
              <li key={m.en} className="flex items-center gap-3 text-sm text-white/80">
                <span className="grid size-5 shrink-0 place-items-center rounded-full bg-teal-500/20 text-teal-300">
                  <Check className="size-3" strokeWidth={3} />
                </span>
                {L(m)}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/* ———————————————— الخاتمة ———————————————— */

export function FinalCTA() {
  const { L, isAr } = useLang();
  const c = landing.cta;
  const Arrow = isAr ? ArrowLeft : ArrowRight;
  return (
    <section className="on-dark relative isolate overflow-hidden bg-navy-950 text-white" aria-labelledby="cta-title">
      <div className="absolute inset-0 -z-10" style={{ background: "radial-gradient(50% 60% at 70% 50%, rgba(23,59,116,.55), transparent 70%)" }} aria-hidden />
      <div className="mx-auto grid max-w-7xl items-center gap-4 px-5 md:px-8 lg:grid-cols-2 lg:gap-12">
        <div className="relative order-2 pb-20 lg:order-none lg:py-28">
          <h2 id="cta-title" className="type-display reveal whitespace-pre-line text-balance">
            {L(c.title)}
          </h2>
          <p className="reveal mt-5 max-w-lg text-base leading-relaxed text-white/65 md:text-lg">{L(c.sub)}</p>
          <div className="reveal mt-9 flex flex-wrap gap-3">
            <ButtonLink href={loginTo("/explore")} variant="accent" size="lg" className="group">
              {L(c.primary)}
              <Arrow className="size-4 transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
            </ButtonLink>
            <ButtonLink href="/login?role=provider" variant="light" size="lg">
              {L(c.secondary)}
            </ButtonLink>
          </div>
          <p className="mt-6 text-xs text-white/45">{L(c.note)}</p>
        </div>
        <div className="relative order-1 h-[300px] sm:h-[380px] lg:order-none lg:h-[520px]">
          <ConvergeCanvas label={L(c.title)} />
        </div>
      </div>
    </section>
  );
}

function FooterCol({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h3 className="text-sm font-bold text-ink">{title}</h3>
      <ul className="mt-4 space-y-3 text-sm text-muted">{children}</ul>
    </div>
  );
}

export function Footer() {
  const { L, t, pick } = useLang();
  const f = landing.footer;
  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 md:grid-cols-[1.6fr_1fr_1fr_1fr] md:px-8">
        <div>
          <Logo height={40} />
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-muted">{L(f.about)}</p>
        </div>
        <FooterCol title={t("categories")}>
          {CATEGORIES.map((c) => (
            <li key={c.type}>
              <a href="#services" className="transition-colors hover:text-ink">
                {L(landing.services.items[c.type].name)}
              </a>
            </li>
          ))}
        </FooterCol>
        <FooterCol title={pick("الصفحة", "On this page")}>
          {landing.nav.map((n) => (
            <li key={n.href}>
              <a href={n.href} className="transition-colors hover:text-ink">
                {L(n)}
              </a>
            </li>
          ))}
        </FooterCol>
        <FooterCol title={L(f.platform)}>
          {f.links.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="transition-colors hover:text-ink">
                {L(l)}
              </Link>
            </li>
          ))}
        </FooterCol>
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-6 text-xs leading-relaxed text-muted md:px-8">
          <span dir="ltr">© 2026 MAWRID · 3PL SOLUTIONS</span>
          <span className="max-w-2xl">{L(f.demo)}</span>
        </div>
      </div>
    </footer>
  );
}
