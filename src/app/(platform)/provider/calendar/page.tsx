"use client";

import { ProviderSwitcher, useCurrentProvider } from "@/components/platform/provider";
import { Card, Notice, PageHeader } from "@/components/ui";
import { useLang } from "@/context/LanguageContext";

export default function CalendarPage() {
  const { orders, resources } = useCurrentProvider();
  const { t, isAr } = useLang();

  // الأسبوعان القادمان: لكل يوم عدد الطلبات التي تبدأ فيه
  const days = Array.from({ length: 14 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    const iso = d.toISOString().slice(0, 10);
    return { iso, d, count: orders.filter((o) => o.date === iso).length };
  });

  return (
    <>
      <PageHeader title={t("calendar")} sub={t("calendarEmpty")} actions={<ProviderSwitcher />} />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
        {days.map(({ iso, d, count }) => (
          <Card key={iso} className={`p-4! md:p-4! ${count ? "border-teal-500/50 bg-teal-50/60" : ""}`}>
            <div className="text-[11px] font-semibold text-muted">{d.toLocaleDateString(isAr ? "ar-OM" : "en-US", { weekday: "short" })}</div>
            <div className="text-xl font-bold text-ink tabular-nums">{d.getDate()}</div>
            <div className={`mt-2 text-xs font-semibold ${count ? "text-teal-600" : "text-muted"}`}>{count ? `${count} ${t("allRequests")}` : t("available")}</div>
          </Card>
        ))}
      </div>
      <div className="mt-5">
        <Notice>
          {resources.length} {t("activeResources")} · {t("calendarEmpty")}
        </Notice>
      </div>
    </>
  );
}
