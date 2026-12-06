"use client";

import { CalendarDays, Inbox, PlayCircle } from "lucide-react";
import Link from "next/link";
import { OrderItem, useProviderFlows } from "@/components/platform/orders";
import { useCurrentProvider, VerificationBanner } from "@/components/platform/provider";
import { RatingInline } from "@/components/platform/resources";
import { Button, ButtonLink, Card, EmptyState, Metric, PageHeader, SectionHeader, StatusBadge } from "@/components/ui";
import { useLang } from "@/context/LanguageContext";
import { useLookups } from "@/context/StoreContext";
import { addDays, countsAsPaid, occupies, orderNet, parseISO, todayISO } from "@/lib/domain/rules";
import { orderHref } from "@/lib/routes";

export default function ProviderOverview() {
  const { p, orders, resources, verified } = useCurrentProvider();
  const { resource } = useLookups();
  const { L, pick, money, date, lang } = useLang();
  const flows = useProviderFlows();
  const pending = orders.filter((o) => o.status === "pending_provider");
  const running = orders.filter((o) => o.status === "in_progress");
  const today = todayISO();
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i));
  const upcoming = orders.filter((o) => week.some((d) => occupies(o, d)) && o.status !== "pending_provider");
  const net = orders.filter(countsAsPaid).reduce((a, o) => a + orderNet(o), 0);

  return (
    <>
      <PageHeader
        eyebrow={pick("لوحة المزود", "Provider console")}
        title={L(p)}
        sub={
          <span className="flex flex-wrap items-center gap-3">
            <StatusBadge status={verified ? "approved" : p.doc === "submitted" ? "submitted" : p.status} />
            <RatingInline providerId={p.id} />
            <span className="text-sm text-muted">{pick(`${resources.length} خدمات`, `${resources.length} services`)}</span>
          </span>
        }
        actions={
          <ButtonLink href="/provider/resources" variant="secondary">
            {pick("إدارة الخدمات", "Manage services")}
          </ButtonLink>
        }
      />
      <VerificationBanner />

      <Card className="mb-6 grid grid-cols-2 gap-6 md:grid-cols-4">
        <Metric label={pick("بانتظار ردك", "Awaiting your reply")} value={pending.length} tone={pending.length ? "teal" : "ink"} />
        <Metric label={pick("قيد التنفيذ", "In progress")} value={running.length} />
        <Metric label={pick("حجوزات الأيام السبعة", "Bookings next 7 days")} value={upcoming.length} />
        <Metric label={pick("صافي المستحق (تجريبي)", "Net payout (demo)")} value={<span className="text-xl md:text-2xl">{money(net)}</span>} hint={pick("بعد خصم العمولة", "After platform fee")} />
      </Card>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          <Card>
            <SectionHeader title={pick("طلبات تنتظر ردك", "Requests awaiting your reply")} sub={pick("الرد السريع يرفع فرص اختيارك.", "A quick reply keeps customers moving.")} />
            {pending.length ? (
              <div className="divide-y divide-line">
                {pending.map((o) => (
                  <OrderItem
                    key={o.id}
                    o={o}
                    showProgress={false}
                    actions={
                      <>
                        <Button size="sm" variant="accent" loading={flows.busy("accept:" + o.id)} onClick={() => flows.accept(o)}>
                          {pick("قبول", "Accept")}
                        </Button>
                        <Button size="sm" variant="dangerSoft" loading={flows.busy("reject:" + o.id)} onClick={() => flows.reject(o)}>
                          {pick("اعتذار", "Decline")}
                        </Button>
                      </>
                    }
                  />
                ))}
              </div>
            ) : (
              <EmptyState compact icon={Inbox} title={pick("لا طلبات جديدة", "No new requests")} body={verified ? pick("ستظهر هنا فور وصولها.", "They'll appear here as soon as they arrive.") : pick("تظهر خدماتك للعملاء بعد اعتماد وثائقك.", "Customers see your services once your documents are approved.")} />
            )}
          </Card>

          <Card>
            <SectionHeader title={pick("قيد التنفيذ", "In progress")} />
            {running.length ? (
              <div className="divide-y divide-line">
                {running.map((o) => (
                  <OrderItem
                    key={o.id}
                    o={o}
                    actions={
                      <Button size="sm" loading={flows.busy("complete:" + o.id)} onClick={() => flows.complete(o)}>
                        {pick("تأكيد الإتمام", "Mark completed")}
                      </Button>
                    }
                  />
                ))}
              </div>
            ) : (
              <EmptyState compact icon={PlayCircle} title={pick("لا أعمال جارية الآن", "Nothing in progress")} />
            )}
          </Card>
        </div>

        <Card className="self-start">
          <SectionHeader
            title={pick("الأيام السبعة القادمة", "Next 7 days")}
            action={
              <ButtonLink href="/provider/calendar" variant="ghost" size="sm">
                <CalendarDays className="size-4" />
                {pick("التقويم", "Calendar")}
              </ButtonLink>
            }
          />
          <ul className="space-y-1.5">
            {week.map((d) => {
              const jobs = orders.filter((o) => occupies(o, d) && o.status !== "pending_provider");
              const blocked = p.blocked.includes(d);
              const day = parseISO(d);
              return (
                <li key={d} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 ${blocked ? "bg-sunken" : jobs.length ? "bg-teal-50/70" : ""}`}>
                  <span className="w-12 shrink-0 text-center">
                    <span className="block text-[11px] font-semibold text-muted">{day.toLocaleDateString(lang === "ar" ? "ar-OM-u-nu-latn" : "en-GB", { weekday: "short" })}</span>
                    <span className="num block font-display text-lg font-semibold text-ink">{day.getDate()}</span>
                  </span>
                  <span className="min-w-0 flex-1 text-xs">
                    {blocked ? (
                      <span className="font-semibold text-muted">{pick("مغلق في التقويم", "Blocked")}</span>
                    ) : jobs.length ? (
                      jobs.map((o) => (
                        <Link key={o.id} href={orderHref(o.id)} className="block truncate font-semibold text-teal-800 hover:underline">
                          {L(resource(o.resourceId))} · {o.qty}×
                        </Link>
                      ))
                    ) : (
                      <span className="text-subtle">{pick("متاح", "Available")}</span>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
          <p className="mt-4 text-xs text-subtle">
            {pick("آخر تحديث", "As of")} {date(today)}
          </p>
        </Card>
      </div>
    </>
  );
}
