"use client";

import { ArrowLeft, ArrowRight, MapPin, Star } from "lucide-react";
import Link from "next/link";
import { CATEGORIES, CATEGORY_ICON, CategoryTile } from "@/components/brand";
import { useLang } from "@/context/LanguageContext";
import { useLookups } from "@/context/StoreContext";
import type { DictKey } from "@/data/i18n";
import type { Category, Resource } from "@/data/seed";

export function ResourceCard({ r }: { r: Resource }) {
  const { L, city, t, money, isAr } = useLang();
  const { provider } = useLookups();
  const p = provider(r.providerId);
  const Arrow = isAr ? ArrowLeft : ArrowRight;
  return (
    <Link
      href={`/resources/${r.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-white transition-all hover:-translate-y-0.5 hover:shadow-xl hover:shadow-navy-900/[0.07]"
    >
      <div className="relative">
        <CategoryTile type={r.type} className="h-32" />
        <span className="absolute top-3 start-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-navy-800">{t(r.type)}</span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-base font-bold text-ink">{L(r)}</h3>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
          <span className="flex items-center gap-1">
            <MapPin className="size-3.5" />
            {city(r)}
          </span>
          <span>{L(p)}</span>
          {p && p.rating > 0 && (
            <span className="flex items-center gap-1">
              <Star className="size-3.5 fill-amber-400 text-amber-400" />
              {p.rating}
            </span>
          )}
        </div>
        <p className="mt-3 line-clamp-2 text-[13px] leading-relaxed text-muted">{isAr ? r.descAr : r.descEn}</p>
        <div className="mt-auto flex items-end justify-between gap-3 border-t border-line pt-4 mt-5">
          <div>
            <div className="text-lg font-bold text-navy-800 tabular-nums">{money(r.price)}</div>
            <div className="text-[11px] text-muted">
              {t("per")} {isAr ? r.unitAr : r.unitEn}
            </div>
          </div>
          <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-teal-600">
            {t("details")}
            <Arrow className="size-3.5 transition-transform group-hover:-translate-x-0.5 rtl:group-hover:translate-x-0.5" />
          </span>
        </div>
      </div>
    </Link>
  );
}

export function CategoryCards() {
  const { t, isAr } = useLang();
  const Arrow = isAr ? ArrowLeft : ArrowRight;
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {CATEGORIES.map(({ type, icon: Icon }) => (
        <Link
          key={type}
          href={`/explore?type=${type}`}
          className="group flex items-center gap-4 rounded-2xl border border-line bg-white p-5 transition-colors hover:border-teal-500/50"
        >
          <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-teal-50 text-teal-600 transition-colors group-hover:bg-navy-800 group-hover:text-white">
            <Icon className="size-5" />
          </div>
          <div className="min-w-0">
            <div className="font-bold text-ink">{t(type)}</div>
            <div className="mt-0.5 text-xs leading-relaxed text-muted">{t(`${type}Desc` as DictKey)}</div>
          </div>
          <Arrow className="ms-auto size-4 shrink-0 text-muted group-hover:text-teal-600" />
        </Link>
      ))}
    </div>
  );
}

export function CategoryIcon({ type, className = "size-5" }: { type: Category; className?: string }) {
  const Icon = CATEGORY_ICON[type];
  return <Icon className={className} />;
}
