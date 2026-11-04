"use client";

import { useEffect, useRef } from "react";
import { useLang } from "@/context/LanguageContext";
import { AREA_LABELS, COVERAGE_CITIES, COVERAGE_ROUTES, cityPoint } from "@/data/coverage";
import { MAP_VIEW, NEIGHBORS_PATH, OMAN_PATH, project } from "@/data/omanGeo";
import type { Category } from "@/lib/domain/types";
import { OmanScene, type MapNode } from "@/lib/motion/omanScene";
import { useScene } from "@/lib/motion/useScene";

export type MapCityData = { id: string; count: number; cats: Category[] };

const pct = (x: number, y: number) => ({ left: `${(x / MAP_VIEW.w) * 100}%`, top: `${(y / MAP_VIEW.h) * 100}%` });

const LABEL_POS = {
  right: "left-full ml-1 top-1/2 -translate-y-1/2",
  left: "right-full mr-1 top-1/2 -translate-y-1/2",
  top: "bottom-full mb-2 left-1/2 -translate-x-1/2",
  bottom: "top-full mt-2 left-1/2 -translate-x-1/2",
} as const;

/**
 * خريطة عُمان التفاعلية. المشهد (canvas) يرسم النقاط والمسارات والنبضات، والمدن أزرار حقيقية فوقه
 * (قابلة للتركيز بلوحة المفاتيح وتُقرأ لقارئ الشاشة) في نفس مواضع المشهد بالنسب المئوية.
 * الحاوية بنفس نسبة أبعاد الخريطة، فالتحويل بين الاثنين تكبير منتظم بلا إزاحة.
 */
export default function OmanMap({
  data,
  selected,
  onSelect,
  focus,
  tone = "dark",
  label,
  countLabel,
  className = "",
}: {
  data: MapCityData[];
  selected: string | null;
  onSelect: (id: string) => void;
  focus: Category | null;
  tone?: "dark" | "light";
  label: string;
  countLabel: (n: number) => string;
  className?: string;
}) {
  const { L, isAr } = useLang();
  const canvas = useRef<HTMLCanvasElement>(null);
  const nodes = (): MapNode[] =>
    COVERAGE_CITIES.map((c) => {
      const [x, y] = cityPoint(c);
      const d = data.find((v) => v.id === c.id);
      return { id: c.id, x, y, cats: d?.cats ?? [], weight: d?.count ?? 0 };
    });
  const initial = useRef(nodes);
  const scene = useScene(canvas, () => new OmanScene({ view: MAP_VIEW, land: OMAN_PATH, neighbors: NEIGHBORS_PATH, nodes: initial.current(), routes: COVERAGE_ROUTES, tone }));

  // data يجب أن تكون مستقرة (useMemo في الأب) حتى لا يُعاد بناء النبضات في كل رسم
  useEffect(() => {
    scene.current?.setNodes(data.map((d) => ({ id: d.id, x: 0, y: 0, cats: d.cats, weight: d.count })));
  }, [scene, data]);
  useEffect(() => scene.current?.setFocus(focus), [scene, focus]);
  useEffect(() => scene.current?.setSelected(selected), [scene, selected]);

  const dark = tone === "dark";

  return (
    <div className={`relative aspect-[786/1000] w-full select-none ${className}`}>
      <canvas ref={canvas} className="absolute inset-0 size-full" role="img" aria-label={label} />

      {AREA_LABELS.map((a) => {
        const [x, y] = project(a.lon, a.lat);
        return (
          <span
            key={a.name.en}
            aria-hidden
            className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 text-[10px] whitespace-nowrap md:text-[11px] ${a.sea ? "italic" : "font-semibold"} ${dark ? (a.sea ? "text-teal-300/45" : "text-white/25") : a.sea ? "text-teal-700/50" : "text-navy-800/30"} ${isAr ? "" : "tracking-[0.14em] uppercase"}`}
            style={pct(x, y)}
          >
            {L(a.name)}
          </span>
        );
      })}

      {COVERAGE_CITIES.map((c) => {
        const [x, y] = cityPoint(c);
        const d = data.find((v) => v.id === c.id);
        const count = d?.count ?? 0;
        const on = selected === c.id;
        const dim = focus && !d?.cats.includes(focus);
        return (
          <button
            key={c.id}
            type="button"
            onClick={() => onSelect(c.id)}
            aria-pressed={on}
            aria-label={`${L(c.name)}${c.port ? ` — ${L(c.port)}` : ""}: ${countLabel(count)}`}
            className={`group absolute -translate-x-1/2 -translate-y-1/2 rounded-full p-2 transition-opacity duration-300 ${dim ? "opacity-45" : "opacity-100"}`}
            style={pct(x, y)}
          >
            <svg viewBox="0 0 20 20" className={`size-4 transition-transform duration-300 group-hover:scale-125 ${on ? "scale-125" : ""}`} aria-hidden>
              <path
                d="M10 1.5l7.4 4.25v8.5L10 18.5l-7.4-4.25v-8.5z"
                className={dark ? (on ? "fill-teal-300 stroke-white" : count ? "fill-navy-800 stroke-teal-300" : "fill-navy-900 stroke-white/40") : on ? "fill-teal-600 stroke-navy-800" : count ? "fill-white stroke-teal-600" : "fill-white stroke-line-strong"}
                strokeWidth="2"
              />
              {c.port && <circle cx="10" cy="10" r="2.6" className={dark ? (on ? "fill-navy-900" : "fill-teal-300") : on ? "fill-white" : "fill-teal-600"} />}
            </svg>
            <span className={`pointer-events-none absolute flex items-center gap-1.5 whitespace-nowrap ${LABEL_POS[c.side]}`}>
              <span className={`text-[11px] font-semibold md:text-[13px] ${dark ? (on ? "text-white" : "text-white/75") : on ? "text-ink" : "text-ink-2"}`}>{L(c.name)}</span>
              {count > 0 && (
                <span className={`num rounded-full px-1.5 text-[10px] leading-4 font-semibold md:text-[11px] ${dark ? (on ? "bg-teal-300 text-navy-900" : "bg-white/10 text-teal-200") : on ? "bg-teal-600 text-white" : "bg-teal-50 text-teal-700"}`}>
                  {count}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}
