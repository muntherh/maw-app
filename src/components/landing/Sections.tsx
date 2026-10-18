"use client";

import { ArrowLeft, ArrowRight, BadgeCheck, Building2, CircleDollarSign, Layers, ShieldCheck, TrendingUp, UserRound, type LucideIcon } from "lucide-react";
import { CATEGORIES, CategoryTile, Logo } from "@/components/brand";
import { ButtonLink } from "@/components/ui/Button";
import { useLang } from "@/context/LanguageContext";
import { landing } from "@/data/landing";
import { PLATFORM_FEE } from "@/data/seed";
import Reveal, { Kicker } from "./Reveal";

function Heading({ kicker, title, sub, light, center }: { kicker: string; title: string; sub?: string; light?: boolean; center?: boolean }) {
  return (
    <Reveal className={center ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}>
      <Kicker light={light}>{kicker}</Kicker>
      <h2 className={`mt-4 text-3xl leading-tight font-bold tracking-tight md:text-[42px] ${light ? "text-white" : "text-ink"}`}>{title}</h2>
      {sub && <p className={`mt-4 text-base leading-relaxed md:text-lg ${light ? "text-white/65" : "text-muted"}`}>{sub}</p>}
    </Reveal>
  );
}

const WHY_ICONS: LucideIcon[] = [TrendingUp, CircleDollarSign, ShieldCheck, Layers];

