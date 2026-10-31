"use client";

import { useId, useState, type ReactNode } from "react";
import { useLang } from "@/context/LanguageContext";

/*
  رسوم بيانية صغيرة بلا مكتبات (HTML/CSS):
  - لون واحد (الأخضر المزرق) للقيم، والرمادي للتخفيف — لا ألوان فئوية ولا محور ثانٍ.
  - أعمدة/أشرطة رفيعة (≤ 24px)، طرف بيانات دائري 4px وقاعدة مربعة، خطوط شبكة شعرية مصمتة.
  - تلميح عند المرور والتركيز بلوحة المفاتيح، وجدول بيانات لكل رسم (لا قيمة حبيسة التلميح).
*/

export type Datum = { key: string; label: string; value: number; muted?: boolean };

/** أشرطة أفقية مرتبة (الأكبر أولاً) — للمقارنة بين الأجزاء */
export function BarList({ data, format = String, label }: { data: Datum[]; format?: (n: number) => string; label: string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const sorted = [...data].sort((a, b) => b.value - a.value);
  return (
    <ul className="space-y-3" aria-label={label}>
      {sorted.map((d) => (
        <li key={d.key} className="group">
          <div className="mb-1.5 flex items-baseline justify-between gap-3 text-[13px]">
            <span className="truncate text-ink-2">{d.label}</span>
            <span className="num shrink-0 font-semibold text-ink">{format(d.value)}</span>
          </div>
          <div className="h-2.5 w-full" aria-hidden>
            <div
              className={`h-full origin-left rounded-e-[4px] transition-[transform,background-color] duration-500 ease-out-expo rtl:origin-right ${d.muted ? "bg-line-strong" : "bg-teal-500 group-hover:bg-teal-600"}`}
              style={{ transform: `scaleX(${d.value / max})`, minWidth: d.value ? 2 : 0 }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

function niceMax(v: number) {
  if (v <= 0) return 1;
  const pow = 10 ** Math.floor(Math.log10(v));
  const n = v / pow;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
  return step * pow;
}

/** أعمدة زمنية لسلسلة واحدة (بدون مفتاح ألوان — العنوان يسمّيها) */
export function ColumnChart({ data, format = String, label, height = 180, every = 1 }: { data: Datum[]; format?: (n: number) => string; label: string; height?: number; every?: number }) {
  const { pick } = useLang();
  const id = useId();
  const [hover, setHover] = useState<number | null>(null);
  const [table, setTable] = useState(false);
  const top = niceMax(Math.max(0, ...data.map((d) => d.value)));
  const ticks = [0, 0.5, 1].map((k) => top * k);

  return (
    <figure aria-labelledby={`${id}-cap`}>
      <figcaption id={`${id}-cap`} className="sr-only">
        {label}
      </figcaption>
      {!table ? (
        <div className="flex gap-3">
          <div className="relative flex flex-col justify-between pb-6 text-end text-[11px] text-muted" style={{ height }} aria-hidden>
            {[...ticks].reverse().map((t) => (
              <span key={t} className="num -translate-y-1/2 leading-none first:translate-y-0 last:translate-y-0">
                {format(t)}
              </span>
            ))}
          </div>
          <div className="relative min-w-0 flex-1">
            <div className="absolute inset-x-0 top-0 bottom-6" aria-hidden>
              {ticks.map((t) => (
                <div key={t} className="absolute inset-x-0 h-px bg-line" style={{ bottom: `${(t / top) * 100}%` }} />
              ))}
            </div>
            <ol className="relative flex items-end gap-[2px]" style={{ height }} onMouseLeave={() => setHover(null)}>
              {data.map((d, i) => (
                <li key={d.key} className="relative flex h-full min-w-0 flex-1 flex-col items-center justify-end">
                  <button
                    type="button"
                    className="group relative flex w-full flex-1 flex-col items-center justify-end pb-6 focus-visible:outline-none"
                    onMouseEnter={() => setHover(i)}
                    onFocus={() => setHover(i)}
                    onBlur={() => setHover(null)}
                    aria-label={`${d.label}: ${format(d.value)}`}
                  >
                    <span
                      className={`block w-full max-w-6 rounded-t-[4px] transition-colors ${hover === i ? "bg-teal-600" : d.value ? "bg-teal-500" : "bg-transparent"} group-focus-visible:ring-2 group-focus-visible:ring-navy-800 group-focus-visible:ring-offset-2`}
                      style={{ height: `${(d.value / top) * 100}%`, minHeight: d.value ? 3 : 0 }}
                    />
                    <span className={`absolute bottom-0 truncate text-[10.5px] text-muted ${i % every === 0 || hover === i ? "" : "invisible"}`}>{d.label}</span>
                  </button>
                  {hover === i && (
                    <span role="tooltip" className="pointer-events-none absolute z-10 rounded-lg bg-navy-900 px-2.5 py-1.5 text-center whitespace-nowrap shadow-overlay" style={{ bottom: `calc(${(d.value / top) * 100}% * ${(height - 24) / height} + 34px)` }}>
                      <span className="num block text-[13px] font-semibold text-white">{format(d.value)}</span>
                      <span className="block text-[11px] text-white/65">{d.label}</span>
                    </span>
                  )}
                </li>
              ))}
            </ol>
          </div>
        </div>
      ) : (
        <ChartTable data={data} format={format} />
      )}
      <button type="button" onClick={() => setTable((v) => !v)} className="mt-3 text-xs font-semibold text-navy-700 hover:text-teal-700" aria-pressed={table}>
        {table ? pick("عرض كرسم", "Show as chart") : pick("عرض كجدول", "Show as table")}
      </button>
    </figure>
  );
}

export function ChartTable({ data, format = String, head }: { data: Datum[]; format?: (n: number) => string; head?: [ReactNode, ReactNode] }) {
  const { pick } = useLang();
  return (
    <div className="max-h-64 overflow-y-auto rounded-xl border border-line">
      <table className="w-full text-sm">
        <thead className="sticky top-0 bg-canvas">
          <tr>
            <th scope="col" className="px-3 py-2 text-start text-xs font-semibold text-muted">
              {head?.[0] ?? pick("البند", "Item")}
            </th>
            <th scope="col" className="px-3 py-2 text-end text-xs font-semibold text-muted">
              {head?.[1] ?? pick("القيمة", "Value")}
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {data.map((d) => (
            <tr key={d.key}>
              <td className="px-3 py-2 text-ink-2">{d.label}</td>
              <td className="num px-3 py-2 text-end font-semibold text-ink">{format(d.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
