"use client";

import { motion, useInView } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Category } from "@/lib/domain/types";
import { axialToPixel, cubic, hexSpiral, type Vec } from "@/lib/motion/math";

/*
  رسومات الخدمات — SVG مولّد رياضياً، يتحرك فقط وهو ظاهر (useInView) وبـ transform/opacity فقط.
  - القوى العاملة: 12 عقدة (أشخاص) تنتقل بنابض بين تشكيلات: فرق ← خط ← خلية سداسية.
  - النقل: مسار بيزييه بين مستودعين، ومركبات تسير عليه بمواضع محسوبة من المنحنى نفسه.
  - التخزين: خلايا سداسية تمتلئ وتُفرَّغ بالتتابع (سعة تُحجز ثم تُعاد).
*/

const W = 400;
const H = 240;

function Workforce({ active }: { active: boolean }) {
  const formations = useMemo<Vec[][]>(() => {
    const crews: Vec[] = [];
    // ثلاث فرق من أربعة
    [-120, 0, 120].forEach((cx) => [[-19, -19], [19, -19], [-19, 19], [19, 19]].forEach(([x, y]) => crews.push({ x: cx + x, y: y })));
    const line: Vec[] = Array.from({ length: 12 }, (_, i) => ({ x: -154 + i * 28, y: Math.sin(i * 0.6) * 14 }));
    const hex: Vec[] = hexSpiral(2)
      .map(([q, r]) => axialToPixel(q, r, 24))
      .sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y))
      .slice(1, 13);
    return [crews, line, hex];
  }, []);
  const [f, setF] = useState(0);
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setF((x) => (x + 1) % formations.length), 2400);
    return () => clearInterval(id);
  }, [active, formations.length]);
  return (
    <g transform={`translate(${W / 2} ${H / 2})`}>
      {formations[f].map((p, i) => (
        <motion.circle
          key={i}
          r={i % 5 === 0 ? 8.5 : 7}
          fill={i % 5 === 0 ? "#9dd0cb" : "#ffffff"}
          fillOpacity={i % 5 === 0 ? 1 : 0.85}
          initial={false}
          animate={{ x: p.x, y: p.y }}
          transition={{ type: "spring", stiffness: 120, damping: 14, delay: i * 0.025 }}
        />
      ))}
    </g>
  );
}

function Transport({ active }: { active: boolean }) {
  const A = { x: 52, y: 176 };
  const B = { x: 348, y: 64 };
  const c1 = { x: 160, y: 210 };
  const c2 = { x: 230, y: 20 };
  const path = `M${A.x} ${A.y} C${c1.x} ${c1.y} ${c2.x} ${c2.y} ${B.x} ${B.y}`;
  const keys = useMemo(() => {
    const xs: number[] = [];
    const ys: number[] = [];
    const out = { x: 0, y: 0 };
    for (let i = 0; i <= 40; i++) {
      cubic(A, c1, c2, B, i / 40, out);
      xs.push(out.x);
      ys.push(out.y);
    }
    return { xs, ys };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <g>
      <path d={path} fill="none" stroke="#ffffff" strokeOpacity=".14" strokeWidth="10" strokeLinecap="round" />
      <path d={path} fill="none" stroke="#9dd0cb" strokeOpacity=".55" strokeWidth="1.5" strokeDasharray="2 7" strokeLinecap="round" />
      {[A, B].map((p, i) => (
        <path key={i} d={`M${p.x} ${p.y - 16}l13.9 8v16L${p.x} ${p.y + 16}l-13.9-8v-16z`} fill="none" stroke="#ffffff" strokeOpacity=".7" strokeWidth="1.5" />
      ))}
      {[0, 1, 2].map((k) => (
        <motion.path
          key={k}
          d="M0 -7L7 0L0 7L-7 0Z"
          fill="#9dd0cb"
          initial={{ x: keys.xs[0], y: keys.ys[0], opacity: 0 }}
          animate={active ? { x: keys.xs, y: keys.ys, opacity: [0, 1, 1, 1, 0] } : { x: keys.xs[0], y: keys.ys[0], opacity: 0 }}
          transition={{ duration: 3.6, ease: "linear", repeat: Infinity, delay: k * 1.2, opacity: { duration: 3.6, times: [0, 0.08, 0.5, 0.92, 1], repeat: Infinity, delay: k * 1.2 } }}
        />
      ))}
    </g>
  );
}

function Storage({ active }: { active: boolean }) {
  const cells = useMemo(
    () =>
      hexSpiral(2)
        .map(([q, r]) => axialToPixel(q, r, 24))
        .sort((a, b) => a.y - b.y || a.x - b.x),
    [],
  );
  return (
    <g transform={`translate(${W / 2} ${H / 2})`}>
      {cells.map((p, i) => (
        <g key={i} transform={`translate(${p.x} ${p.y})`}>
          <path d="M0 -21l18.2 10.5v21L0 21l-18.2-10.5v-21z" fill="none" stroke="#ffffff" strokeOpacity=".22" strokeWidth="1.2" />
          <motion.path
            d="M0 -16l13.9 8v16L0 16l-13.9-8v-16z"
            fill={i % 4 === 0 ? "#9dd0cb" : "#ffffff"}
            initial={{ opacity: 0.06, scale: 0.6 }}
            animate={active ? { opacity: [0.06, i % 4 === 0 ? 0.95 : 0.7, 0.7, 0.06], scale: [0.6, 1, 1, 0.6] } : { opacity: 0.06, scale: 0.6 }}
            transition={{ duration: 5.2, times: [0, 0.18, 0.72, 1], repeat: Infinity, delay: i * 0.11, ease: "easeInOut" }}
          />
        </g>
      ))}
    </g>
  );
}

export default function ServiceVisual({ type }: { type: Category }) {
  const ref = useRef<SVGSVGElement>(null);
  const inView = useInView(ref, { margin: "-10% 0px" });
  return (
    <svg ref={ref} viewBox={`0 0 ${W} ${H}`} className="size-full" aria-hidden>
      {type === "employees" && <Workforce active={inView} />}
      {type === "shipping" && <Transport active={inView} />}
      {type === "storage" && <Storage active={inView} />}
    </svg>
  );
}
