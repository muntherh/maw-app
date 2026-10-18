"use client";

import { Check, CreditCard, Star } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Field, Input, Modal, Notice, Row, StatusBadge, Textarea } from "@/components/ui";
import { actions, useLookups } from "@/context/StoreContext";
import { useLang } from "@/context/LanguageContext";
import type { Order } from "@/data/seed";
import { ACTIVE_STATUSES, TIMELINE, orderBase, timelineDone } from "@/lib/orders";
import { notify } from "@/lib/toast";
import { CategoryIcon } from "./resources";

export function OrderSummary({ o }: { o: Pick<Order, "qty" | "days" | "date" | "location" | "resourceId" | "providerId"> }) {
  const { t, L, money } = useLang();
  const { resource, provider } = useLookups();
  const r = resource(o.resourceId);
  const total = orderBase(o, r);
  return (
    <div>
      <Row label={t("serviceDetails")}>{L(r)}</Row>
      <Row label={t("providerName")}>{L(provider(o.providerId))}</Row>
      <Row label={`${t("quantity")} × ${t("days")}`}>
        <span className="tabular-nums">
          {o.qty} × {o.days}
        </span>
      </Row>
      <Row label={t("startDate")}>
        <span className="tabular-nums">{o.date}</span>
      </Row>
      <Row label={t("serviceLocation")}>{o.location}</Row>
      <Row label={t("clientTotal")} strong>
        <span className="text-lg text-navy-800 tabular-nums">{money(total)}</span>
      </Row>
    </div>
  );
}

