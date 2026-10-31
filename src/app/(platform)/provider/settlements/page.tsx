"use client";

import { Wallet } from "lucide-react";
import { useCurrentProvider } from "@/components/platform/provider";
import { Badge, Card, DataTable, EmptyState, Metric, Notice, PageHeader, type Column } from "@/components/ui";
import { useLang } from "@/context/LanguageContext";
import { useLookups } from "@/context/StoreContext";
import { countsAsPaid, orderCommission, orderNet, orderTotal } from "@/lib/domain/rules";
import type { Order } from "@/lib/domain/types";

export default function Settlements() {
  const { orders } = useCurrentProvider();
  const { resource } = useLookups();
  const { L, pick, money, date, t } = useLang();
  const paid = orders.filter((o) => o.paid);
  const counted = paid.filter(countsAsPaid);
  const sum = (fn: (o: Order) => number, list = counted) => list.reduce((a, o) => a + fn(o), 0);
  const ready = counted.filter((o) => o.status === "completed");

  const columns: Column<Order>[] = [
    {
      key: "ref",
      header: pick("الطلب", "Request"),
      mobile: "primary",
      cell: (o) => (
        <span>
          <span className="block font-semibold text-ink">{L(resource(o.resourceId))}</span>
          <span className="num block text-xs text-muted" dir="ltr">
            {o.id} · {date(o.date, { day: "numeric", month: "short" })}
          </span>
        </span>
      ),
    },
    { key: "total", header: pick("قيمة الطلب", "Order value"), mobile: "meta", align: "end", cell: (o) => <span className="num">{money(orderTotal(o))}</span> },
    { key: "fee", header: pick("العمولة", "Fee"), mobile: "meta", align: "end", cell: (o) => <span className="num text-muted">−{money(orderCommission(o))} ({Math.round(o.feeRate * 100)}%)</span> },
    { key: "net", header: pick("صافيك", "Your net"), mobile: "meta", align: "end", cell: (o) => <span className="num font-bold text-ink">{o.status === "refunded" ? "—" : money(orderNet(o))}</span> },
    {
      key: "state",
      header: pick("حالة التسوية", "Settlement"),
      mobile: "aside",
      cell: (o) =>
        o.status === "refunded" ? <Badge tone="danger">{t("refunded")}</Badge> : o.status === "refund_pending" ? <Badge tone="waiting">{pick("معلّق: استرداد", "On hold: refund")}</Badge> : o.status === "completed" ? <Badge tone="success">{pick("جاهز للتسوية", "Ready to settle")}</Badge> : <Badge tone="progress">{pick("قيد التنفيذ", "Accruing")}</Badge>,
    },
  ];

  return (
    <>
      <PageHeader title={pick("التسويات", "Settlements")} sub={pick("العمولة تُحتسب لكل طلب بنسبتها وقت إنشائه، وتُخصم من مستحقاتك.", "The fee is calculated per request at the rate in force when it was created, and deducted from your payout.")} />
      <Notice tone="warning" className="mb-6">
        {t("settlementNote")}
      </Notice>
      <Card className="mb-6 grid grid-cols-2 gap-6 md:grid-cols-4">
        <Metric label={pick("إجمالي الطلبات المدفوعة", "Paid order value")} value={<span className="text-xl md:text-2xl">{money(sum(orderTotal))}</span>} />
        <Metric label={pick("عمولة المنصة", "Platform fees")} value={<span className="text-xl md:text-2xl">{money(sum(orderCommission))}</span>} />
        <Metric label={pick("صافي مستحقاتك", "Your net")} value={<span className="text-xl md:text-2xl">{money(sum(orderNet))}</span>} tone="teal" />
        <Metric label={pick("جاهز للتسوية", "Ready to settle")} value={<span className="text-xl md:text-2xl">{money(sum(orderNet, ready))}</span>} hint={pick("طلبات مكتملة", "Completed requests")} />
      </Card>
      <DataTable rows={paid} columns={columns} rowKey={(o) => o.id} caption={pick("سجل التسويات", "Settlement ledger")} empty={<EmptyState icon={Wallet} title={pick("لا مدفوعات بعد", "No payments yet")} body={pick("تظهر هنا الطلبات بعد تسجيل العميل للدفع.", "Requests appear here once the customer records payment.")} />} />
    </>
  );
}
