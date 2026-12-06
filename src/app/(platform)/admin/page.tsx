"use client";

import { BadgeCheck, Boxes, CircleCheckBig, History, Scale } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { useAdminFlows } from "@/components/platform/admin";
import OperationsMap from "@/components/platform/OperationsMap";
import { Badge, Button, ButtonLink, Card, EmptyState, Metric, PageHeader, SectionHeader } from "@/components/ui";
import { BarList } from "@/components/ui/Charts";
import { useLang } from "@/context/LanguageContext";
import { useLookups, useStore } from "@/context/StoreContext";
import { ACTOR, describe } from "@/data/activity";
import { landing } from "@/data/landing";
import { CATEGORIES } from "@/components/brand";
import { ACTIVE_STATUSES, countsAsPaid, orderCommission, orderTotal, providerVerified } from "@/lib/domain/rules";
import type { OrderStatus } from "@/lib/domain/types";
import { orderHref } from "@/lib/routes";

function QueueRow({ icon, title, meta, actions }: { icon: ReactNode; title: ReactNode; meta: ReactNode; actions: ReactNode }) {
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-3 py-3.5 first:pt-0 last:pb-0">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-navy-50 text-navy-700">{icon}</span>
      <div className="min-w-0 flex-1">
        <div className="truncate font-semibold text-ink">{title}</div>
        <div className="mt-0.5 truncate text-xs text-muted">{meta}</div>
      </div>
      <div className="flex flex-wrap gap-2">{actions}</div>
    </li>
  );
}

