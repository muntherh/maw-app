"use client";

import { ArrowLeft, ArrowRight, BadgeCheck, CalendarClock, MapPin, SearchX, Share2 } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { ResourcePhoto, WarehouseFacts, ResourceLocation, ServiceFeedback } from "@/components/platform/WarehouseDetails";
import { RatingInline } from "@/components/platform/resources";
import { ButtonLink, Card, EmptyState, HexAvatar, Notice } from "@/components/ui";
import { useLang } from "@/context/LanguageContext";
import { useLookups, useStore } from "@/context/StoreContext";
import { landing } from "@/data/landing";
import { isVisible } from "@/lib/domain/rules";
import { requestHref, resourceHref } from "@/lib/routes";
import { haptic, shareLink } from "@/lib/native";
import { notify } from "@/lib/toast";

export default function ResourcePage() {
  return (
    <Suspense>
      <ResourceView />
    </Suspense>
  );
}

function ResourceView() {
  const id = useSearchParams().get("id") ?? "";
  const s = useStore();
  const { resource, provider } = useLookups();
  const { t, L, city, money, isAr, pick, date } = useLang();
  const r = resource(id);
  const p = provider(r?.providerId);
  const Back = isAr ? ArrowRight : ArrowLeft;
  const Arrow = isAr ? ArrowLeft : ArrowRight;

  if (!r || !isVisible(r, p))
    return (
      <Card>
        <EmptyState
          icon={SearchX}
          title={pick("هذا المورد غير متاح حالياً", "This resource isn't available right now")}
          body={pick("ربما أوقفه المزود مؤقتاً أو ما زال بانتظار اعتماد الإدارة.", "The provider may have paused it, or it's still awaiting approval.")}
          action={<ButtonLink href="/explore" variant="secondary">{pick("تصفّح موارد أخرى", "Browse other resources")}</ButtonLink>}
        />
      </Card>
    );

  const svc = landing.services.items[r.type];
  const others = s.resources.filter((x) => x.providerId === r.providerId && x.id !== r.id && isVisible(x, p)).length;
  const completed = s.orders.filter((o) => o.providerId === r.providerId && o.status === "completed").length;

  return (
    <>
      <Link href="/explore" className="mb-5 max-lg:hidden inline-flex items-center gap-1.5 rounded-lg text-sm font-medium text-muted hover:text-ink">
        <Back className="size-4" />
        {pick("كل الموارد", "All resources")}
      </Link>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="overflow-hidden rounded-3xl border border-line bg-surface shadow-card">
          <ResourcePhoto r={r} className="h-56 md:h-80" />
          <div className="p-6 md:p-8">
            <div className="flex items-start justify-between gap-3">
              <div className="text-xs font-semibold text-teal-700">{L(svc.name)}</div>
              <button
                type="button"
                onClick={async () => {
                  haptic();
                  const res = await shareLink({ title: L(r), text: `${L(r)} · ${city(r)} — ${pick("على مَورِد", "on MAWRID")}`, path: resourceHref(r.id) });
                  if (res === "copied") notify(pick("نُسخ رابط المورد", "Resource link copied"));
                }}
                aria-label={pick("مشاركة المورد", "Share resource")}
                className="-me-2 -mt-2 grid size-10 shrink-0 place-items-center rounded-full text-ink-2 transition-colors hover:bg-sunken active:scale-95"
              >
                <Share2 className="size-[18px]" aria-hidden />
              </button>
            </div>
            <h1 className="type-title mt-2 text-ink">{L(r)}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted">
              <span className="inline-flex items-center gap-1.5">
                <BadgeCheck className="size-4 text-teal-600" aria-hidden />
                {L(p)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="size-4" aria-hidden />
                {city(r)}
              </span>
              <span>{pick("تقييم الخدمة: ", "Service: ")}<RatingInline providerId={r.providerId} resourceId={r.id} /></span>
            </div>
            <p className="mt-6 max-w-2xl text-[15px] leading-relaxed text-ink-2">{isAr ? r.descAr : r.descEn}</p>

            <WarehouseFacts r={r} /><ResourceLocation r={r} />
            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl bg-canvas p-4">
                <div className="text-xs font-semibold text-subtle">{L(landing.services.specifyLabel)}</div>
                <div className="mt-1.5 text-sm leading-relaxed text-ink">{L(svc.specify)}</div>
              </div>
              <div className="rounded-2xl bg-canvas p-4">
                <div className="text-xs font-semibold text-subtle">{pick("التوفر", "Availability")}</div>
                <div className="mt-1.5 text-sm leading-relaxed text-ink">{pick("يؤكده المزود بعد إرسال طلبك — لا حجز فوري.", "Confirmed by the provider after you send your request — no instant booking.")}</div>
              </div>
            </div>

            <div className="mt-8 border-t border-line pt-6">
              <h2 className="text-sm font-bold text-ink">{pick("عن المزود", "About the provider")}</h2>
              <div className="mt-2"><RatingInline providerId={r.providerId} /></div>
              <div className="mt-4 flex flex-wrap items-center gap-4">
                <HexAvatar name={L(p)} size={48} />
                <div className="min-w-0 flex-1">
                  <div className="font-bold text-ink">{L(p)}</div>
                  <div className="mt-0.5 text-xs text-muted">
                    {pick("وثائق معتمدة", "Documents approved")} · {pick("انضم", "Joined")} {date(p!.createdAt, { month: "long", year: "numeric" })}
                  </div>
                </div>
                <dl className="flex gap-6 text-center">
                  <div>
                    <dd className="num font-display text-lg font-semibold text-ink">{completed}</dd>
                    <dt className="text-xs text-muted">{pick("طلبات مكتملة", "Completed")}</dt>
                  </div>
                  <div>
                    <dd className="num font-display text-lg font-semibold text-ink">{others + 1}</dd>
                    <dt className="text-xs text-muted">{pick("خدمات منشورة", "Published")}</dt>
                  </div>
                </dl>
              </div>
              <p className="mt-4 text-xs text-subtle">{t("demoDisclaimer")}</p>
              <ServiceFeedback r={r} />
            </div>
          </div>
        </div>

        <aside className="max-lg:order-first">
          <Card className="lg:sticky lg:top-24">
            <div className="num font-display text-3xl font-semibold text-navy-800">{money(r.price)}</div>
            <div className="mt-1 text-sm text-muted">
              {t("per")} {isAr ? r.unitAr : r.unitEn}
            </div>
            <ButtonLink href={requestHref(r.id)} variant="accent" size="lg" className="group mt-6 w-full">
              {pick("اطلب هذا المورد", "Request this resource")}
              <Arrow className="size-4 transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
            </ButtonLink>
            <ul className="mt-6 space-y-3 text-[13px] leading-relaxed text-muted">
              <li className="flex gap-2.5">
                <CalendarClock className="mt-0.5 size-4 shrink-0 text-teal-600" aria-hidden />
                {pick("ترى التكلفة الكاملة قبل الإرسال، والدفع فقط بعد قبول المزود.", "You see the full cost before sending, and pay only after the provider accepts.")}
              </li>
            </ul>
            <Notice className="mt-5">{pick("لا يُضاف شيء على هذا السعر: عمولة المنصة تُخصم من المزود.", "Nothing is added to this price: the platform fee is deducted from the provider.")}</Notice>
          </Card>
        </aside>
      </div>
    </>
  );
}