export function Why() {
  const { L, isAr } = useLang();
  const w = landing.why;
  return (
    <section className="mx-auto max-w-7xl px-5 py-24 md:px-8 md:py-32">
      <Heading kicker={L(w.kicker)} title={L(w.title)} />
      <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {w.items.map((it, i) => {
          const [title, body] = isAr ? it.ar : it.en;
          const Icon = WHY_ICONS[i];
          return (
            <Reveal key={i} delay={i * 0.06} className="group rounded-3xl border border-line bg-white p-7 transition-shadow hover:shadow-xl hover:shadow-navy-900/5">
              <div className="grid size-12 place-items-center rounded-2xl bg-teal-50 text-teal-600 transition-colors group-hover:bg-navy-800 group-hover:text-white">
                <Icon className="size-5" />
              </div>
              <h3 className="mt-6 text-lg font-bold text-ink">{title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-muted">{body}</p>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}

export function Services() {
  const { L, isAr, pick } = useLang();
  const s = landing.services;
  const Arrow = isAr ? ArrowLeft : ArrowRight;
  return (
    <section id="services" className="scroll-mt-20 bg-white py-24 md:py-32">
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <Heading kicker={L(s.kicker)} title={L(s.title)} />
        <div className="mt-14 grid gap-6 lg:grid-cols-3">
          {CATEGORIES.map(({ type }, i) => {
            const [title, body, list] = (isAr ? s.items[type].ar : s.items[type].en) as [string, string, string[]];
            return (
              <Reveal key={type} delay={i * 0.08} className="flex flex-col overflow-hidden rounded-3xl border border-line bg-canvas/50">
                <CategoryTile type={type} className="h-44" />
                <div className="flex flex-1 flex-col p-7">
                  <h3 className="text-xl font-bold text-ink">{title}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-muted">{body}</p>
                  <ul className="mt-5 space-y-2.5 text-sm text-ink">
                    {list.map((x) => (
                      <li key={x} className="flex items-center gap-2.5">
                        <span className="size-1.5 rounded-full bg-teal-500" />
                        {x}
                      </li>
                    ))}
                  </ul>
                  <a href="/login" className="mt-7 inline-flex items-center gap-1.5 text-sm font-semibold text-navy-700 hover:text-teal-600">
                    {pick("اطلب الآن", "Request now")}
                    <Arrow className="size-4" />
                  </a>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function How() {
  const { L, isAr } = useLang();
  const h = landing.how;
  return (
    <section id="how" className="scroll-mt-20 mx-auto max-w-7xl px-5 py-24 md:px-8 md:py-32">
      <Heading kicker={L(h.kicker)} title={L(h.title)} center />
      <ol className="relative mt-16 grid gap-8 md:grid-cols-5 md:gap-5">
        <div className="absolute inset-x-[10%] top-6 hidden h-px bg-gradient-to-l from-teal-500/0 via-teal-500/50 to-teal-500/0 md:block" />
        {h.steps.map((st, i) => {
          const [title, body] = isAr ? st.ar : st.en;
          return (
            <Reveal key={i} delay={i * 0.07} className="relative flex gap-4 md:flex-col md:items-center md:text-center">
              <div className="relative z-10 grid size-12 shrink-0 place-items-center rounded-2xl bg-navy-800 text-base font-bold text-white shadow-lg shadow-navy-900/20 tabular-nums">
                {i + 1}
              </div>
              <div>
                <h3 className="text-base font-bold text-ink md:mt-3">{title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{body}</p>
              </div>
            </Reveal>
          );
        })}
      </ol>
    </section>
  );
}

export function ForProviders() {
  const { L, isAr } = useLang();
  const p = landing.providers;
  const Arrow = isAr ? ArrowLeft : ArrowRight;
  const pct = Math.round(PLATFORM_FEE * 100);
  return (
    <section id="providers" className="scroll-mt-20 relative overflow-hidden bg-navy-900 py-24 text-white md:py-32">
      <div className="hex-grid absolute inset-0" />
      <div className="absolute -end-32 top-10 size-[420px] rounded-full bg-teal-500/20 blur-[110px]" />
      <div className="relative mx-auto grid max-w-7xl gap-14 px-5 md:px-8 lg:grid-cols-2 lg:items-center">
        <div>
          <Heading kicker={L(p.kicker)} title={L(p.title)} sub={L(p.sub)} light />
          <Reveal delay={0.1} className="mt-9">
            <ButtonLink href="/login" variant="accent" size="lg">
              {L(p.cta)}
              <Arrow className="size-4" />
            </ButtonLink>
          </Reveal>
        </div>
        <Reveal delay={0.1} className="rounded-[28px] border border-white/10 bg-white/[0.05] p-6 backdrop-blur md:p-8">
          <ol className="space-y-4">
            {p.steps.map((st, i) => (
              <li key={i} className="flex items-center gap-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-teal-400/40 text-sm font-bold text-teal-400 tabular-nums">{i + 1}</span>
                <span className="text-[15px] font-medium text-white/90">{L(st)}</span>
              </li>
            ))}
          </ol>
          <div className="mt-8 grid grid-cols-2 gap-3 border-t border-white/10 pt-6">
            <div className="rounded-2xl bg-white/[0.06] p-4">
              <div className="text-3xl font-bold tabular-nums">{pct}%</div>
              <div className="mt-1 text-xs leading-relaxed text-white/60">{L(p.fee)}</div>
            </div>
            <div className="rounded-2xl bg-teal-500/15 p-4">
              <div className="text-3xl font-bold text-teal-400 tabular-nums">{100 - pct}%</div>
              <div className="mt-1 text-xs leading-relaxed text-white/60">{L(p.net)}</div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

const ROLE_ICONS: Record<string, LucideIcon> = { client: UserRound, provider: Building2, admin: BadgeCheck };

export function Platform() {
  const { L, isAr } = useLang();
  const p = landing.platform;
  return (
    <section id="platform" className="scroll-mt-20 mx-auto max-w-7xl px-5 py-24 md:px-8 md:py-32">
      <Heading kicker={L(p.kicker)} title={L(p.title)} center />
      <div className="mt-14 grid gap-5 md:grid-cols-3">
        {p.roles.map((r, i) => {
          const [title, body] = isAr ? r.ar : r.en;
          const Icon = ROLE_ICONS[r.key];
          return (
            <Reveal key={r.key} delay={i * 0.07} className="rounded-3xl border border-line bg-white p-7 text-center">
              <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-navy-800 text-white">
                <Icon className="size-6" />
              </div>
              <h3 className="mt-5 text-lg font-bold text-ink">{title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-muted">{body}</p>
            </Reveal>
          );
        })}
      </div>
      <Reveal className="mt-10 text-center">
        <ButtonLink href="/login" size="lg">
          {L(p.cta)}
        </ButtonLink>
      </Reveal>
    </section>
  );
}

export function CTA() {
  const { L, isAr, pick } = useLang();
  const c = landing.cta;
  const Arrow = isAr ? ArrowLeft : ArrowRight;
  return (
    <section className="px-5 pb-24 md:px-8">
      <Reveal className="relative mx-auto max-w-7xl overflow-hidden rounded-[32px] bg-gradient-to-br from-teal-600 to-navy-800 px-6 py-14 text-center text-white md:py-20">
        <div className="hex-grid absolute inset-0" />
        <div className="relative">
          <h2 className="mx-auto max-w-2xl text-3xl leading-tight font-bold md:text-[40px]">{L(c.title)}</h2>
          <p className="mx-auto mt-4 max-w-xl text-white/75">{L(c.sub)}</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <ButtonLink href="/login" variant="outline" size="lg" className="border-0">
              {pick("ابدأ الآن", "Get started")}
              <Arrow className="size-4" />
            </ButtonLink>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

export function Footer() {
  const { L, t } = useLang();
  const f = landing.footer;
  return (
    <footer className="border-t border-line bg-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 md:grid-cols-[1.4fr_1fr_1fr] md:px-8">
        <div>
          <Logo />
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-muted">{L(f.about)}</p>
        </div>
        <div>
          <div className="text-sm font-bold text-ink">{t("categories")}</div>
          <ul className="mt-4 space-y-2.5 text-sm text-muted">
            {CATEGORIES.map((c) => (
              <li key={c.type}>
                <a href="#services" className="hover:text-ink">{t(c.type)}</a>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <div className="text-sm font-bold text-ink">{t("nav")}</div>
          <ul className="mt-4 space-y-2.5 text-sm text-muted">
            {landing.nav.map((n) => (
              <li key={n.href}>
                <a href={n.href} className="hover:text-ink">{L(n)}</a>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-6 text-xs text-muted md:px-8">
          <span>© 2026 MAWRID · 3PL SOLUTIONS</span>
          <span>{L(f.demo)}</span>
        </div>
      </div>
    </footer>
  );
}
