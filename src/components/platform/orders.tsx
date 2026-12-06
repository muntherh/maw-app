"use client";

import { Check, CircleDot, CreditCard, Star, X } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { CATEGORY_ICON } from "@/components/brand";
import { Button, Dialog, Field, Notice, Row, StatusBadge, Textarea } from "@/components/ui";
import { useLang } from "@/context/LanguageContext";
import { api, useLookups } from "@/context/StoreContext";
import { ACTOR } from "@/data/activity";
import { useCommand } from "@/hooks/useCommand";
import { confirmAction } from "@/lib/confirm";
import { addDays, MILESTONES, milestoneIndex, orderCommission, orderNet, orderTotal } from "@/lib/domain/rules";
import type { Order, OrderStatus } from "@/lib/domain/types";
import { orderHref } from "@/lib/routes";

const NEGATIVE: OrderStatus[] = ["cancelled", "rejected", "refunded", "refund_pending"];

/** شريط تقدم من أربع مراحل + اسم المرحلة — يُفهم بنظرة */
export function OrderProgress({ o, className = "" }: { o: Order; className?: string }) {
  const { L, pick } = useLang();
  const idx = milestoneIndex(o.status);
  const closed = NEGATIVE.includes(o.status) && o.status !== "refund_pending";
  return (
    <div className={className}>
      <div className="flex gap-1" aria-hidden>
        {MILESTONES.map((m, i) => (
          <span key={m.status} className={`h-1 flex-1 rounded-full ${closed ? "bg-line" : i <= idx ? (i === MILESTONES.length - 1 ? "bg-success-600" : "bg-teal-500") : "bg-line"}`} />
        ))}
      </div>
      <span className="sr-only">
        {closed ? pick("الطلب مغلق", "Request closed") : `${pick("المرحلة", "Stage")} ${idx + 1}/${MILESTONES.length}: ${L(MILESTONES[Math.max(0, idx)])}`}
      </span>
    </div>
  );
}

/** الخط الزمني من سجل الحالات الفعلي (من غيّر الحالة ومتى)، ثم المراحل القادمة */
export function OrderTimeline({ o }: { o: Order }) {
  const { L, pick, date, time, t } = useLang();
  const done = o.history;
  const last = done[done.length - 1]?.status;
  const upcoming = NEGATIVE.includes(o.status) ? [] : MILESTONES.slice(milestoneIndex(o.status) + 1);
  const label = (s: OrderStatus) => {
    const m = MILESTONES.find((x) => x.status === s);
    return m ? L(m) : t(s);
  };

  return (
    <ol className="relative">
      {done.map((h, i) => {
        const bad = NEGATIVE.includes(h.status) && h.status !== "refund_pending";
        const isLast = i === done.length - 1 && !upcoming.length;
        return (
          <li key={i} className="relative flex gap-4 pb-6 last:pb-0">
            {!isLast && <span className="absolute top-8 bottom-0 start-[13px] w-0.5 rounded-full bg-teal-500/60" aria-hidden />}
            <span className={`relative z-10 grid size-7 shrink-0 place-items-center rounded-full ${bad ? "bg-danger-50 text-danger-600 ring-1 ring-danger-600/20" : h.status === "refund_pending" ? "bg-warning-50 text-warning-700 ring-1 ring-warning-500/30" : "bg-teal-500 text-white"}`}>
              {bad ? <X className="size-3.5" strokeWidth={3} /> : h.status === "refund_pending" ? <CircleDot className="size-3.5" /> : <Check className="size-3.5" strokeWidth={3} />}
            </span>
            <div className="min-w-0 pt-0.5">
              <div className="text-sm font-bold text-ink">{label(h.status)}</div>
              <div className="num mt-0.5 text-xs text-muted">
                {date(h.at)} · {time(h.at)} · {L(ACTOR[h.by])}
              </div>
              {h.note && <div className="mt-2 rounded-lg bg-sunken px-3 py-2 text-xs leading-relaxed text-ink-2">{h.note}</div>}
              {h.status === last && h.status === "in_progress" && o.paid && <div className="mt-1 text-xs text-muted">{pick("لم تُحوَّل أي مبالغ حقيقية.", "No real money was transferred.")}</div>}
            </div>
          </li>
        );
      })}
      {upcoming.map((m, i) => (
        <li key={m.status} className="relative flex gap-4 pb-6 last:pb-0">
          {i < upcoming.length - 1 && <span className="absolute top-8 bottom-0 start-[13px] w-0.5 rounded-full bg-line" aria-hidden />}
          <span className="relative z-10 grid size-7 shrink-0 place-items-center rounded-full border-2 border-dashed border-line-strong bg-surface" aria-hidden />
          <div className="pt-0.5">
            <div className="text-sm font-semibold text-subtle">{L(m)}</div>
            <div className="mt-0.5 text-xs text-subtle">{i === 0 ? pick("الخطوة التالية", "Next step") : pick("قادم", "Upcoming")}</div>
          </div>
        </li>
      ))}
    </ol>
  );
}

