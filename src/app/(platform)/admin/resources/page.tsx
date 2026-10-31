"use client";

import { Boxes, Search } from "lucide-react";
import { useState } from "react";
import { CATEGORY_ICON } from "@/components/brand";
import { useAdminFlows } from "@/components/platform/admin";
import { Badge, Button, DataTable, EmptyState, Input, PageHeader, Segmented, StatusBadge, type Column } from "@/components/ui";
import { useLang } from "@/context/LanguageContext";
import { useLookups, useStore } from "@/context/StoreContext";
import { isVisible, providerVerified } from "@/lib/domain/rules";
import type { Resource } from "@/lib/domain/types";

type F = "pending" | "live" | "hidden" | "all";

export default function AdminResources() {
  const s = useStore();
  const { provider } = useLookups();
  const { L, t, city, money, pick, isAr } = useLang();
  const admin = useAdminFlows();
  const [f, setF] = useState<F>(s.resources.some((r) => r.status === "pending") ? "pending" : "all");
  const [q, setQ] = useState("");
  const live = (r: Resource) => isVisible(r, provider(r.providerId));
  const match: Record<F, (r: Resource) => boolean> = { pending: (r) => r.status === "pending", live, hidden: (r) => !live(r) && r.status !== "pending", all: () => true };
  const term = q.trim().toLowerCase();
  const rows = s.resources.filter((r) => match[f](r) && (!term || `${r.ar} ${r.en} ${provider(r.providerId)?.ar} ${provider(r.providerId)?.en}`.toLowerCase().includes(term)));

  const why = (r: Resource) => {
    if (live(r)) return <Badge tone="success">{pick("منشورة", "Live")}</Badge>;
    if (!providerVerified(provider(r.providerId))) return <Badge tone="neutral">{pick("المزود غير معتمد", "Provider not approved")}</Badge>;
    if (!r.active) return <Badge tone="neutral">{pick("موقوفة من المزود", "Paused by provider")}</Badge>;
    return <StatusBadge status={r.status} />;
  };

  const columns: Column<Resource>[] = [
    {
      key: "name",
      header: pick("الخدمة", "Service"),
      mobile: "primary",
      cell: (r) => {
        const Icon = CATEGORY_ICON[r.type];
        return (
          <span className="flex items-center gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-navy-50 text-navy-700 max-md:hidden">
              <Icon className="size-4" aria-hidden />
            </span>
            <span>
              <span className="block font-semibold text-ink">{L(r)}</span>
              <span className="block text-xs font-normal text-muted">{L(provider(r.providerId))}</span>
            </span>
          </span>
        );
      },
    },
    { key: "price", header: pick("السعر", "Price"), mobile: "meta", cell: (r) => <span className="num">{money(r.price)} / {isAr ? r.unitAr : r.unitEn}</span> },
    { key: "city", header: t("city"), mobile: "meta", cell: (r) => city(r) },
    { key: "vis", header: pick("الظهور", "Visibility"), mobile: "aside", cell: why },
    {
      key: "act",
      header: <span className="sr-only">{pick("إجراءات", "Actions")}</span>,
      mobile: "end",
      align: "end",
      cell: (r) => (
        <span className="inline-flex flex-wrap justify-end gap-1.5">
          {r.status === "approved" ? (
            <Button size="xs" variant="dangerSoft" onClick={() => admin.reviewResource(r, "suspend")}>
              {pick("تعليق", "Suspend")}
            </Button>
          ) : (
            <>
              <Button size="xs" variant="accent" disabled={!providerVerified(provider(r.providerId))} title={providerVerified(provider(r.providerId)) ? undefined : t("err_provider_not_approved")} loading={admin.busy("res:" + r.id)} onClick={() => admin.reviewResource(r, "approve")}>
                {pick("اعتماد", "Approve")}
              </Button>
              {r.status === "pending" && (
                <Button size="xs" variant="dangerSoft" onClick={() => admin.reviewResource(r, "reject")}>
                  {pick("رفض", "Reject")}
                </Button>
              )}
            </>
          )}
        </span>
      ),
    },
  ];

  const count = (k: F) => s.resources.filter(match[k]).length;
  return (
    <>
      <PageHeader title={pick("الموارد", "Resources")} sub={pick("الخدمة تظهر للعملاء فقط إذا اعتُمدت هي ومزودها، ولم يوقفها المزود.", "A service is visible only when it and its provider are approved, and the provider hasn't paused it.")} />
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Segmented
          label={pick("تصفية", "Filter")}
          value={f}
          onChange={setF}
          options={[
            { value: "pending", label: pick("بانتظار الاعتماد", "Pending"), count: count("pending") },
            { value: "live", label: pick("منشورة", "Live"), count: count("live") },
            { value: "hidden", label: pick("مخفية", "Hidden"), count: count("hidden") },
            { value: "all", label: pick("الكل", "All"), count: s.resources.length },
          ]}
        />
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute top-1/2 start-3 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={pick("الخدمة أو المزود", "Service or provider")} aria-label={pick("بحث في الموارد", "Search resources")} className="h-10 ps-9" />
        </div>
      </div>
      <DataTable rows={rows} columns={columns} rowKey={(r) => r.id} caption={pick("الموارد", "Resources")} empty={<EmptyState icon={Boxes} title={pick("لا موارد مطابقة", "No matching resources")} />} />
    </>
  );
}
