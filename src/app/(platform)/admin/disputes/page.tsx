"use client";

import { Scale } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useAdminFlows } from "@/components/platform/admin";
import { Badge, Button, Card, EmptyState, PageHeader, Segmented, StatusBadge } from "@/components/ui";
import { useLang } from "@/context/LanguageContext";
import { useLookups, useStore } from "@/context/StoreContext";
import { orderTotal } from "@/lib/domain/rules";
import { orderHref } from "@/lib/routes";

export default function AdminDisputes() {
  const s = useStore();
  const { order, resource, provider } = useLookups();
  const { L, pick, ago, money } = useLang();
  const admin = useAdminFlows();
  const [f, setF] = useState<"pending" | "closed" | "all">("pending");
  const rows = s.disputes.filter((d) => (f === "all" ? true : f === "pending" ? d.status === "pending" : d.status !== "pending"));

  return (
    <>
      <PageHeader title={pick("الشكاوى والاسترداد", "Disputes & refunds")} sub={pick("كل قرار يُسجَّل مع ملاحظته في سجل الطلب وسجل النشاط.", "Every decision is recorded with its note in the request history and the activity log.")} />
      <Segmented
        label={pick("تصفية", "Filter")}
        value={f}
        onChange={setF}
        className="mb-5 w-fit"
        options={[
          { value: "pending", label: pick("بانتظار القرار", "Pending"), count: s.disputes.filter((d) => d.status === "pending").length },
          { value: "closed", label: pick("مغلقة", "Closed"), count: s.disputes.filter((d) => d.status !== "pending").length },
          { value: "all", label: pick("الكل", "All"), count: s.disputes.length },
        ]}
      />
      {rows.length ? (
        <ul className="space-y-3">
          {rows.map((d) => {
            const o = order(d.orderId);
            return (
              <li key={d.id}>
                <Card className="flex flex-wrap items-start gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={d.type === "refund" ? "waiting" : "progress"}>{d.type === "refund" ? pick("طلب استرداد", "Refund request") : pick("شكوى", "Complaint")}</Badge>
                      <Link href={orderHref(d.orderId)} className="num font-semibold text-ink hover:text-navy-700" dir="ltr">
                        {d.orderId}
                      </Link>
                      <span className="text-xs text-muted">· {ago(d.createdAt)}</span>
                    </div>
                    {o && (
                      <div className="mt-1.5 text-sm text-muted">
                        {L(resource(o.resourceId))} · {L(provider(o.providerId))} · <span className="num">{money(orderTotal(o))}</span>
                      </div>
                    )}
                    <p className="mt-3 rounded-xl bg-canvas p-3 text-sm leading-relaxed text-ink-2">{d.reason}</p>
                    {d.resolution && (
                      <p className="mt-2 text-xs text-muted">
                        {pick("ملاحظة القرار: ", "Decision note: ")}
                        {d.resolution}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-col items-end gap-3">
                    <StatusBadge status={d.status} />
                    {d.status === "pending" && (
                      <div className="flex flex-wrap gap-2">
                        <Button size="sm" variant="accent" loading={admin.busy("disp:" + d.id)} onClick={() => admin.settle(d, "resolve")}>
                          {d.type === "refund" ? pick("اعتماد الاسترداد", "Approve refund") : pick("تمت المعالجة", "Mark resolved")}
                        </Button>
                        <Button size="sm" variant="dangerSoft" onClick={() => admin.settle(d, "decline")}>
                          {pick("رفض", "Decline")}
                        </Button>
                      </div>
                    )}
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      ) : (
        <Card>
          <EmptyState icon={Scale} title={f === "pending" ? pick("لا نزاعات بانتظار القرار", "No disputes awaiting a decision") : pick("لا نزاعات هنا", "No disputes here")} body={pick("تنشأ النزاعات عندما يلغي العميل طلباً مدفوعاً أو يبلّغ عن مشكلة.", "Disputes appear when a customer cancels a paid request or reports a problem.")} />
        </Card>
      )}
    </>
  );
}
