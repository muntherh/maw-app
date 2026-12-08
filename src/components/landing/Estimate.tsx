"use client";

import { animate, motion, useMotionValue, useTransform } from "framer-motion";
import { ArrowLeft, ArrowRight, Info } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { CATEGORIES, NodeGlyph } from "@/components/brand";
import { ButtonLink } from "@/components/ui/Button";
import { Segmented } from "@/components/ui";
import { useLang } from "@/context/LanguageContext";
import { useStore } from "@/context/StoreContext";
import { landing } from "@/data/landing";
import { orderTotal } from "@/lib/domain/rules";
import { publishedResources } from "@/lib/domain/selectors";
import type { Category } from "@/lib/domain/types";
import { UnitGridScene } from "@/lib/motion/unitGridScene";
import { useScene } from "@/lib/motion/useScene";
import { arCount, enCount } from "@/lib/plural";
import { Heading, loginTo } from "./Sections";
import { requestHref } from "@/lib/routes";

const MAX = 30;

/**
 * رقم ينتقل لقيمته الجديدة بمنحنى زمني ثابت (0.6 ث) ويستقر عليها تماماً — يُكتب مباشرة في النص
 * دون إعادة رسم React في كل إطار. تقليل الحركة: القيمة تظهر فوراً.
 */
function AnimatedNumber({ value, format }: { value: number; format: (n: number) => string }) {
  const mv = useMotionValue(value);
  const fmt = useRef(format);
  const text = useTransform(mv, (v) => fmt.current(v));
  useEffect(() => {
    fmt.current = format;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      mv.set(value);
      return;
    }
    const controls = animate(mv, value, { duration: 0.6, ease: [0.16, 1, 0.3, 1] });
    return () => controls.stop();
  }, [mv, value, format]);
  return <motion.span>{text}</motion.span>;
}

function UnitGrid({ rows, cols, label }: { rows: number; cols: number; label: string }) {
  const { isAr } = useLang();
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useScene(canvas, () => new UnitGridScene());
  useEffect(() => scene.current?.setDirection(isAr), [scene, isAr]);
  useEffect(() => scene.current?.setGrid(rows, cols), [scene, rows, cols]);
  return <canvas ref={canvas} className="absolute inset-0 size-full" role="img" aria-label={label} />;
}

function Range({ label, value, display, onChange }: { label: string; value: number; display: string; onChange: (n: number) => void }) {
  const id = useId();
  const fill = ((value - 1) / (MAX - 1)) * 100;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm font-semibold text-ink">
          {label}
        </label>
        <span className="num rounded-lg bg-teal-50 px-2.5 py-1 text-sm font-semibold text-teal-700">{display}</span>
      </div>
      <input
        id={id}
        type="range"
        min={1}
        max={MAX}
        step={1}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-valuetext={display}
        className="range mt-3 w-full"
        style={{ "--fill": `${fill}%` } as React.CSSProperties}
      />
      <div className="num mt-1.5 flex justify-between text-[11px] text-subtle" aria-hidden>
        <span>1</span>
        <span>{MAX}</span>
      </div>
    </div>
  );
}

