"use client";

import { ArrowLeft, ArrowRight, MapPinned } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo, useState } from "react";
import { NodeGlyph } from "@/components/brand";
import { StatusBadge } from "@/components/ui";
import { useLang } from "@/context/LanguageContext";
import { useLookups, useStore } from "@/context/StoreContext";
import { COVERAGE_CITIES, cityItems } from "@/data/coverage";
import { orderTotal } from "@/lib/domain/rules";
import { activeOrdersByCity, publishedByCity } from "@/lib/domain/selectors";
import type { Category } from "@/lib/domain/types";
import { arCount, enCount, type ArForms, type EnForms } from "@/lib/plural";
import { orderHref } from "@/lib/routes";

const OmanMap = dynamic(() => import("@/components/motion/OmanMap"), { ssr: false, loading: () => <div className="aspect-[786/1000] w-full" /> });

const ORDERS: { ar: ArForms; en: EnForms } = { ar: ["طلب واحد", "طلبان", "طلبات", "طلباً"], en: ["active request", "active requests"] };
const CITIES: { ar: ArForms; en: EnForms } = { ar: ["مدينة واحدة", "مدينتين", "مدن", "مدينة"], en: ["city", "cities"] };

/**
 * خريطة العمليات في لوحة الإدارة: الطلبات الجارية حسب مدينة المورد، من نفس بيانات العرض التجريبي.
 * نفس مكوّن خريطة الصفحة التعريفية، لكن العدد هنا = الطلبات النشطة لا الموارد المنشورة.
 */
export default function OperationsMap() {
  const s = useStore();
  const { resource } = useLookups();
  const { L, pick, isAr, money } = useLang();
  const byCity = useMemo(() => activeOrdersByCity(s), [s]);
  const published = useMemo(() => publishedByCity(s), [s]);
  const busiest = useMemo(() => COVERAGE_CITIES.map((c) => c.id).sort((a, b) => cityItems(byCity, COVERAGE_CITIES.find((c) => c.id === b)!).length - cityItems(byCity, COVERAGE_CITIES.find((c) => c.id === a)!).length)[0], [byCity]);
  const [picked, setPicked] = useState<string | null>(null);
  const selected = picked ?? busiest;
  const Arrow = isAr ? ArrowLeft : ArrowRight;
  const count = (n: number) => (isAr ? arCount(n, ORDERS.ar) : enCount(n, ORDERS.en));

  const data = useMemo(
    () =>
      COVERAGE_CITIES.map((c) => {
        const list = cityItems(byCity, c);
        return { id: c.id, count: list.length, cats: [...new Set(list.map((o) => s.resources.find((r) => r.id === o.resourceId)?.type).filter((x): x is Category => !!x))] };
      }),
    [byCity, s.resources],
  );

  const city = COVERAGE_CITIES.find((c) => c.id === selected)!;
  const orders = cityItems(byCity, city);
  const total = Object.values(byCity).reduce((a, l) => a + l.length, 0);
  const cityCount = data.filter((d) => d.count).length;

  return (
    <section className="on-dark relative isolate mt-6 overflow-hidden rounded-2xl bg-navy-900 text-white shadow-raised" aria-labelledby="ops-map-title">
      <div className="absolute inset-0 -z-10" style={{ background: "radial-gradient(60% 60% at 25% 40%, rgba(23,59,116,.6), transparent 70%)" }} aria-hidden />
      <div className="grid gap-6 p-5 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:p-7">
        <div className="mx-auto w-full max-w-[360px]">
          <OmanMap data={data} selected={selected} onSelect={setPicked} focus={null} label={pick("خريطة الطلبات الجارية حسب المدينة", "Map of active requests by city")} countLabel={count} />
        </div>
        <div className="flex min-w-0 flex-col">
          <div className="flex items-center gap-2 text-xs font-semibold text-teal-300">
            <MapPinned className="size-4" aria-hidden />
            {pick("خريطة العمليات", "Operations map")}
          </div>
          <h2 id="ops-map-title" className="mt-2 font-display text-2xl font-semibold">
            {isAr ? `${count(total)} في ${arCount(cityCount, CITIES.ar)}` : `${count(total)} across ${enCount(cityCount, CITIES.en)}`}
          </h2>
          <p className="mt-1.5 text-sm text-white/55">{pick("حسب مدينة المورد. اختر مدينة على الخريطة لترى طلباتها.", "By the resource's city. Pick a city on the map to see its requests.")}</p>

          <div className="mt-6 rounded-2xl bg-white/[0.04] p-4 ring-1 ring-white/[0.06]" aria-live="polite">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-display text-lg font-semibold">{L(city.name)}</h3>
              <span className="text-xs text-white/50">
                {pick("موارد منشورة", "Published resources")}: <span className="num font-semibold text-white/80">{cityItems(published, city).length}</span>
              </span>
            </div>
            {orders.length ? (
              <ul className="mt-3 divide-y divide-white/[0.07]">
                {orders.map((o) => {
                  const r = resource(o.resourceId);
                  return (
                    <li key={o.id}>
                      <Link href={orderHref(o.id)} className="group flex items-center gap-3 rounded-lg py-2.5">
                        {r && <NodeGlyph type={r.type} size={10} className="text-teal-300" />}
                        <span className="min-w-0 flex-1">
                          <span className="num block text-sm font-semibold text-white/90" dir="ltr">
                            {o.id}
                          </span>
                          <span className="block truncate text-xs text-white/50">{L(r)} · {money(orderTotal(o))}</span>
                        </span>
                        <StatusBadge status={o.status} />
                        <Arrow className="size-4 shrink-0 text-white/30 transition-colors group-hover:text-white/70" aria-hidden />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-white/50">{pick("لا طلبات جارية في هذه المدينة الآن.", "No active requests in this city right now.")}</p>
            )}
          </div>
          <p className="mt-auto pt-5 text-[11px] leading-relaxed text-white/40">{pick("البيانات تجريبية والمسارات توضيحية. لا يوجد تتبع موقع مرتبط.", "Demo data; routes are illustrative. No live location tracking is connected.")}</p>
        </div>
      </div>
    </section>
  );
}
