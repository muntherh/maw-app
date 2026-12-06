"use client";

import { CreditCard, Download } from "lucide-react";
import Link from "next/link";
import { Badge, Button, Card, DataTable, EmptyState, Metric, Notice, PageHeader, type Column } from "@/components/ui";
import { useLang } from "@/context/LanguageContext";
import { useLookups, useStore } from "@/context/StoreContext";
import { downloadCSV } from "@/lib/csv";
import { countsAsPaid, orderCommission, orderNet, orderTotal } from "@/lib/domain/rules";
import type { Order } from "@/lib/domain/types";
import { orderHref } from "@/lib/routes";

export default function AdminPayments() {
  const s = useStore();
  const { provider } = useLookups();
  const { L, pick, money, date, t } = useLang();
  const records = s.orders.filter((o) => o.paid);
  const counted = records.filter(countsAsPaid);
  const sum = (fn: (o: Order) => number, list = counted) => list.reduce((a, o) => a + fn(o), 0);
  const refunded = records.filter((o) => o.status === "refunded");
  const paidAt = (o: Order) => o.history.find((h) => h.status === "in_progress")?.at ?? o.created;

  const columns: Column<Order>[] = [
    {
      key: "ref",
      header: pick("الطلب", "Request"),
      mobile: "primary",
      cell: (o) => (
        <span>
          <Link href={orderHref(o.id)} className="num relative z-10 block font-semibold text-ink hover:text-navy-700" dir="ltr">
            {o.id}
          </Link>
          <span className="block text-xs text-muted">{L(provider(o.providerId))}</span>
        </span>
      ),
    },
    { key: "at", header: pick("تاريخ الدفع", "Paid on"), mobile: "meta", cell: (o) => <span className="num">{date(paidAt(o))}</span> },
    { key: "amount", header: pick("المبلغ", "Amount"), mobile: "meta", align: "end", cell: (o) => <span className="num font-semibold text-ink">{money(orderTotal(o))}</span> },
    { key: "fee", header: pick("العمولة", "Fee"), mobile: "meta", align: "end", cell: (o) => <span className="num text-muted">{money(orderCommission(o))}</span> },
    { key: "net", header: pick("صافي المزود", "Provider net"), mobile: "meta", align: "end", cell: (o) => <span className="num">{money(orderNet(o))}</span> },
    {
      key: "state",
      header: pick("الحالة", "State"),
      mobile: "aside",
      cell: (o) => (o.status === "refunded" ? <Badge tone="danger">{t("refunded")}</Badge> : o.status === "refund_pending" ? <Badge tone="waiting">{t("refund_pending")}</Badge> : <Badge tone="success">{pick("مسجّل (تجريبي)", "Recorded (demo)")}</Badge>),
    },
  ];

  return (
    <>
      <PageHeader
        title={pick("المدفوعات", "Payments")}
        sub={pick("سجل الدفعات التجريبية والعمولات. لا توجد بوابة دفع ولا تحويلات بنكية مرتبطة.", "Demo payment records and fees. No payment gateway or bank transfers are connected.")}
        actions={
          <Button
            variant="secondary"
            onClick={() =>
              downloadCSV(`mawrid-payments-${new Date().toISOString().slice(0, 10)}.csv`, [
                ["reference", "provider", "paid_at", "amount_omr", "fee_rate", "fee_omr", "provider_net_omr", "status"],
                ...records.map((o) => [o.id, provider(o.providerId)?.en ?? "", paidAt(o), orderTotal(o), o.feeRate, orderCommission(o), orderNet(o), o.status]),
              ])
            }
          >
            <Download className="size-4" />
            CSV
          </Button>
        }
      />
      <Notice tone="warning" className="mb-6">
        {pick("هذه ليست معاملات مالية حقيقية. في الإنتاج تأتي هذه السجلات من بوابة الدفع وتُطابق يومياً مع كشوف البنك.", "These are not real financial transactions. In production these records come from the payment gateway and are reconciled daily against bank statements.")}
      </Notice>
      <Card className="mb-6 grid grid-cols-2 gap-6 md:grid-cols-4">
        <Metric label={pick("إجمالي المدفوع", "Gross paid")} value={<span className="text-xl md:text-2xl">{money(sum(orderTotal))}</span>} />
        <Metric label={pick("عمولات المنصة", "Platform fees")} value={<span className="text-xl md:text-2xl">{money(sum(orderCommission))}</span>} tone="teal" />
        <Metric label={pick("مستحقات المزودين", "Owed to providers")} value={<span className="text-xl md:text-2xl">{money(sum(orderNet))}</span>} />
        <Metric label={pick("مسترد", "Refunded")} value={<span className="text-xl md:text-2xl">{money(sum(orderTotal, refunded))}</span>} hint={pick(`${refunded.length} طلب`, `${refunded.length} request(s)`)} />
      </Card>
      <DataTable rows={records} columns={columns} rowKey={(o) => o.id} caption={pick("سجل المدفوعات", "Payment records")} empty={<EmptyState icon={CreditCard} title={pick("لا دفعات بعد", "No payments yet")} />} />
    </>
  );
}