/** ملخص الطلب. withSettlement: إظهار العمولة وصافي المزود (للمزود والإدارة) */
export function OrderSummary({ o, withSettlement }: { o: Pick<Order, "qty" | "days" | "date" | "location" | "resourceId" | "providerId" | "unitPrice" | "feeRate"> & Partial<Pick<Order, "requestedArea" | "warehouseTotalArea">>; withSettlement?: boolean }) {
  const { t, L, money, date, pick, isAr } = useLang();
  const { resource, provider } = useLookups();
  const r = resource(o.resourceId);
  return (
    <dl>
      <Row label={pick("المورد", "Resource")}>{L(r)}</Row>
      <Row label={t("providerName")}>{L(provider(o.providerId))}</Row>
      {o.requestedArea !== undefined && <Row label={pick("المساحة المطلوبة", "Requested area")}>{o.requestedArea} {pick("م²", "m²")}</Row>}
      {o.warehouseTotalArea !== undefined && <Row label={pick("مساحة المستودع الكلية عند الطلب", "Total warehouse area at request")}>{o.warehouseTotalArea} {pick("م²", "m²")}</Row>}
      <Row label={pick("الكمية × المدة", "Quantity × duration")}>
        <span className="num">
          {o.qty} × {o.days} {pick("يوم", o.days === 1 ? "day" : "days")}
        </span>
      </Row>
      <Row label={pick("الفترة", "Period")}>
        <span className="num">
          {date(o.date)}
          {o.days > 1 && ` ${isAr ? "←" : "→"} ${date(addDays(o.date, o.days - 1))}`}
        </span>
      </Row>
      <Row label={t("serviceLocation")}>{o.location}</Row>
      <Row label={pick("سعر الوحدة", "Unit price")}>
        <span className="num">
          {money(o.unitPrice)} <span className="text-xs font-normal text-muted">/ {isAr ? r?.unitAr : r?.unitEn}</span>
        </span>
      </Row>
      <Row label={t("clientTotal")} strong>
        <span className="num text-lg text-navy-800">{money(orderTotal(o))}</span>
      </Row>
      {withSettlement && (
        <>
          <Row label={`${pick("عمولة المنصة", "Platform fee")} (${Math.round(o.feeRate * 100)}%)`}>
            <span className="num text-muted">− {money(orderCommission(o))}</span>
          </Row>
          <Row label={pick("صافي المزود", "Provider net")} strong>
            <span className="num text-teal-700">{money(orderNet(o))}</span>
          </Row>
        </>
      )}
    </dl>
  );
}

/** صف طلب في القوائم: أيقونة الفئة، المورد، المرجع، الملخص، الحالة، والإجراءات */
export function OrderItem({ o, actions, href = orderHref(o.id), showProgress = true }: { o: Order; actions?: ReactNode; href?: string; showProgress?: boolean }) {
  const { L, money, date, pick } = useLang();
  const { resource, provider } = useLookups();
  const r = resource(o.resourceId);
  const Icon = r ? CATEGORY_ICON[r.type] : CircleDot;
  return (
    <div className="relative flex flex-wrap items-center gap-x-4 gap-y-3 py-4 first:pt-0 last:pb-0 sm:flex-nowrap">
      <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-navy-50 text-navy-700">
        <Icon className="size-5" strokeWidth={1.75} aria-hidden />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <Link href={href} className="font-bold text-ink after:absolute after:inset-0 hover:text-navy-700">
            {L(r)}
          </Link>
          <span className="num text-xs font-medium text-muted" dir="ltr">
            {o.id}
          </span>
        </div>
        <div className="num mt-1 truncate text-xs text-muted">
          {L(provider(o.providerId))} · {date(o.date, { day: "numeric", month: "short" })} · {o.qty}×{o.days} {pick("يوم", "d")} · {money(orderTotal(o))}
        </div>
        {showProgress && <OrderProgress o={o} className="mt-2.5 max-w-56" />}
      </div>
      <div className="relative z-10 flex w-full flex-wrap items-center gap-2 sm:w-auto sm:justify-end">
        <StatusBadge status={o.status} />
        {actions}
      </div>
    </div>
  );
}

