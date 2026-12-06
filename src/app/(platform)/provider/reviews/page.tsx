"use client";

import { Star } from "lucide-react";
import Link from "next/link";
import { useCurrentProvider } from "@/components/platform/provider";
import { Card, EmptyState, PageHeader } from "@/components/ui";
import { useLang } from "@/context/LanguageContext";
import { useLookups } from "@/context/StoreContext";
import { providerRating } from "@/lib/domain/rules";
import { orderHref } from "@/lib/routes";

function Stars({ n, size = "size-4" }: { n: number; size?: string }) {
  return (
    <span className="flex gap-0.5" dir="ltr" aria-label={`${n}/5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} className={`${size} ${i <= Math.round(n) ? "fill-warning-500 text-warning-500" : "text-line-strong"}`} aria-hidden />
      ))}
    </span>
  );
}

export default function Reviews() {
  const { p, orders } = useCurrentProvider();
  const { resource } = useLookups();
  const { L, pick, t, date } = useLang();
  const reviewed = orders.filter((o) => o.review > 0);
  const { avg, count } = providerRating(orders, p.id);
  const completed = orders.filter((o) => o.status === "completed").length;

  return (
    <>
      <PageHeader title={pick("التقييمات", "Reviews")} sub={t("reviewsNote")} />
      {count ? (
        <div className="grid gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
          <Card className="self-start text-center">
            <div className="num font-display text-5xl font-semibold text-ink">{avg.toFixed(1)}</div>
            <div className="mt-2 flex justify-center">
              <Stars n={avg} size="size-5" />
            </div>
            <div className="mt-2 text-sm text-muted">{pick(`من ${count} تقييم · ${completed} طلبات مكتملة`, `from ${count} review${count === 1 ? "" : "s"} · ${completed} completed`)}</div>
            <ul className="mt-6 space-y-2 text-start">
              {[5, 4, 3, 2, 1].map((s) => {
                const n = reviewed.filter((o) => o.review === s).length;
                return (
                  <li key={s} className="flex items-center gap-3 text-xs">
                    <span className="num w-3 text-muted">{s}</span>
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-sunken">
                      <span className="block h-full origin-left rounded-full bg-warning-500 rtl:origin-right" style={{ transform: `scaleX(${count ? n / count : 0})` }} />
                    </span>
                    <span className="num w-4 text-end text-muted">{n}</span>
                  </li>
                );
              })}
            </ul>
          </Card>
          <Card>
            <ul className="divide-y divide-line">
              {reviewed.map((o) => (
                <li key={o.id} className="py-4 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <Link href={orderHref(o.id)} className="font-semibold text-ink hover:text-navy-700">
                      {L(resource(o.resourceId))} <span className="num text-xs font-normal text-muted">{o.id}</span>
                    </Link>
                    <Stars n={o.review} />
                  </div>
                  {o.reviewText ? <p className="mt-2 text-sm leading-relaxed text-ink-2">“{o.reviewText}”</p> : <p className="mt-2 text-xs text-subtle">{pick("بدون تعليق", "No comment")}</p>}
                  <div className="mt-1.5 text-xs text-muted">{date(o.date)}</div>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      ) : (
        <Card>
          <EmptyState icon={Star} title={pick("لا تقييمات بعد", "No reviews yet")} body={pick("يقيّم العملاء الخدمة بعد تأكيدك لإتمام الطلب.", "Customers can review once you mark a request as completed.")} />
        </Card>
      )}
    </>
  );
}
