import { HardHat, Truck, Warehouse, type LucideIcon } from "lucide-react";
import type { Category } from "@/data/seed";
import { MARK_BOX, MARK_PIECES } from "./logoPaths";

// الرمز السداسي SVG — من مسارات الشعار الحقيقي. على الكحلي تصير القطع الكحلية بيضاء
export function Mark({ tone = "dark", size = 40 }: { tone?: "dark" | "light"; size?: number }) {
  const ink = tone === "light" ? "#FFFFFF" : "#0E2A57";
  return (
    <svg viewBox={`0 0 ${MARK_BOX.w} ${MARK_BOX.h}`} width={size} height={Math.round((size * MARK_BOX.h) / MARK_BOX.w)} className="shrink-0" aria-hidden>
      {MARK_PIECES.map((p, i) => (
        <path key={i} d={p.d} fill={p.teal ? "#4E9E98" : ink} />
      ))}
    </svg>
  );
}

// الرمز السداسي + الاسم. tone="light" للخلفيات الكحلية
export function Logo({ tone = "dark", size = 40, caption = true }: { tone?: "dark" | "light"; size?: number; caption?: boolean }) {
  const light = tone === "light";
  return (
    <span className="inline-flex items-center gap-2.5">
      <Mark tone={tone} size={size} />
      <span className="flex flex-col items-start gap-2.5">
        <span className={`text-[24px] leading-none font-bold ${light ? "text-white" : "text-navy-800"}`}>مَورِد</span>
        {caption && (
          <span dir="ltr" className={`text-[10px] leading-none font-semibold tracking-[0.12em] whitespace-nowrap ${light ? "text-white/70" : "text-navy-700/70"}`}>
            MAWRID · 3PL SOLUTIONS
          </span>
        )}
      </span>
    </span>
  );
}

export const CATEGORIES: { type: Category; icon: LucideIcon }[] = [
  { type: "employees", icon: HardHat },
  { type: "shipping", icon: Truck },
  { type: "storage", icon: Warehouse },
];

export const CATEGORY_ICON: Record<Category, LucideIcon> = { employees: HardHat, shipping: Truck, storage: Warehouse };

// خلفية مميزة لكل فئة بدل الإيموجي في النموذج الأولي
const TILE: Record<Category, string> = {
  employees: "from-navy-800 to-navy-600",
  shipping: "from-teal-600 to-teal-500",
  storage: "from-navy-700 to-teal-600",
};

export function CategoryTile({ type, className = "" }: { type: Category; className?: string }) {
  const Icon = CATEGORY_ICON[type];
  return (
    <div className={`relative grid place-items-center overflow-hidden bg-gradient-to-br text-white ${TILE[type]} ${className}`}>
      <div className="hex-grid absolute inset-0 opacity-70" />
      <Icon className="relative size-[34%] max-h-14 max-w-14 drop-shadow-sm" strokeWidth={1.6} />
    </div>
  );
}