export default function Estimate() {
  const { L, isAr, money, pick } = useLang();
  const e = landing.estimate;
  const store = useStore();
  const published = useMemo(() => publishedResources(store), [store]);
  const providers = useMemo(() => new Map(store.providers.map((p) => [p.id, p])), [store.providers]);
  const [cat, setCat] = useState<Category>("employees");
  const [pickId, setPickId] = useState<string | null>(null);
  const [qty, setQty] = useState(6);
  const [days, setDays] = useState(5);
  const Arrow = isAr ? ArrowLeft : ArrowRight;

  // المستودعات المسعّرة بالمتر المربع تُحسب بالمساحة في صفحة طلبها، لا بوحدات هذه الحاسبة
  // نوع واحد من كل خدمة (أول ظهور) وحتى أربعة خيارات — الحاسبة توضيحية، والمقارنة الكاملة في المساعد الذكي والاستكشاف
  const options = published
    .filter((r) => r.type === cat && !r.warehouse)
    .filter((r, i, all) => all.findIndex((x) => x.en === r.en) === i)
    .slice(0, 4);
  const res = options.find((r) => r.id === pickId) ?? options[0];
  const unit = e.units[cat];
  const qtyText = isAr ? arCount(qty, unit.ar) : enCount(qty, unit.en);
  const daysText = isAr ? arCount(days, e.days.ar) : enCount(days, e.days.en);
  const oneUnit = isAr ? unit.ar[0] : `1 ${unit.en[0]}`;
  const total = res ? orderTotal({ unitPrice: res.price, qty, days }) : 0;

  return (
    <section id="estimate" className="scroll-mt-16 bg-canvas py-24 md:py-32" aria-labelledby="estimate-title">
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <Heading id="estimate-title" kicker={L(e.kicker)} title={L(e.title)} sub={L(e.sub)} />

        <div className="reveal mt-12 grid gap-5 md:mt-16 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-8">
          {/* المدخلات */}
          <div className="rounded-[28px] border border-line bg-surface p-5 shadow-raised md:p-7">
            <Segmented
              label={pick("نوع المورد", "Resource type")}
              value={cat}
              onChange={(v) => {
                setCat(v);
                setPickId(null);
              }}
              options={CATEGORIES.map((c) => ({ value: c.type, label: L(landing.coverage.cats[c.type]), icon: c.icon }))}
            />

            <fieldset className="mt-6 min-w-0">
              <legend className="text-sm font-semibold text-ink">{L(e.resource)}</legend>
              {options.length ? (
                <div className="mt-3 space-y-2" role="radiogroup" aria-label={L(e.resource)}>
                  {options.map((r) => {
                    const on = r.id === res?.id;
                    return (
                      <label
                        key={r.id}
                        className={`flex cursor-pointer items-center gap-3 rounded-2xl border px-3.5 py-3 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-teal-500 ${on ? "border-teal-500 bg-teal-50/60" : "border-line hover:border-line-strong hover:bg-canvas"}`}
                      >
                        <input type="radio" name="estimate-resource" className="sr-only" checked={on} onChange={() => setPickId(r.id)} />
                        <span className={`grid size-5 shrink-0 place-items-center rounded-full border-2 transition-colors ${on ? "border-teal-600" : "border-line-strong"}`} aria-hidden>
                          {on && <span className="size-2 rounded-full bg-teal-600" />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[15px] font-semibold text-ink">{L(r)}</span>
                          <span className="block truncate text-xs text-muted">
                            {L(providers.get(r.providerId))} · {isAr ? r.city : r.cityEn}
                          </span>
                        </span>
                        <span className="shrink-0 text-end">
                          <span className="num block text-sm font-semibold text-ink">{money(r.price)}</span>
                          <span className="block text-[11px] text-subtle">{isAr ? r.unitAr : r.unitEn}</span>
                        </span>
                      </label>
                    );
                  })}
                </div>
              ) : (
                <p className="mt-3 rounded-2xl bg-sunken p-4 text-sm text-muted">{L(e.none)}</p>
              )}
            </fieldset>

            <div className="mt-7 space-y-6">
              <Range label={L(unit.label)} value={qty} display={qtyText} onChange={setQty} />
              <Range label={L(e.duration)} value={days} display={daysText} onChange={setDays} />
            </div>
          </div>

          {/* النتيجة */}
          <div className="on-dark relative isolate flex flex-col overflow-hidden rounded-[28px] bg-navy-900 p-5 text-white md:p-7">
            <div className="hex-grid absolute inset-0 -z-10 opacity-60" aria-hidden />
            <div className="glow-teal absolute -top-40 -end-32 -z-10 size-[420px] rounded-full opacity-70" aria-hidden />

            <div className="type-eyebrow text-teal-300">{L(e.total)}</div>
            <div className="num mt-2 font-display text-[clamp(2.25rem,1.6rem+2.6vw,3.6rem)] leading-none font-semibold" aria-live="polite" aria-atomic>
              {/* إعادة التركيب عند تغيير اللغة: الصيغة (ر.ع / OMR) تتغير والقيمة لا */}
              <AnimatedNumber key={isAr ? "ar" : "en"} value={total} format={money} />
            </div>

            {res && (
              <div className="num mt-4 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-sm text-white/70">
                <span className="rounded-lg bg-white/[0.07] px-2.5 py-1">
                  {money(res.price)} <span className="text-white/45">/ {isAr ? res.unitAr : res.unitEn}</span>
                </span>
                <span className="text-teal-300">×</span>
                <span className="rounded-lg bg-white/[0.07] px-2.5 py-1">{qtyText}</span>
                <span className="text-teal-300">×</span>
                <span className="rounded-lg bg-white/[0.07] px-2.5 py-1">{daysText}</span>
              </div>
            )}

            <div className="relative mt-6 h-48 rounded-2xl bg-navy-950/50 ring-1 ring-white/[0.06] md:h-56">
              <UnitGrid rows={qty} cols={days} label={pick(`شبكة من ${qty * days} خلية: ${qtyText} × ${daysText}`, `Grid of ${qty * days} cells: ${qtyText} × ${daysText}`)} />
            </div>
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-white/50">
              <span className="flex items-center gap-1.5">
                <NodeGlyph type="business" size={10} className="text-white/70" />
                {L(e.cells)} {oneUnit} {L(e.oneDay)}
              </span>
              <span className="num">
                {qty} × {days} = {qty * days}
              </span>
            </div>

            <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-white/10 pt-5 text-sm">
              <div>
                <dt className="text-xs text-white/50">{L(e.perDay)}</dt>
                <dd className="num mt-1 font-semibold text-white/90">{money(res ? res.price * qty : 0)}</dd>
              </div>
              <div>
                <dt className="text-xs text-white/50">{pick("المزود", "Provider")}</dt>
                <dd className="mt-1 truncate font-semibold text-white/90">{res ? L(providers.get(res.providerId)) : "—"}</dd>
              </div>
            </dl>

            <div className="mt-6 flex flex-wrap gap-3">
              {res && (
                <ButtonLink href={loginTo(requestHref(res.id, `qty=${qty}&days=${days}`))} variant="accent" size="lg" className="group">
                  {L(e.cta)}
                  <Arrow className="size-4 transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
                </ButtonLink>
              )}
              <ButtonLink href={loginTo(`/explore?type=${cat}`)} variant="light" size="lg">
                {L(e.compare)}
              </ButtonLink>
            </div>
            <p className="mt-5 flex gap-2 text-xs leading-relaxed text-white/45">
              <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
              {L(e.note)}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
