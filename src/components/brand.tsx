"use client";

import { motion } from "framer-motion";
import { HardHat, Truck, Warehouse, type LucideIcon } from "lucide-react";
import type { Category } from "@/lib/domain/types";
import { axialToPixel, hexSpiral, rng } from "@/lib/motion/math";
import { LOCKUP, MARK_BOX, MARK_PIECES, WORDMARK, WORD_BOX } from "./logoPaths";

const TEAL = "#4E9E98";
const NAVY = "#0E2A57";

/** الرمز السداسي — من مسارات الشعار الحقيقي. على الكحلي تصير القطع الكحلية بيضاء */
export function Mark({ tone = "dark", size = 40, className = "" }: { tone?: "dark" | "light"; size?: number; className?: string }) {
  const ink = tone === "light" ? "#FFFFFF" : NAVY;
  return (
    <svg viewBox={`0 0 ${MARK_BOX.w} ${MARK_BOX.h}`} width={size} height={Math.round((size * MARK_BOX.h) / MARK_BOX.w)} className={`shrink-0 ${className}`} aria-hidden>
      {MARK_PIECES.map((p, i) => (
        <path key={i} d={p.d} fill={p.teal ? TEAL : ink} />
      ))}
    </svg>
  );
}

/** الشعار الأفقي الحقيقي (الرمز + «مَورِد» + MAWRID · 3PL SOLUTIONS) بارتفاع height */
export function Logo({ tone = "dark", height = 38, className = "" }: { tone?: "dark" | "light"; height?: number; className?: string }) {
  const ink = tone === "light" ? "#FFFFFF" : NAVY;
  return (
    <svg viewBox={`0 0 ${LOCKUP.w} ${LOCKUP.h}`} height={height} width={Math.round((height * LOCKUP.w) / LOCKUP.h)} className={`shrink-0 ${className}`} role="img" aria-label="مَورِد — MAWRID">
      <g transform={`translate(${MARK_BOX.x} ${MARK_BOX.y})`}>
        {MARK_PIECES.map((p, i) => (
          <path key={i} d={p.d} fill={p.teal ? TEAL : ink} />
        ))}
      </g>
      <path transform={`translate(${WORD_BOX.x} ${WORD_BOX.y})`} fill={ink} d={WORDMARK} />
    </svg>
  );
}

/**
 * الرمز بحركة «فتحة العدسة»: القطع الخمس تدور حول مركز السداسي وتنغلق في مكانها،
 * كأن الشعار يجمع الموارد. transform و opacity فقط.
 */
export function AnimatedMark({ size = 64, tone = "light", delay = 0.1 }: { size?: number; tone?: "light" | "dark"; delay?: number }) {
  const ink = tone === "light" ? "#FFFFFF" : NAVY;
  const cx = MARK_BOX.w / 2;
  const cy = MARK_BOX.h / 2;
  return (
    <svg viewBox={`0 0 ${MARK_BOX.w} ${MARK_BOX.h}`} width={size} height={Math.round((size * MARK_BOX.h) / MARK_BOX.w)} aria-hidden className="overflow-visible">
      {MARK_PIECES.map((p, i) => (
        <motion.path
          key={i}
          d={p.d}
          fill={p.teal ? TEAL : ink}
          style={{ transformBox: "view-box", transformOrigin: `${cx}px ${cy}px` }}
          initial={{ opacity: 0, rotate: -72, scale: 0.55 }}
          animate={{ opacity: 1, rotate: 0, scale: 1 }}
          transition={{ duration: 1.15, delay: delay + (p.teal ? 0.5 : i * 0.09), ease: [0.16, 1, 0.3, 1] }}
        />
      ))}
    </svg>
  );
}

export const CATEGORIES: { type: Category; icon: LucideIcon }[] = [
  { type: "employees", icon: HardHat },
  { type: "shipping", icon: Truck },
  { type: "storage", icon: Warehouse },
];

export const CATEGORY_ICON: Record<Category, LucideIcon> = { employees: HardHat, shipping: Truck, storage: Warehouse };

/** رمز كل فئة في لغة الشبكة: ○ موظفون، ◇ نقل، □ تخزين — نفس أشكال العقد في المشهد الرئيسي */
export function NodeGlyph({ type, size = 12, className = "" }: { type: Category | "business"; size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 12 12" width={size} height={size} className={`shrink-0 ${className}`} aria-hidden>
      {type === "employees" && <circle cx="6" cy="6" r="4" fill="currentColor" />}
      {type === "shipping" && <path d="M6 1l5 5-5 5-5-5z" fill="currentColor" />}
      {type === "storage" && <rect x="2" y="2" width="8" height="8" fill="currentColor" />}
      {type === "business" && <path d="M6 1l4.33 2.5v5L6 11 1.67 8.5v-5z" fill="none" stroke="currentColor" strokeWidth="1.3" />}
    </svg>
  );
}

/**
 * غلاف بصري لكل مورد بدل الصور: نمط من أشكال فئته على شبكة سداسية،
 * يتولد رياضياً من معرف المورد (نفس النمط دائماً لنفس المورد، ومختلف بين الموارد).
 */
export function CategoryTile({ type, seed = type, className = "", showIcon = true }: { type: Category; seed?: string; className?: string; showIcon?: boolean }) {
  const Icon = CATEGORY_ICON[type];
  const random = rng([...seed].reduce((a, c) => a * 31 + c.charCodeAt(0), 7));
  const cells = hexSpiral(6)
    .map(([q, r]) => ({ ...axialToPixel(q, r, 9), k: random() }))
    .filter((c) => Math.abs(c.x) < 150 && Math.abs(c.y) < 62);
  const shape = (x: number, y: number, s: number) =>
    type === "employees" ? <circle cx={x} cy={y} r={s} /> : type === "shipping" ? <path d={`M${x} ${y - s * 1.3}l${s * 1.3} ${s * 1.3}-${s * 1.3} ${s * 1.3}-${s * 1.3}-${s * 1.3}z`} /> : <rect x={x - s} y={y - s} width={s * 2} height={s * 2} />;
  const bg = type === "employees" ? "from-navy-800 to-navy-700" : type === "shipping" ? "from-navy-900 to-navy-800" : "from-navy-800 to-teal-800";
  return (
    <div className={`relative overflow-hidden bg-gradient-to-br ${bg} ${className}`}>
      <svg viewBox="-150 -62 300 124" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full" aria-hidden>
        {cells.map((c, i) =>
          c.k < 0.62 ? (
            <g key={i} fill={c.k < 0.12 ? "#9dd0cb" : "#ffffff"} opacity={c.k < 0.12 ? 0.9 : 0.06 + c.k * 0.12}>
              {shape(c.x, c.y, c.k < 0.12 ? 2.4 : 1.7)}
            </g>
          ) : null,
        )}
      </svg>
      {showIcon && (
        <div className="absolute bottom-3 start-3 grid size-9 place-items-center rounded-xl bg-white/10 text-white ring-1 ring-white/15 ring-inset">
          <Icon className="size-[18px]" strokeWidth={1.75} />
        </div>
      )}
    </div>
  );
}
