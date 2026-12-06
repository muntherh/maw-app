"use client";

import { BadgeCheck, MapPin, Star } from "lucide-react";
import Link from "next/link";
import { ResourcePhoto, WarehouseFacts } from "./WarehouseDetails";
import { resourceRating } from "@/lib/domain/discovery";
import { useLang } from "@/context/LanguageContext";
import { useLookups, useStore } from "@/context/StoreContext";
import { providerRating } from "@/lib/domain/rules";
import type { Resource } from "@/lib/domain/types";
import { resourceHref } from "@/lib/routes";

/** التقييم محسوب من تقييمات الطلبات الفعلية؛ بدون تقييمات يظهر «لا تقييمات بعد» بدل رقم مخترع */
export function RatingInline({ providerId, resourceId, className = "" }: { providerId: string; resourceId?: string; className?: string }) {
  const { orders } = useStore();
  const { pick } = useLang();
  const r = resourceId ? resourceRating(orders, resourceId) : providerRating(orders, providerId);
  if (!r.count) return <span className={`text-xs text-subtle ${className}`}>{pick("لا تقييمات بعد", "No reviews yet")}</span>;
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-semibold text-ink-2 ${className}`}>
      <Star className="size-3.5 fill-warning-500 text-warning-500" aria-hidden />
      <span className="num">{r.avg.toFixed(1)}</span>
      <span className="font-normal text-muted">({r.count})</span>
    </span>
  );
}

export function ResourceCard({ r }: { r: Resource }) {
  const { L, city, t, money, isAr } = useLang();
  const { provider } = useLookups();
  const p = provider(r.providerId);
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-card transition-[box-shadow,transform] duration-300 ease-out-expo hover:-translate-y-0.5 hover:shadow-raised">
      <ResourcePhoto r={r} className="h-44" gallery={false} />
      <span className="absolute top-3 end-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-navy-800 shadow-sm">{t(r.type)}</span>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-base font-bold text-ink">
          <Link href={resourceHref(r.id)} className="after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:rounded-2xl focus-visible:after:ring-2 focus-visible:after:ring-teal-500">
            {L(r)}
          </Link>
        </h3>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
          <span className="inline-flex items-center gap-1">
            <BadgeCheck className="size-3.5 text-teal-600" aria-hidden />
            {L(p)}
          </span>
          <span className="inline-flex items-center gap-1">
            <MapPin className="size-3.5" aria-hidden />
            {city(r)}
          </span>
        </div>
        <p className="mt-3 line-clamp-2 text-[13px] leading-relaxed text-muted">{isAr ? r.descAr : r.descEn}</p>
        <WarehouseFacts r={r} />
        <div className="mt-auto flex items-end justify-between gap-3 border-t border-line pt-4">
          <div>
            <div className="num font-display text-lg font-semibold text-navy-800">{money(r.price)}</div>
            <div className="text-[11px] text-muted">
              {t("per")} {isAr ? r.unitAr : r.unitEn}
            </div>
          </div>
          <RatingInline providerId={r.providerId} resourceId={r.id} />
        </div>
      </div>
    </article>
  );
}
