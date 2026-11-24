"use client";

import { AnimatePresence, motion, useInView } from "framer-motion";
import { Anchor, ArrowLeft, ArrowRight, Info, Pause, Play } from "lucide-react";
import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";
import { CATEGORIES, NodeGlyph } from "@/components/brand";
import { ButtonLink } from "@/components/ui/Button";
import { useLang } from "@/context/LanguageContext";
import { useStore } from "@/context/StoreContext";
import { COVERAGE_CITIES, cityItems } from "@/data/coverage";
import { landing } from "@/data/landing";
import { publishedByCity } from "@/lib/domain/selectors";
import type { Category } from "@/lib/domain/types";
import { arCount, enCount } from "@/lib/plural";
import { Heading, loginTo } from "./Sections";

// الخريطة (canvas) تُحمَّل عند الحاجة فقط — مكانها محجوز بنفس نسبة الأبعاد فلا يقفز التخطيط
const OmanMap = dynamic(() => import("@/components/motion/OmanMap"), {
  ssr: false,
  loading: () => <div className="aspect-[786/1000] w-full" />,
});

const TOUR_MS = 4200;

export default function Coverage() {
  const { L, isAr, money, pick } = useLang();
  const c = landing.coverage;
  const store = useStore();
  const byCity = useMemo(() => publishedByCity(store), [store]);
  const providers = useMemo(() => new Map(store.providers.map((p) => [p.id, p])), [store.providers]);
  const [focus, setFocus] = useState<Category | "all">("all");
  const [selected, setSelected] = useState("Muscat");
  const [touring, setTouring] = useState(true);
  const section = useRef<HTMLElement>(null);
  const inView = useInView(section, { margin: "-25% 0px" });
  const Arrow = isAr ? ArrowLeft : ArrowRight;
  const count = (n: number) => (isAr ? arCount(n, c.count.ar) : enCount(n, c.count.en));

  const data = useMemo(
    () =>
      COVERAGE_CITIES.map((city) => {
        const list = cityItems(byCity, city);
        return { id: city.id, count: list.length, cats: [...new Set(list.map((r) => r.type))] };
      }),
    [byCity],
  );

  // جولة هادئة بين المدن التي فيها موارد، فقط والقسم ظاهر — وتتوقف نهائياً عند أول تفاعل
  useEffect(() => {
    if (!touring || !inView || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const stops = data.filter((d) => d.count > 0 && (focus === "all" || d.cats.includes(focus))).map((d) => d.id);
    if (stops.length < 2) return;
    const id = setInterval(() => {
      setSelected((cur) => stops[(stops.indexOf(cur) + 1) % stops.length]);
    }, TOUR_MS);
    return () => clearInterval(id);
  }, [touring, inView, data, focus]);

  const city = COVERAGE_CITIES.find((x) => x.id === selected)!;
  const all = cityItems(byCity, city);
  const list = all.filter((r) => focus === "all" || r.type === focus);
  const choose = (id: string) => {
    setTouring(false);
    setSelected(id);
  };

  // على الشاشات الكبيرة يملأ القسم الشاشة تحت شريط التنقل تماماً (h-18)، والخريطة تتحجم بارتفاع الشاشة فيظهر القسم كاملاً
  return (
    <section ref={section} id="coverage" className="on-dark relative isolate scroll-mt-18 overflow-hidden bg-navy-950 py-20 text-white md:py-24 lg:flex lg:min-h-[calc(100svh-4.5rem)] lg:items-center lg:py-10 short:py-6" aria-labelledby="coverage-title">
      <div className="absolute inset-0 -z-10" style={{ background: "radial-gradient(60% 50% at 30% 45%, rgba(23,59,116,.55), transparent 70%)" }} aria-hidden />
      <div className="mx-auto grid w-full max-w-7xl gap-8 px-5 md:px-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:grid-rows-[auto_1fr] lg:gap-x-16 lg:gap-y-0">
        <div>
          <Heading id="coverage-title" kicker={L(c.kicker)} title={L(c.title)} sub={L(c.sub)} light compact />

          <div className="reveal mt-8 flex flex-wrap items-center gap-2 lg:mt-5 short:mt-3" role="group" aria-label={pick("تصفية حسب نوع المورد", "Filter by resource type")}>
            {(["all", ...CATEGORIES.map((x) => x.type)] as const).map((k) => {
              const on = focus === k;
              return (
                <button
                  key={k}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setFocus(k)}
                  className={`flex h-9 items-center gap-2 rounded-full px-4 text-[13px] short:h-8 short:px-3.5 short:text-xs font-semibold transition-colors ${on ? "bg-white text-navy-900" : "bg-white/[0.06] text-white/70 hover:bg-white/10 hover:text-white"}`}
                >
                  {k !== "all" && <NodeGlyph type={k} size={9} className={on ? "text-teal-600" : "text-teal-300"} />}
                  {k === "all" ? L(c.all) : L(c.cats[k])}
                </button>
              );
            })}
          </div>
        </div>

        <div className="reveal relative mx-auto w-full max-w-[560px] lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:w-[min(100%,560px,calc((100svh-10rem)*0.786))] short:w-[min(100%,560px,calc((100svh-7.5rem)*0.786))] lg:self-center">
          <OmanMap data={data} selected={selected} onSelect={choose} focus={focus === "all" ? null : focus} label={L(c.aria)} countLabel={count} />
        </div>

        <div>
          {/* بطاقة المدينة المختارة */}
          <div className="reveal edge-light overflow-hidden rounded-[24px] bg-white/[0.04] lg:mt-4 short:mt-3" aria-live="polite">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={selected + focus} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }} className="p-5 md:p-6 lg:px-5 lg:py-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <h3 className="font-display text-2xl font-semibold lg:text-xl">{L(city.name)}</h3>
                      {city.port && (
                        <span className="flex items-center gap-1 rounded-full bg-teal-400/15 px-2.5 py-1 text-[11px] font-semibold text-teal-200">
                          <Anchor className="size-3" aria-hidden />
                          {L(city.port)}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm text-white/55">
                      {L(c.published)}: <span className="num font-semibold text-white/85">{count(list.length)}</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTouring((v) => !v)}
                    aria-pressed={touring}
                    className="flex h-8 shrink-0 items-center gap-1.5 rounded-full bg-white/[0.06] px-3 text-[11px] font-semibold text-white/60 transition-colors hover:bg-white/10 hover:text-white"
                  >
                    {touring ? <Pause className="size-3" aria-hidden /> : <Play className="size-3" aria-hidden />}
                    {L(c.auto)}
                  </button>
                </div>

                {list.length ? (
                  <ul className="mt-5 divide-y divide-white/[0.07] lg:mt-3 short:grid short:grid-cols-2 short:gap-2 short:divide-y-0">
                    {list.slice(0, 4).map((r) => (
                      <li key={r.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0 lg:py-2 short:gap-2.5 short:rounded-xl short:bg-white/[0.03] short:p-2.5 short:first:pt-2.5 short:last:pb-2.5">
                        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/[0.06] lg:size-8 short:hidden">
                          <NodeGlyph type={r.type} size={10} className="text-teal-300" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-[15px] font-semibold text-white/90 short:text-sm short:leading-snug short:whitespace-normal">{L(r)}</div>
                          <div className="truncate text-xs text-white/50">{L(providers.get(r.providerId))}</div>
                        </div>
                        <div className="shrink-0 text-end">
                          <div className="num text-sm font-semibold text-teal-200">{money(r.price)}</div>
                          <div className="text-[11px] text-white/45">{isAr ? r.unitAr : r.unitEn}</div>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-5 text-sm leading-relaxed text-white/55">{L(c.empty)}</p>
                )}

                <div className="mt-6 lg:mt-4 short:mt-3">
                  {list.length ? (
                    <ButtonLink href={loginTo(`/explore?city=${encodeURIComponent(isAr ? (list[0]?.city ?? "") : (list[0]?.cityEn ?? ""))}${focus !== "all" ? `&type=${focus}` : ""}`)} variant="accent" size="sm" className="group">
                      {L(c.browse)} {L(city.name)}
                      <Arrow className="size-4 transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
                    </ButtonLink>
                  ) : (
                    <ButtonLink href="/login?role=provider" variant="light" size="sm">
                      {L(c.join)}
                    </ButtonLink>
                  )}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          <p className="reveal mt-5 flex max-w-lg gap-2 text-xs leading-relaxed text-white/45 lg:mt-3 lg:text-[11px] short:mt-2">
            <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
            {L(c.note)}
          </p>
        </div>
      </div>
    </section>
  );
}