export default function AdminOverview() {
  const s = useStore();
  const { provider } = useLookups();
  const { L, pick, money, t, ago } = useLang();
  const admin = useAdminFlows();

  const docQueue = s.providers.filter((p) => p.doc === "submitted" && p.status === "pending");
  const resQueue = s.resources.filter((r) => r.status === "pending");
  const disputes = s.disputes.filter((d) => d.status === "pending");
  const active = s.orders.filter((o) => ACTIVE_STATUSES.includes(o.status));
  const paid = s.orders.filter(countsAsPaid);
  const volume = paid.reduce((a, o) => a + orderTotal(o), 0);
  const fees = paid.reduce((a, o) => a + orderCommission(o), 0);
  const queueSize = docQueue.length + resQueue.length + disputes.length;

  const statuses: OrderStatus[] = ["pending_provider", "awaiting_payment", "in_progress", "completed", "refund_pending", "cancelled", "rejected", "refunded"];
  const byStatus = statuses.map((st) => ({ key: st, label: t(st), value: s.orders.filter((o) => o.status === st).length, muted: ["cancelled", "rejected", "refunded"].includes(st) })).filter((d) => d.value > 0);
  const byCategory = CATEGORIES.map(({ type }) => ({
    key: type,
    label: L(landing.services.items[type].name),
    value: paid.filter((o) => s.resources.find((r) => r.id === o.resourceId)?.type === type).reduce((a, o) => a + orderTotal(o), 0),
  }));

  return (
    <>
      <PageHeader eyebrow={pick("مركز التحكم", "Control center")} title={queueSize ? pick(`${queueSize} عناصر بانتظار قرارك`, `${queueSize} items awaiting your decision`) : pick("لا شيء بانتظار قرارك", "Nothing awaits your decision")} sub={pick("كل الأرقام محسوبة من البيانات التجريبية في هذا المتصفح.", "Every figure is computed from the demo data in this browser.")} />

      <Card className="mb-6 grid grid-cols-2 gap-6 md:grid-cols-4">
        <Metric label={pick("بانتظار المراجعة", "Awaiting review")} value={queueSize} tone={queueSize ? "warning" : "ink"} hint={pick("مزودون، خدمات، نزاعات", "Providers, services, disputes")} />
        <Metric label={pick("طلبات جارية", "Active requests")} value={active.length} hint={pick(`من ${s.orders.length} طلباً`, `of ${s.orders.length} total`)} />
        <Metric label={pick("قيمة مدفوعة (تجريبية)", "Paid volume (demo)")} value={<span className="text-xl md:text-2xl">{money(volume)}</span>} hint={pick("بعد استبعاد المسترد", "Excluding refunds")} />
        <Metric label={pick("عمولات المنصة", "Platform fees")} value={<span className="text-xl md:text-2xl">{money(fees)}</span>} tone="teal" hint={pick("محسوبة لكل طلب", "Per-request snapshot")} />
      </Card>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <Card>
          <SectionHeader title={pick("قائمة الانتظار", "Decision queue")} sub={pick("قرّر مباشرة من هنا — الرفض والتعليق يطلبان سبباً.", "Decide right here — rejecting and suspending require a reason.")} />
          {queueSize ? (
            <ul className="divide-y divide-line">
              {docQueue.map((p) => (
                <QueueRow
                  key={p.id}
                  icon={<BadgeCheck className="size-[18px]" />}
                  title={L(p)}
                  meta={`${pick("وثائق مزود جديدة", "New provider documents")} · ${t(p.type)} · ${p.profile?.documentName ?? ""}`}
                  actions={
                    <>
                      <Button size="xs" variant="accent" loading={admin.busy("prov:" + p.id)} onClick={() => admin.reviewProvider(p, "approve")}>
                        {pick("اعتماد", "Approve")}
                      </Button>
                      <Button size="xs" variant="dangerSoft" onClick={() => admin.reviewProvider(p, "reject")}>
                        {pick("رفض", "Reject")}
                      </Button>
                    </>
                  }
                />
              ))}
              {resQueue.map((r) => {
                const ready = providerVerified(provider(r.providerId));
                return (
                  <QueueRow
                    key={r.id}
                    icon={<Boxes className="size-[18px]" />}
                    title={L(r)}
                    meta={`${pick("خدمة بانتظار الاعتماد", "Service awaiting approval")} · ${L(provider(r.providerId))}${ready ? "" : pick(" · المزود غير معتمد بعد", " · provider not yet approved")}`}
                    actions={
                      <>
                        <Button size="xs" variant="accent" disabled={!ready} title={ready ? undefined : t("err_provider_not_approved")} loading={admin.busy("res:" + r.id)} onClick={() => admin.reviewResource(r, "approve")}>
                          {pick("اعتماد", "Approve")}
                        </Button>
                        <Button size="xs" variant="dangerSoft" onClick={() => admin.reviewResource(r, "reject")}>
                          {pick("رفض", "Reject")}
                        </Button>
                      </>
                    }
                  />
                );
              })}
              {disputes.map((d) => (
                <QueueRow
                  key={d.id}
                  icon={<Scale className="size-[18px]" />}
                  title={
                    <span className="flex items-center gap-2">
                      <Link href={orderHref(d.orderId)} className="num hover:text-navy-700" dir="ltr">
                        {d.orderId}
                      </Link>
                      <Badge tone="waiting">{d.type === "refund" ? pick("استرداد", "Refund") : pick("شكوى", "Complaint")}</Badge>
                    </span>
                  }
                  meta={`${d.reason} · ${ago(d.createdAt)}`}
                  actions={
                    <ButtonLink href="/admin/disputes" size="xs" variant="secondary">
                      {pick("مراجعة", "Review")}
                    </ButtonLink>
                  }
                />
              ))}
            </ul>
          ) : (
            <EmptyState compact icon={CircleCheckBig} title={pick("القائمة فارغة", "All clear")} body={pick("سجّل مزوداً جديداً أو أضف خدمة من مساحة المزود لتجربة الاعتماد.", "Register a provider or add a service from the provider workspace to try approvals.")} />
          )}
        </Card>

        <div className="space-y-6">
          <Card>
            <SectionHeader title={pick("الطلبات حسب الحالة", "Requests by status")} />
            <BarList data={byStatus} label={pick("الطلبات حسب الحالة", "Requests by status")} />
          </Card>
          <Card>
            <SectionHeader title={pick("القيمة المدفوعة حسب الفئة", "Paid volume by category")} sub={pick("تجريبية — بدون المسترد", "Demo — excluding refunds")} />
            <BarList data={byCategory} format={money} label={pick("القيمة المدفوعة حسب الفئة", "Paid volume by category")} />
          </Card>
        </div>
      </div>

      <OperationsMap />

      <Card className="mt-6">
        <SectionHeader
          title={pick("آخر النشاط", "Recent activity")}
          action={
            <ButtonLink href="/admin/audit" variant="ghost" size="sm">
              <History className="size-4" />
              {pick("السجل الكامل", "Full log")}
            </ButtonLink>
          }
        />
        <ul className="divide-y divide-line">
          {s.events.slice(0, 6).map((e) => (
            <li key={e.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3 text-sm first:pt-0 last:pb-0">
              <Badge tone="neutral" dot={false}>
                {L(ACTOR[e.actor])}
              </Badge>
              <span className="min-w-0 flex-1 text-ink-2">{L(describe(e))}</span>
              <span className="text-xs text-muted">{ago(e.at)}</span>
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