export function Timeline({ o }: { o: Order }) {
  const { L, pick } = useLang();
  const done = timelineDone(o.status);
  return (
    <ol className="relative space-y-5">
      {TIMELINE.map((s, i) => {
        const on = i < done;
        return (
          <li key={i} className="relative flex gap-4">
            {i < TIMELINE.length - 1 && <span className={`absolute top-8 start-[15px] h-[calc(100%-4px)] w-0.5 ${i + 1 < done ? "bg-teal-500" : "bg-line"}`} />}
            <span className={`relative z-10 grid size-8 shrink-0 place-items-center rounded-full text-xs font-bold ${on ? "bg-teal-500 text-white" : "border-2 border-line bg-white text-muted"}`}>
              {on ? <Check className="size-4" strokeWidth={3} /> : i + 1}
            </span>
            <div className="pt-1">
              <div className={`text-sm font-bold ${on ? "text-ink" : "text-muted"}`}>{L(s)}</div>
              <div className="text-xs text-muted">{on ? pick("تم في العرض التجريبي", "Demo milestone") : pick("قادم", "Upcoming")}</div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

type ModalState = { type: "pay" | "rate" | "cancel" | "complaint"; id: string } | null;

// أزرار الطلب ونوافذه (دفع، تقييم، إلغاء، شكوى) — نفس قواعد النموذج الأولي
export function useOrderModals() {
  const [m, setM] = useState<ModalState>(null);
  const { t, money, pick } = useLang();
  const { order, resource } = useLookups();
  const [stars, setStars] = useState(5);
  const [reason, setReason] = useState("");
  const close = () => setM(null);
  const o = m ? order(m.id) : undefined;

  const open = (type: NonNullable<ModalState>["type"], id: string) => {
    setStars(5);
    setReason("");
    setM({ type, id });
  };

  const node: ReactNode = (
    <>
      <Modal open={m?.type === "pay"} onClose={close} title={<span className="flex items-center gap-2"><CreditCard className="size-5 text-teal-600" />{t("pay")}</span>}>
        {o && (
          <div className="space-y-4">
            <p className="text-sm text-muted">{t("demoPayment")}</p>
            <Row label={o.id} strong>
              <span className="tabular-nums">{money(orderBase(o, resource(o.resourceId)))}</span>
            </Row>
            <Field label={`${t("cardNumber")} — ${t("simulate")}`}>
              <Input value="•••• •••• •••• 4242" disabled dir="ltr" />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label={t("expiry")}>
                <Input value="12/29" disabled dir="ltr" />
              </Field>
              <Field label={t("cvv")}>
                <Input value="•••" disabled dir="ltr" />
              </Field>
            </div>
            <Notice tone="warning">
              {t("fakeCard")} · {t("demoPayment")}
            </Notice>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={close}>{t("close")}</Button>
              <Button
                variant="accent"
                onClick={() => {
                  actions.pay(o.id);
                  close();
                  notify(t("success"));
                }}
              >
                {t("payNow")}
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={m?.type === "rate"} onClose={close} title={t("rate")}>
        <p className="text-sm text-muted">{t("reviewsNote")}</p>
        <div className="my-6 flex justify-center gap-2" dir="ltr">
          {[1, 2, 3, 4, 5].map((i) => (
            <button key={i} type="button" onClick={() => setStars(i)} aria-label={`${i}`} className="transition-transform hover:scale-110">
              <Star className={`size-9 ${i <= stars ? "fill-amber-400 text-amber-400" : "text-line"}`} />
            </button>
          ))}
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={close}>{t("close")}</Button>
          <Button
            onClick={() => {
              if (m) actions.rate(m.id, stars);
              close();
              notify(t("success"));
            }}
          >
            {t("send")}
          </Button>
        </div>
      </Modal>

      <Modal open={m?.type === "cancel" || m?.type === "complaint"} onClose={close} title={m?.type === "cancel" ? t("cancel") : t("complaint")}>
        <div className="space-y-4">
          <Field label={m?.type === "cancel" ? t("cancelReason") : t("complaintReason")}>
            <Textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t("notes")} maxLength={300} />
          </Field>
          {m?.type === "cancel" && o?.paid && <Notice tone="info">{pick("الطلب مدفوع، فيتحول الإلغاء إلى طلب استرداد تراجعه الإدارة.", "This order is paid, so cancelling opens a refund request for admin review.")}</Notice>}
          <Notice tone="warning">{t("demoDisclaimer")}</Notice>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={close}>{t("close")}</Button>
            <Button
              variant={m?.type === "cancel" ? "danger" : "primary"}
              onClick={() => {
                if (!m) return;
                if (m.type === "cancel") actions.cancel(m.id, reason || "-");
                else actions.complain(m.id, reason || "-");
                close();
                notify(t("success"));
              }}
            >
              {m?.type === "cancel" ? t("confirmCancel") : t("send")}
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );

  return { open, node };
}

export function OrderActions({ o, open, compact }: { o: Order; open: ReturnType<typeof useOrderModals>["open"]; compact?: boolean }) {
  const { t } = useLang();
  return (
    <>
      {compact && (
        <ButtonLink href={`/orders/${o.id}`} variant="outline" size="sm">
          {t("view")}
        </ButtonLink>
      )}
      {o.status === "awaiting_payment" && (
        <Button size="sm" variant="accent" onClick={() => open("pay", o.id)}>
          {t("pay")}
        </Button>
      )}
      {ACTIVE_STATUSES.includes(o.status) && (
        <ButtonLink href={`/messages/${o.id}`} variant="ghost" size="sm">
          {t("chat")}
        </ButtonLink>
      )}
      {o.status === "completed" && !o.review && (
        <Button size="sm" onClick={() => open("rate", o.id)}>
          {t("rate")}
        </Button>
      )}
    </>
  );
}

export function OrderRow({ o, actions: right }: { o: Order; actions?: ReactNode }) {
  const { L, money } = useLang();
  const { resource, provider } = useLookups();
  const r = resource(o.resourceId);
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 py-4 first:pt-0 last:pb-0">
      <Link href={`/orders/${o.id}`} className="flex min-w-0 items-center gap-3.5">
        <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-teal-50 text-teal-600">{r && <CategoryIcon type={r.type} />}</div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold text-ink">{L(r)}</span>
            <span className="text-xs font-medium text-muted tabular-nums" dir="ltr">
              {o.id}
            </span>
          </div>
          <div className="mt-0.5 text-xs text-muted tabular-nums">
            {L(provider(o.providerId))} · {o.date} · {o.qty} × {o.days} · {money(orderBase(o, r))}
          </div>
        </div>
      </Link>
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge status={o.status} />
        {right}
      </div>
    </div>
  );
}
