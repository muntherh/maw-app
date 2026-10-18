"use client";

import { Search } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { CATEGORIES } from "@/components/brand";
import { ResourceCard } from "@/components/platform/resources";
import { Empty, Input, PageHeader, Select } from "@/components/ui";
import { useLang } from "@/context/LanguageContext";
import { useStore } from "@/context/StoreContext";
import type { Category } from "@/data/seed";
import { isVisible } from "@/lib/orders";

function Explore() {
  const { providers, resources } = useStore();
  const { t, L, city } = useLang();
  const initial = useSearchParams().get("type") as Category | null;
  const [type, setType] = useState<Category | "all">(initial && CATEGORIES.some((c) => c.type === initial) ? initial : "all");
  const [where, setWhere] = useState("all");
  const [q, setQ] = useState("");

  const provider = (id: string) => providers.find((p) => p.id === id);
  const published = resources.filter((r) => isVisible(r, provider(r.providerId)));
  const cities = [...new Set(published.map((r) => city(r)))];
  const list = useMemo(
    () =>
      published.filter(
        (r) =>
          (type === "all" || r.type === type) &&
          (where === "all" || city(r) === where) &&
          `${L(r)} ${L(provider(r.providerId))} ${city(r)}`.toLowerCase().includes(q.trim().toLowerCase()),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [published, type, where, q, L, city],
  );

  return (
    <>
      <PageHeader title={t("explore")} sub={t("categoriesSub")} />

      <div className="mb-6 rounded-2xl border border-line bg-white p-3">
        <div className="grid gap-3 md:grid-cols-[1fr_200px]">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 start-3.5 size-4 -translate-y-1/2 text-muted" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("searchPlaceholder")} className="ps-10" />
          </div>
          <Select value={where} onChange={(e) => setWhere(e.target.value)}>
            <option value="all">{t("allCities")}</option>
            {cities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
        </div>
        <div className="mt-3 flex gap-2 overflow-x-auto">
          {(["all", ...CATEGORIES.map((c) => c.type)] as const).map((c) => {
            const Icon = CATEGORIES.find((x) => x.type === c)?.icon;
            return (
              <button
                key={c}
                type="button"
                onClick={() => setType(c)}
                className={`flex h-9 shrink-0 items-center gap-2 rounded-xl px-3.5 text-[13px] font-semibold transition-colors ${
                  type === c ? "bg-navy-800 text-white" : "bg-canvas text-muted hover:text-ink"
                }`}
              >
                {Icon && <Icon className="size-4" />}
                {t(c)}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mb-4 text-sm text-muted">
        <b className="text-ink tabular-nums">{list.length}</b> {t("activeResources")}
      </div>
      {list.length ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((r) => (
            <ResourceCard key={r.id} r={r} />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-line bg-white">
          <Empty>{t("noItems")}</Empty>
        </div>
      )}
    </>
  );
}

export default function ExplorePage() {
  return (
    <Suspense>
      <Explore />
    </Suspense>
  );
}
