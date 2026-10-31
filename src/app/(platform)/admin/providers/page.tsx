"use client";

import { FileText, Search, Users } from "lucide-react";
import { useState } from "react";
import { useAdminFlows } from "@/components/platform/admin";
import { Button, DataTable, Drawer, EmptyState, HexAvatar, Input, Notice, PageHeader, Row, Segmented, StatusBadge, type Column } from "@/components/ui";
import { useLang } from "@/context/LanguageContext";
import { useStore } from "@/context/StoreContext";
import { providerRating, providerVerified } from "@/lib/domain/rules";
import type { Provider } from "@/lib/domain/types";

type F = "review" | "approved" | "blocked" | "all";

export default function AdminProviders() {
  const s = useStore();
  const { L, t, city, pick, date } = useLang();
  const admin = useAdminFlows();
  const inReview = (p: Provider) => p.status === "pending";
  const [f, setF] = useState<F>(s.providers.some((p) => p.doc === "submitted" && inReview(p)) ? "review" : "all");
  const [q, setQ] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const open = s.providers.find((p) => p.id === openId);

  const match: Record<F, (p: Provider) => boolean> = {
    review: inReview,
    approved: (p) => p.status === "approved",
    blocked: (p) => p.status === "rejected" || p.status === "suspended",
    all: () => true,
  };
  const term = q.trim().toLowerCase();
  const rows = s.providers.filter((p) => match[f](p) && (!term || `${p.ar} ${p.en} ${p.city} ${p.cityEn}`.toLowerCase().includes(term)));

  const actions = (p: Provider) => (
    <span className="inline-flex flex-wrap justify-end gap-1.5">
      {p.status === "approved" ? (
        <Button size="xs" variant="dangerSoft" onClick={() => admin.reviewProvider(p, "suspend")}>
          {pick("تعليق", "Suspend")}
        </Button>
      ) : (
        <>
          <Button size="xs" variant="accent" disabled={p.doc === "not_submitted" || p.doc === "rejected"} title={p.doc === "not_submitted" || p.doc === "rejected" ? t("err_docs_not_approved") : undefined} loading={admin.busy("prov:" + p.id)} onClick={() => admin.reviewProvider(p, "approve")}>
            {p.status === "suspended" ? pick("إعادة التفعيل", "Reinstate") : pick("اعتماد", "Approve")}
          </Button>
          {p.status === "pending" && (
            <Button size="xs" variant="dangerSoft" onClick={() => admin.reviewProvider(p, "reject")}>
              {pick("رفض", "Reject")}
            </Button>
          )}
        </>
      )}
    </span>
  );

  const columns: Column<Provider>[] = [
    {
      key: "name",
      header: pick("المزود", "Provider"),
      mobile: "primary",
      cell: (p) => (
        <span className="flex items-center gap-3">
          <HexAvatar name={L(p)} size={34} tone="light" />
          <span>
            <span className="block font-semibold text-ink">{L(p)}</span>
            <span className="block text-xs font-normal text-muted">{t(p.type)}</span>
          </span>
        </span>
      ),
    },
    { key: "city", header: t("city"), mobile: "meta", cell: (p) => city(p) },
    { key: "doc", header: pick("الوثائق", "Documents"), mobile: "meta", cell: (p) => <StatusBadge status={p.doc} /> },
    { key: "res", header: pick("الخدمات", "Services"), mobile: "meta", cell: (p) => <span className="num">{s.resources.filter((r) => r.providerId === p.id).length}</span> },
    { key: "status", header: pick("الحساب", "Account"), mobile: "aside", cell: (p) => <StatusBadge status={p.status} /> },
    { key: "act", header: <span className="sr-only">{pick("إجراءات", "Actions")}</span>, mobile: "end", align: "end", cell: actions },
  ];

  const count = (k: F) => s.providers.filter(match[k]).length;

  return (
    <>
      <PageHeader title={pick("المزودون", "Providers")} sub={pick("لا تُنشر أي خدمة قبل اعتماد المزود ووثائقه. انقر صفاً للتفاصيل.", "No service is published before the provider and its documents are approved. Click a row for details.")} />
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Segmented
          label={pick("تصفية", "Filter")}
          value={f}
          onChange={setF}
          options={[
            { value: "review", label: pick("قيد المراجعة", "In review"), count: count("review") },
            { value: "approved", label: pick("معتمدون", "Approved"), count: count("approved") },
            { value: "blocked", label: pick("مرفوض/معلّق", "Rejected/suspended"), count: count("blocked") },
            { value: "all", label: pick("الكل", "All"), count: s.providers.length },
          ]}
        />
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute top-1/2 start-3 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={pick("الاسم أو المدينة", "Name or city")} aria-label={pick("بحث في المزودين", "Search providers")} className="h-10 ps-9" />
        </div>
      </div>
      <DataTable rows={rows} columns={columns} rowKey={(p) => p.id} onRowClick={(p) => setOpenId(p.id)} caption={pick("المزودون", "Providers")} empty={<EmptyState icon={Users} title={pick("لا مزودين مطابقين", "No matching providers")} />} />

      <Drawer open={Boolean(open)} onClose={() => setOpenId(null)} title={open ? L(open) : ""} subtitle={open && <StatusBadge status={open.status} />} footer={open && actions(open)}>
        {open && (
          <div className="space-y-6">
            {open.note && <Notice tone="danger">{open.note}</Notice>}
            <dl>
              <Row label={pick("مجال الخدمة", "Service type")}>{t(open.type)}</Row>
              <Row label={t("city")}>{city(open)}</Row>
              <Row label={pick("الهاتف", "Phone")}>
                <span dir="ltr">{open.profile?.phone || "—"}</span>
              </Row>
              <Row label={pick("تاريخ التسجيل", "Registered")}>{date(open.createdAt)}</Row>
              <Row label={pick("حالة الوثائق", "Documents")}>
                <StatusBadge status={open.doc} />
              </Row>
              <Row label={pick("التقييم", "Rating")}>{providerRating(s.orders, open.id).count ? providerRating(s.orders, open.id).avg.toFixed(1) : "—"}</Row>
              <Row label={pick("الطلبات", "Requests")}>
                <span className="num">{s.orders.filter((o) => o.providerId === open.id).length}</span>
              </Row>
            </dl>
            <div>
              <h3 className="mb-2 text-sm font-bold text-ink">{pick("الوثيقة المقدمة", "Submitted document")}</h3>
              <div className="flex items-center gap-3 rounded-xl border border-line p-3">
                <FileText className="size-5 text-navy-700" aria-hidden />
                <span className="min-w-0 flex-1 truncate text-sm" dir="ltr">
                  {open.profile?.documentName || (providerVerified(open) ? pick("ضمن البيانات الأولية", "Part of sample data") : "—")}
                </span>
              </div>
              <p className="mt-2 text-xs text-muted">{pick("في العرض التجريبي يُحفظ اسم الملف فقط — لا يمكن فتحه.", "In the demo only the file name is stored — it can't be opened.")}</p>
            </div>
            <div>
              <h3 className="mb-2 text-sm font-bold text-ink">{pick("الخدمات", "Services")}</h3>
              <ul className="divide-y divide-line rounded-xl border border-line">
                {s.resources
                  .filter((r) => r.providerId === open.id)
                  .map((r) => (
                    <li key={r.id} className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm">
                      <span className="truncate">{L(r)}</span>
                      <StatusBadge status={r.status} />
                    </li>
                  ))}
              </ul>
            </div>
          </div>
        )}
      </Drawer>
    </>
  );
}
