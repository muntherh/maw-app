"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useCurrentProvider } from "@/components/platform/provider";
import { Button, Card, PageHeader, SectionHeader, StatusBadge } from "@/components/ui";
import { useLang } from "@/context/LanguageContext";
import { api, useLookups } from "@/context/StoreContext";
import { useCommand } from "@/hooks/useCommand";
import { addDays, isoDate, occupies, todayISO } from "@/lib/domain/rules";
import { orderHref } from "@/lib/routes";

export default function CalendarPage() {
  const { p, orders } = useCurrentProvider();
  const { resource } = useLookups();
  const { L, pick, lang, isAr, date } = useLang();
  const { run } = useCommand();
  const today = todayISO();
  const [cursor, setCursor] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const locale = lang === "ar" ? "ar-OM-u-nu-latn" : "en-GB";
  const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
  const start = addDays(isoDate(first), -first.getDay()); // الأسبوع يبدأ الأحد
  const cells = Array.from({ length: 42 }, (_, i) => addDays(start, i));
  const weekdays = cells.slice(0, 7).map((d) => new Date(d + "T00:00:00").toLocaleDateString(locale, { weekday: "short" }));
  const live = orders.filter((o) => !["cancelled", "rejected", "refunded", "pending_provider"].includes(o.status));
  const upcoming = live.filter((o) => addDays(o.date, o.days - 1) >= today).sort((a, b) => (a.date < b.date ? -1 : 1));
  const Prev = isAr ? ChevronRight : ChevronLeft;
  const Next = isAr ? ChevronLeft : ChevronRight;

  return (
    <>
      <PageHeader title={pick("التقويم والتوفر", "Calendar & availability")} sub={pick("الحجوزات تظهر على كل أيامها. انقر يوماً قادماً لإغلاقه أو فتحه — الأيام المغلقة لا تقبل طلبات جديدة.", "Bookings show across all their days. Click an upcoming day to block or reopen it — blocked days can't receive new requests.")} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Card className="p-3! md:p-5!">
          <div className="mb-4 flex items-center justify-between gap-3 px-1">
            <h2 className="font-display text-lg font-semibold text-ink">{first.toLocaleDateString(locale, { month: "long", year: "numeric" })}</h2>
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="iconSm" aria-label={pick("الشهر السابق", "Previous month")} onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}>
                <Prev className="size-4" />
              </Button>
              <Button variant="secondary" size="xs" onClick={() => setCursor(new Date(new Date().getFullYear(), new Date().getMonth(), 1))}>
                {pick("اليوم", "Today")}
              </Button>
              <Button variant="ghost" size="iconSm" aria-label={pick("الشهر التالي", "Next month")} onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}>
                <Next className="size-4" />
              </Button>
            </div>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-subtle" aria-hidden>
            {weekdays.map((w) => (
              <div key={w} className="py-1.5">
                {w}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1" role="group" aria-label={pick("أيام الشهر — انقر يوماً لإغلاقه أو فتحه", "Days of the month — click a day to block or reopen it")}>
            {cells.map((d) => {
              const inMonth = d.slice(0, 7) === isoDate(first).slice(0, 7);
              const past = d < today;
              const blocked = p.blocked.includes(d);
              const jobs = live.filter((o) => occupies(o, d));
              const label = `${date(d, { weekday: "long", day: "numeric", month: "long" })}: ${blocked ? pick("مغلق", "blocked") : jobs.length ? pick(`${jobs.length} حجز`, `${jobs.length} booking(s)`) : pick("متاح", "available")}`;
              return (
                <button
                  key={d}
                  type="button"
                  disabled={past}
                  aria-pressed={blocked}
                  aria-label={label}
                  onClick={() => run("block:" + d, () => api.toggleBlocked(d), (now) => (now ? pick("أُغلق اليوم في تقويمك", "Day blocked") : pick("فُتح اليوم للطلبات", "Day reopened")))}
                  className={`relative flex min-h-16 flex-col items-stretch rounded-xl border p-1.5 text-start transition-colors md:min-h-24 md:p-2 ${!inMonth ? "opacity-40" : ""} ${
                    blocked ? "border-line bg-[repeating-linear-gradient(135deg,var(--color-sunken)_0_6px,transparent_6px_12px)]" : jobs.length ? "border-teal-500/30 bg-teal-50/70" : "border-line bg-surface"
                  } ${past ? "cursor-default" : "hover:border-navy-600/40"} ${d === today ? "ring-2 ring-navy-800 ring-offset-1" : ""}`}
                >
                  <span className={`num text-xs font-semibold md:text-sm ${past ? "text-subtle" : "text-ink"}`}>{Number(d.slice(8))}</span>
                  {blocked && <span className="mt-auto truncate text-[10px] font-semibold text-muted md:text-[11px]">{pick("مغلق", "Blocked")}</span>}
                  {!blocked && jobs.length > 0 && (
                    <span className="mt-auto space-y-0.5">
                      {jobs.slice(0, 2).map((o) => (
                        <span key={o.id} className="block truncate rounded-md bg-teal-600 px-1 text-[9.5px] leading-4 font-semibold text-white max-md:h-1.5 max-md:text-transparent md:text-[10.5px]">
                          {L(resource(o.resourceId))}
                        </span>
                      ))}
                      {jobs.length > 2 && <span className="block text-[10px] text-teal-800">+{jobs.length - 2}</span>}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <div className="mt-4 flex flex-wrap gap-4 px-1 text-xs text-muted">
            <span className="flex items-center gap-1.5">
              <span className="size-3 rounded bg-teal-600" /> {pick("محجوز", "Booked")}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-3 rounded border border-line bg-[repeating-linear-gradient(135deg,var(--color-line-strong)_0_2px,transparent_2px_4px)]" /> {pick("مغلق", "Blocked")}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-3 rounded ring-2 ring-navy-800" /> {pick("اليوم", "Today")}
            </span>
          </div>
        </Card>

        <Card className="self-start">
          <SectionHeader title={pick("الحجوزات القادمة", "Upcoming bookings")} />
          {upcoming.length ? (
            <ul className="space-y-2">
              {upcoming.map((o) => (
                <li key={o.id}>
                  <Link href={orderHref(o.id)} className="-mx-2 block rounded-xl p-2 transition-colors hover:bg-canvas">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-semibold text-ink">{L(resource(o.resourceId))}</span>
                      <StatusBadge status={o.status} />
                    </div>
                    <div className="num mt-1 text-xs text-muted">
                      {date(o.date, { day: "numeric", month: "short" })} → {date(addDays(o.date, o.days - 1), { day: "numeric", month: "short" })} · {o.qty}×
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">{pick("لا حجوزات قادمة.", "No upcoming bookings.")}</p>
          )}
          <p className="mt-5 border-t border-line pt-4 text-xs leading-relaxed text-subtle">{pick("الطلبات الجديدة غير المقبولة لا تظهر في التقويم حتى تقبلها.", "New requests appear on the calendar only after you accept them.")}</p>
        </Card>
      </div>
    </>
  );
}
