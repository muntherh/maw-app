"use client";

import { Search, SearchX, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { CATEGORIES } from "@/components/brand";
import { ResourceCard } from "@/components/platform/resources";
import { Button, EmptyState, Input, PageHeader, Segmented, Select, Skeleton } from "@/components/ui";
import { useLang } from "@/context/LanguageContext";
import { useStore } from "@/context/StoreContext";
import { isVisible } from "@/lib/domain/rules";
import { distanceKm, matchesResource, normalizeSearch, validCoordinates, validRequestedArea } from "@/lib/domain/discovery";
import type { Coordinates } from "@/lib/domain/types";
import type { Category } from "@/lib/domain/types";

type Sort = "relevance" | "price_asc" | "price_desc";

function Explore() {
  const { providers, resources } = useStore();
  const { t, city, pick } = useLang();
  const params = useSearchParams();
  const router = useRouter();
  const path = usePathname();

  // الفلاتر تعيش في الرابط: الرجوع والمشاركة وإعادة التحميل تحفظها
  const rawType = params.get("type");
  const type: Category | "all" = CATEGORIES.some((c) => c.type === rawType) ? (rawType as Category) : "all";
  const where = params.get("city") ?? "all";
  const sort = (params.get("sort") as Sort) ?? "relevance";
  const q = params.get("q") ?? "";
  const area = params.get("area") ?? "";
  const minArea = Number(area);
  const [position, setPosition] = useState<Coordinates>();
  const [radius, setRadius] = useState(25);
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState(false);
  function locate() {
    setGeoError(false);
    if (!navigator.geolocation) { setGeoError(true); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(result => {
      setPosition({ lat: result.coords.latitude, lng: result.coords.longitude }); setLocating(false);
    }, () => { setLocating(false); setGeoError(true); }, { timeout: 10000, maximumAge: 60000 });
  }

  function update(patch: Record<string, string | null>) {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (!v || v === "all" || v === "relevance") next.delete(k);
      else next.set(k, v);
    }
    const qs = next.toString();
    router.replace(qs ? `${path}?${qs}` : path, { scroll: false });
  }

  const published = useMemo(() => resources.filter((r) => isVisible(r, providers.find((p) => p.id === r.providerId))), [resources, providers]);
  const cities = [...new Map(published.map(r => [r.cityEn, r])).values()].sort((a, b) => city(a).localeCompare(city(b)));
  const selectedCity = published.find(r => [r.city, r.cityEn].includes(where))?.cityEn ?? "all";
  const term = normalizeSearch(q);

  const matching = useMemo(() => published.filter((r) => {
      const p = providers.find((x) => x.id === r.providerId);
      return (where === "all" || [r.city, r.cityEn].includes(where))
        && matchesResource(r, term, `${p?.ar ?? ""} ${p?.en ?? ""}`)
        && (!area || (r.type === "storage" && !!r.warehouse && validRequestedArea(minArea, r.warehouse)))
        && (!position || (validCoordinates(r.coordinates) && distanceKm(position, r.coordinates) <= radius));
    }), [published, providers, where, term, area, minArea, position, radius]);

  const list = useMemo(() => {
    const found = matching.filter(r => type === "all" || r.type === type);
    if (position) found.sort((a, b) => distanceKm(position, a.coordinates!) - distanceKm(position, b.coordinates!));
    if (sort === "price_asc") found.sort((a, b) => a.price - b.price);
    if (sort === "price_desc") found.sort((a, b) => b.price - a.price);
    return found;
  }, [matching, type, sort, position]);

  const filtered = type !== "all" || where !== "all" || term || area || position;
  const counts = (c: Category | "all") => matching.filter(r => c === "all" || r.type === c).length;

  return (
    <>
      <PageHeader title={pick("استكشف الموارد", "Browse resources")} sub={pick("كل ما يظهر هنا منشور من مزودين اعتمدت الإدارة وثائقهم. الأسعار لكل وحدة في اليوم.", "Everything here is published by providers whose documents were approved. Prices are per unit, per day.")} />

      <div className="mb-6 space-y-3">
        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_200px_190px]">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 start-3.5 size-4 -translate-y-1/2 text-muted" aria-hidden />
            <Input
              type="search"
              value={q}
              onChange={(e) => {
                update({ q: e.target.value || null });
              }}
              placeholder={pick("ابحث بالمنطقة مثل السيب أو باسم الخدمة", "Search by name, provider or city")}
              aria-label={pick("بحث في الموارد", "Search resources")}
              className="ps-10 pe-10 [&::-webkit-search-cancel-button]:hidden"
            />
            {q && (
              <button type="button" onClick={() => update({ q: null })} className="absolute top-1/2 end-2 grid size-7 -translate-y-1/2 place-items-center rounded-lg text-muted hover:bg-sunken" aria-label={pick("مسح البحث", "Clear search")}>
                <X className="size-4" />
              </button>
            )}
          </div>
          <Select value={selectedCity} onChange={(e) => update({ city: e.target.value })} aria-label={t("city")}>
            <option value="all">{t("allCities")}</option>
            {cities.map((c) => (
              <option key={c.cityEn} value={c.cityEn}>
                {city(c)}
              </option>
            ))}
          </Select>
          <Select value={sort} onChange={(e) => update({ sort: e.target.value })} aria-label={pick("الترتيب", "Sort")}>
            <option value="relevance">{pick("الترتيب الافتراضي", "Default order")}</option>
            <option value="price_asc">{pick("السعر: الأقل أولاً", "Price: low to high")}</option>
            <option value="price_desc">{pick("السعر: الأعلى أولاً", "Price: high to low")}</option>
          </Select>
        </div>
        <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-line bg-surface p-4">
          <label className="text-sm"><span className="mb-2 block">{pick("المساحة المطلوبة (م²)", "Required area (m²)")}</span><Input type="number" min="1" max="100000" value={area} onChange={e => update({ area: e.target.value, type: e.target.value ? "storage" : type })} placeholder={pick("مثال: 150", "e.g. 150")} /></label>
          <Button variant="secondary" loading={locating} onClick={locate}>{pick("بالقرب مني · GPS", "Near me · GPS")}</Button>
          {position && <><label className="text-sm"><span className="mb-2 block">{pick("نطاق البحث", "Search radius")}</span><Select value={radius} onChange={e => setRadius(Number(e.target.value))}>{[5, 10, 25, 50, 100].map(n => <option key={n} value={n}>{n} {pick("كم", "km")}</option>)}</Select></label><Button variant="secondary" onClick={() => setPosition(undefined)}>{pick("إلغاء الموقع", "Clear location")}</Button></>}
          <p className="w-full text-xs text-muted">{pick("الأعداد تخص العروض المسجلة في مورد فقط. بيانات المستودعات الحالية تجريبية. الموقع يُستخدم للبحث ولا يُحفظ.", "Counts cover listings in Mawrid only. Current warehouses are demo data. Your location is used for this search and is not saved.")}</p>
          {geoError && <p role="alert" className="w-full text-sm text-danger-700">{pick("تعذر تحديد موقعك. اسمح بالوصول أو ابحث باسم المنطقة.", "Could not locate you. Allow location access or search by area.")}</p>}
        </div>
        <Segmented
          label={pick("الفئة", "Category")}
          value={type}
          onChange={(v) => update({ type: v })}
          className="w-fit"
          options={[
            { value: "all" as const, label: pick("الكل", "All"), count: counts("all") },
            ...CATEGORIES.map((c) => ({ value: c.type, label: t(c.type), icon: c.icon, count: counts(c.type) })),
          ]}
        />
      </div>

      <div className="mb-4 flex items-center justify-between text-sm text-muted" aria-live="polite">
        <span>
          <b className="num text-ink">{list.length}</b> {pick("نتيجة", list.length === 1 ? "result" : "results")} · {list.filter(r => r.type === "storage").length} {pick("مستودع مطابق", "matching warehouses")}
        </span>
        {filtered && (
          <button type="button" onClick={() => (setPosition(undefined), setGeoError(false), router.replace(path, { scroll: false }))} className="font-semibold text-navy-700 hover:text-teal-700">
            {pick("مسح الفلاتر", "Clear filters")}
          </button>
        )}
      </div>

      {list.length ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((r) => (
            <div key={r.id}>{position && r.coordinates && <p className="mb-2 text-xs text-muted">{distanceKm(position, r.coordinates).toFixed(1)} {pick("كم بخط مستقيم", "km straight-line distance")}</p>}<ResourceCard r={r} /></div>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-line bg-surface shadow-card">
          <EmptyState
            icon={SearchX}
            title={pick("لا توجد موارد مطابقة", "No matching resources")}
            body={pick("جرّب مدينة أخرى أو فئة مختلفة. الموارد تظهر فقط بعد اعتماد مزوديها.", "Try another city or category. Resources only appear once their providers are approved.")}
            action={
              <Button variant="secondary" onClick={() => (setPosition(undefined), setGeoError(false), router.replace(path, { scroll: false }))}>
                {pick("عرض كل الموارد", "Show all resources")}
              </Button>
            }
          />
        </div>
      )}
    </>
  );
}

export default function ExplorePage() {
  return (
    <Suspense
      fallback={
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-72 rounded-2xl" />
          ))}
        </div>
      }
    >
      <Explore />
    </Suspense>
  );
}
