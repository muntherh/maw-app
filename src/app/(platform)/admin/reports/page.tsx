"use client";

import { Download } from "lucide-react";
import { useState } from "react";
import { CATEGORIES } from "@/components/brand";
import { Button, Card, Metric, PageHeader, SectionHeader, Segmented } from "@/components/ui";
import { BarList, ChartTable, ColumnChart } from "@/components/ui/Charts";
import { useLang } from "@/context/LanguageContext";
import { useLookups, useStore } from "@/context/StoreContext";
import { landing } from "@/data/landing";
import { downloadCSV } from "@/lib/csv";
import { addDays, countsAsPaid, orderCommission, orderTotal, todayISO } from "@/lib/domain/rules";

type Range = "7" | "30" | "90";

export default function AdminReports() {
  const s = useStore();
  const { resource, provider } = useLookups();
  const { L, pick, money, date } = useLang();
  const [range, setRange] = useState<Range>("30");
  const today = todayISO();
  const days = Number(range);
  const from = addDays(today, -(days - 1));
  const inRange = s.orders.filter((o) => o.created >= from && o.created <= today);

  // التحويلات من سجل الحالات الفعلي — لا أرقام مقدّرة
  const responded = inRange.filter((o) => o.history.some((h) => h.status === "awaiting_payment" || h.status === "rejected"));
  const accepted = responded.filter((o) => o.history.some((h) => h.status === "awaiting_payment"));
  const closed = inRange.filter((o) => ["completed", "cancelled", "rejected", "refunded"].includes(o.status));
  const completed = closed.filter((o) => o.status === "completed");
  const paid = inRange.filter(countsAsPaid);
  const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : "—");

  // أعمدة يومية (7/30) أو أسبوعية (90)
  const bucket = days === 90 ? 7 : 1;
  const series = Array.from({ length: Math.ceil(days / bucket) }, (_, i) => {
    const start = addDays(from, i * bucket);
    const end = addDays(start, bucket - 1);
    return {
      key: start,
      label: bucket === 1 ? date(start, { day: "numeric", month: "short" }) : `${date(start, { day: "numeric", month: "short" })}`,
      value: inRange.filter((o) => o.created >= start && o.created <= end).length,
    };
  });

  const byCategory = CATEGORIES.map(({ type }) => ({ key: type, label: L(landing.services.items[type].name), value: inRange.filter((o) => resource(o.resourceId)?.type === type).length }));
  const byProvider = s.providers
    .map((p) => ({ key: p.id, label: L(p), value: paid.filter((o) => o.providerId === p.id).reduce((a, o) => a + orderTotal(o), 0) }))
    .filter((d) => d.value > 0);

  return (
    <>
      <PageHeader
        title={pick("التقارير", "Reports")}
        sub={pick("محسوبة لحظياً من البيانات التجريبية في هذا المتصفح، حسب تاريخ إنشاء الطلب.", "Computed live from the demo data in this browser, by request creation date.")}
        actions={
          <Button
            variant="secondary"
            onClick={() =>
              downloadCSV(`mawrid-report-${from}-${today}.csv`, [
                ["reference", "created", "category", "provider", "status", "total_omr", "fee_omr"],
                ...inRange.map((o) => [o.id, o.created, resource(o.resourceId)?.type ?? "", provider(o.providerId)?.en ?? "", o.status, orderTotal(o), orderCommission(o)]),
              ])
            }
          >
            <Download className="size-4" />
            {pick("تصدير CSV", "Export CSV")}
          </Button>
        }
      />
      {/* فلتر واحد أعلى كل شيء — يحكم كل الأرقام والرسوم أدناه */}
      <Segmented
        label={pick("الفترة", "Period")}
        value={range}
        onChange={setRange}
        className="mb-6 w-fit"
        options={[
          { value: "7", label: pick("آخر 7 أيام", "Last 7 days") },
          { value: "30", label: pick("آخر 30 يوماً", "Last 30 days") },
          { value: "90", label: pick("آخر 90 يوماً", "Last 90 days") },
        ]}
      />

      <Card className="mb-6 grid grid-cols-2 gap-6 md:grid-cols-4">
        <Metric label={pick("طلبات جديدة", "New requests")} value={inRange.length} hint={`${date(from, { day: "numeric", month: "short" })} – ${date(today, { day: "numeric", month: "short" })}`} />
        <Metric label={pick("نسبة القبول", "Acceptance rate")} value={pct(accepted.length, responded.length)} hint={pick(`${accepted.length} من ${responded.length} ردود`, `${accepted.length} of ${responded.length} responses`)} />
        <Metric label={pick("نسبة الإتمام", "Completion rate")} value={pct(completed.length, closed.length)} hint={pick(`${completed.length} من ${closed.length} طلبات مغلقة`, `${completed.length} of ${closed.length} closed`)} />
        <Metric label={pick("قيمة مدفوعة", "Paid volume")} value={<span className="text-xl md:text-2xl">{money(paid.reduce((a, o) => a + orderTotal(o), 0))}</span>} tone="teal" hint={pick("تجريبية", "Demo")} />
      </Card>

      <Card className="mb-6">
        <SectionHeader title={pick("الطلبات الجديدة", "New requests")} sub={bucket === 1 ? pick("يومياً", "Per day") : pick("أسبوعياً", "Per week")} />
        <ColumnChart data={series} label={pick("عدد الطلبات الجديدة", "Number of new requests")} every={days === 30 ? 5 : 1} />
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <SectionHeader title={pick("الطلبات حسب الفئة", "Requests by category")} />
          <BarList data={byCategory} label={pick("الطلبات حسب الفئة", "Requests by category")} />
        </Card>
        <Card>
          <SectionHeader title={pick("القيمة المدفوعة حسب المزود", "Paid volume by provider")} />
          {byProvider.length ? <BarList data={byProvider} format={money} label={pick("القيمة المدفوعة حسب المزود", "Paid volume by provider")} /> : <p className="text-sm text-muted">{pick("لا مدفوعات في هذه الفترة.", "No payments in this period.")}</p>}
          {byProvider.length > 0 && (
            <details className="mt-4">
              <summary className="cursor-pointer text-xs font-semibold text-navy-700">{pick("عرض كجدول", "Show as table")}</summary>
              <div className="mt-3">
                <ChartTable data={byProvider} format={money} head={[pick("المزود", "Provider"), pick("القيمة", "Value")]} />
              </div>
            </details>
          )}
        </Card>
      </div>
    </>
  );
}
