import Image from "next/image";
import { HardHat, Truck, Warehouse, type LucideIcon } from "lucide-react";
import type { Category } from "@/data/seed";

// الرمز السداسي + الاسم. tone="light" للخلفيات الكحلية
export function Logo({ tone = "dark", size = 40, caption = true }: { tone?: "dark" | "light"; size?: number; caption?: boolean }) {
  return (
    <span className="inline-flex items-center gap-3">
      <span
        className={`grid shrink-0 place-items-center rounded-xl ${tone === "light" ? "bg-white" : "bg-white ring-1 ring-navy-800/10"}`}
        style={{ width: size, height: size }}
      >
        <Image src="/brand/mark.png" alt="" width={size} height={size} className="h-[72%] w-[72%] object-contain" priority />
      </span>
      <span className="leading-none">
        <span className={`block text-[22px] font-bold ${tone === "light" ? "text-white" : "text-navy-800"}`}>مَورِد</span>
        {caption && (
          <span dir="ltr" className={`mt-1 block text-[9.5px] font-semibold tracking-[0.18em] ${tone === "light" ? "text-white/55" : "text-muted"}`}>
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
