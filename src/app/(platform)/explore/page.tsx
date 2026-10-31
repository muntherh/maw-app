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
  const [q, setQ] = useState(params.get("q") ?? "");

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
  const cities = [...new Set(published.map((r) => city(r)))].sort();
  const term = q.trim().toLowerCase();

  const list = useMemo(() => {
    const found = published.filter((r) => {
      const p = providers.find((x) => x.id === r.providerId);
      const hay = `${r.ar} ${r.en} ${p?.ar} ${p?.en} ${r.city} ${r.cityEn} ${r.descAr} ${r.descEn}`.toLowerCase();
      return (type === "all" || r.type === type) && (where === "all" || city(r) === where) && (!term || hay.includes(term));
    });
    if (sort === "price_asc") found.sort((a, b) => a.price - b.price);
    if (sort === "price_desc") found.sort((a, b) => b.price - a.price);
    return found;
  }, [published, providers, type, where, term, sort, city]);

  const filtered = type !== "all" || where !== "all" || term;
  const counts = (c: Category | "all") => published.filter((r) => (c === "all" || r.type === c) && (where === "all" || city(r) === where)).length;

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
                setQ(e.target.value);
                update({ q: e.target.value.trim() || null });
              }}
              placeholder={pick("ابحث بالاسم أو المزود أو المدينة", "Search by name, provider or city")}
              aria-label={pick("بحث في الموارد", "Search resources")}
              className="ps-10 pe-10 [&::-webkit-search-cancel-button]:hidden"
            />
            {q && (
              <button type="button" onClick={() => (setQ(""), update({ q: null }))} className="absolute top-1/2 end-2 grid size-7 -translate-y-1/2 place-items-center rounded-lg text-muted hover:bg-sunken" aria-label={pick("مسح البحث", "Clear search")}>
                <X className="size-4" />
              </button>
            )}
          </div>
          <Select value={where} onChange={(e) => update({ city: e.target.value })} aria-label={t("city")}>
            <option value="all">{t("allCities")}</option>
            {cities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
          <Select value={sort} onChange={(e) => update({ sort: e.target.value })} aria-label={pick("الترتيب", "Sort")}>
            <option value="relevance">{pick("الترتيب الافتراضي", "Default order")}</option>
            <option value="price_asc">{pick("السعر: الأقل أولاً", "Price: low to high")}</option>
            <option value="price_desc">{pick("السعر: الأعلى أولاً", "Price: high to low")}</option>
          </Select>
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
          <b className="num text-ink">{list.length}</b> {pick("نتيجة", list.length === 1 ? "result" : "results")}
        </span>
        {filtered && (
          <button type="button" onClick={() => (setQ(""), router.replace(path, { scroll: false }))} className="font-semibold text-navy-700 hover:text-teal-700">
            {pick("مسح الفلاتر", "Clear filters")}
          </button>
        )}
      </div>

      {list.length ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((r) => (
            <ResourceCard key={r.id} r={r} />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-line bg-surface shadow-card">
          <EmptyState
            icon={SearchX}
            title={pick("لا توجد موارد مطابقة", "No matching resources")}
            body={pick("جرّب مدينة أخرى أو فئة مختلفة. الموارد تظهر فقط بعد اعتماد مزوديها.", "Try another city or category. Resources only appear once their providers are approved.")}
            action={
              <Button variant="secondary" onClick={() => (setQ(""), router.replace(path, { scroll: false }))}>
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