/* ———————————————— تدفقات العميل: دفع، إلغاء، تقييم، شكوى ———————————————— */

export function useClientFlows() {
  const { t, pick } = useLang();
  const { order } = useLookups();
  const { run, busy } = useCommand();
  const [payId, setPayId] = useState<string | null>(null);
  const [rateId, setRateId] = useState<string | null>(null);
  const [stars, setStars] = useState(0);
  const [text, setText] = useState("");
  const payOrder = order(payId ?? undefined);

  async function cancel(o: Order) {
    const r = await confirmAction({
      title: pick(`إلغاء الطلب ${o.id}؟`, `Cancel ${o.id}?`),
      body: o.paid
        ? pick("الطلب مدفوع (تجريبياً)، فيتحول الإلغاء إلى طلب استرداد تراجعه الإدارة.", "This request is paid (demo), so cancelling opens a refund request for admin review.")
        : pick("سيُبلَّغ المزود بالإلغاء. لا يمكن التراجع.", "The provider will be notified. This can't be undone."),
      confirmLabel: o.paid ? pick("طلب استرداد", "Request refund") : pick("تأكيد الإلغاء", "Confirm cancellation"),
      tone: "danger",
      reason: "optional",
      reasonLabel: t("cancelReason"),
    });
    if (r.ok) await run("cancel:" + o.id, () => api.cancel(o.id, r.reason), (v) => (v === "refund_pending" ? pick("أُرسل طلب الاسترداد للإدارة", "Refund request sent to admin") : pick("أُلغي الطلب", "Request cancelled")));
  }

  async function complain(o: Order) {
    const r = await confirmAction({
      title: pick(`الإبلاغ عن مشكلة في ${o.id}`, `Report a problem with ${o.id}`),
      body: pick("تصل الشكوى لإدارة المنصة وتظهر في قائمة النزاعات.", "Your report goes to the platform team's dispute queue."),
      confirmLabel: pick("إرسال", "Send report"),
      reason: "required",
      reasonLabel: t("complaintReason"),
    });
    if (r.ok) await run("complain:" + o.id, () => api.complain(o.id, r.reason), pick("أُرسلت الشكوى للإدارة", "Report sent to the platform team"));
  }

  const node = (
    <>
      <Dialog
        open={Boolean(payId)}
        onClose={() => setPayId(null)}
        title={
          <span className="flex items-center gap-2">
            <CreditCard className="size-5 text-teal-600" aria-hidden />
            {pick("تسجيل دفع تجريبي", "Record a demo payment")}
          </span>
        }
        description={pick("لا توجد بوابة دفع مرتبطة. هذا الإجراء يغيّر حالة الطلب داخل العرض التجريبي فقط ولا يُخصم أي مبلغ.", "No payment gateway is connected. This only changes the request status inside the demo — nothing is charged.")}
        footer={
          <>
            <Button variant="secondary" onClick={() => setPayId(null)}>
              {t("close")}
            </Button>
            <Button
              variant="accent"
              loading={busy("pay:" + payId)}
              onClick={async () => {
                if (!payId) return;
                const r = await run("pay:" + payId, () => api.pay(payId), pick("سُجّل الدفع التجريبي — الطلب قيد التنفيذ", "Demo payment recorded — request in progress"));
                if (r.ok) setPayId(null);
              }}
            >
              {pick("تسجيل الدفع (تجريبي)", "Record payment (demo)")}
            </Button>
          </>
        }
      >
        {payOrder && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-canvas p-4">
              <OrderSummary o={payOrder} />
            </div>
            <Notice tone="warning">{pick("في الإنتاج: يتم الدفع عبر بوابة معتمدة، ويؤكد الخادم العملية قبل تغيير الحالة.", "In production, payment goes through a licensed gateway and the server confirms it before the status changes.")}</Notice>
          </div>
        )}
      </Dialog>

      <Dialog
        open={Boolean(rateId)}
        onClose={() => setRateId(null)}
        title={pick("كيف كانت الخدمة؟", "How was the service?")}
        description={pick("تقييمك وتعليقك يظهران في صفحة الخدمة ولوحة المزود، ويُحتسب التقييم في متوسط الخدمة والمزود داخل العرض التجريبي.", "Your rating and feedback appear on the service and provider dashboard, and count toward the service and provider averages in this demo.")}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setRateId(null)}>
              {t("close")}
            </Button>
            <Button
              disabled={!stars}
              loading={busy("rate:" + rateId)}
              onClick={async () => {
                if (!rateId) return;
                const r = await run("rate:" + rateId, () => api.rate(rateId, stars, text), pick("شكراً، أُرسل تقييمك", "Thanks — your review was sent"));
                if (r.ok) setRateId(null);
              }}
            >
              {pick("إرسال التقييم", "Submit review")}
            </Button>
          </>
        }
      >
        <fieldset>
          <legend className="sr-only">{pick("التقييم من 5", "Rating out of 5")}</legend>
          <div className="flex justify-center gap-1.5 py-3" dir="ltr">
            {[1, 2, 3, 4, 5].map((i) => (
              <button
                key={i}
                type="button"
                onClick={() => setStars(i)}
                aria-label={`${i} / 5`}
                aria-pressed={stars === i}
                className="grid size-12 place-items-center rounded-xl transition-transform hover:scale-110 active:scale-95"
              >
                <Star className={`size-8 transition-colors ${i <= stars ? "fill-warning-500 text-warning-500" : "text-line-strong"}`} />
              </button>
            ))}
          </div>
        </fieldset>
        <Field label={pick("تعليق", "Comment")} optional>
          <Textarea rows={3} maxLength={300} value={text} onChange={(e) => setText(e.target.value)} />
        </Field>
      </Dialog>
    </>
  );

  return {
    node,
    busy,
    pay: (id: string) => setPayId(id),
    rate: (id: string) => {
      setStars(0);
      setText("");
      setRateId(id);
    },
    cancel,
    complain,
  };
}

/* ———————————————— تدفقات المزود: قبول، اعتذار، إكمال ———————————————— */

export function useProviderFlows() {
  const { pick } = useLang();
  const { run, busy } = useCommand();
  return {
    busy,
    accept: (o: Order) => run("accept:" + o.id, () => api.accept(o.id), pick(`قُبل الطلب ${o.id} — بانتظار دفع العميل`, `${o.id} accepted — awaiting customer payment`)),
    reject: async (o: Order) => {
      const r = await confirmAction({
        title: pick(`الاعتذار عن الطلب ${o.id}؟`, `Decline ${o.id}?`),
        body: pick("سيُبلَّغ العميل بالاعتذار وسببه. لا يمكن التراجع.", "The customer will see that you declined, with your reason. This can't be undone."),
        confirmLabel: pick("اعتذار عن الطلب", "Decline request"),
        tone: "danger",
        reason: "optional",
        reasonLabel: pick("سبب الاعتذار", "Reason"),
      });
      if (r.ok) return run("reject:" + o.id, () => api.reject(o.id, r.reason), pick("أُرسل الاعتذار للعميل", "Decline sent to the customer"));
    },
    complete: async (o: Order) => {
      const r = await confirmAction({
        title: pick(`تأكيد إتمام ${o.id}؟`, `Mark ${o.id} as completed?`),
        body: pick("يُطلب من العميل تقييم الخدمة، ويُحتسب الطلب في تسوياتك.", "The customer will be asked to review, and the request counts toward your settlements."),
        confirmLabel: pick("تأكيد الإتمام", "Mark completed"),
      });
      if (r.ok) return run("complete:" + o.id, () => api.complete(o.id), pick("اكتمل الطلب", "Request completed"));
    },
  };
}
