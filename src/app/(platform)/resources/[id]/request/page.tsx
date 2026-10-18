"use client";

import { ArrowLeft, ArrowRight, Check, CircleCheck } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { CategoryTile } from "@/components/brand";
import { OrderSummary } from "@/components/platform/orders";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Card, Empty, Field, Input, Notice, PageHeader, Row, Textarea } from "@/components/ui";
import { actions, useLookups, useStore } from "@/context/StoreContext";
import { useLang } from "@/context/LanguageContext";
import { HOME } from "@/data/nav";
import { isVisible, today } from "@/lib/orders";
import { notify } from "@/lib/toast";

export default function RequestPage() {
  const { id } = useParams<{ id: string }>();
  const { session } = useStore();
  const { resource, provider } = useLookups();
  const { t, L, money, pick, isAr } = useLang();
  const r = resource(id);
  const p = provider(r?.providerId);
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [draft, setDraft] = useState({ qty: 1, days: 1, date: today(), location: r?.city ?? "", notes: "" });
  const [created, setCreated] = useState<string | null>(null);
  const Arrow = isAr ? ArrowLeft : ArrowRight;

  if (!r || !isVisible(r, p))
    return (
      <Card>
        <Empty>{t("notAvailable")}</Empty>
      </Card>
    );

  if (created)
    return (
      <Card className="mx-auto max-w-xl py-12 text-center">
        <div className="mx-auto grid size-16 place-items-center rounded-full bg-emerald-50 text-emerald-600">
          <CircleCheck className="size-8" />
        </div>
        <h1 className="mt-5 text-2xl font-bold text-ink">{t("requestSent")}</h1>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">{t("requestSentInfo")}</p>
        <div className="mt-5 inline-block rounded-xl bg-canvas px-4 py-2 text-lg font-bold text-navy-800 tabular-nums" dir="ltr">
          {created}
        </div>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <ButtonLink href={`/orders/${created}`}>{t("seeRequest")}</ButtonLink>
          <Button
            variant="outline"
            onClick={() => {
              actions.selectProvider(r.providerId);
              actions.switchRole("provider");
              router.push(HOME.provider + "/orders");
            }}
          >
            {t("tryProvider")}
          </Button>
        </div>
      </Card>
    );

  const qtyLabel =
    r.type === "employees" ? pick("عدد العمال", "Number of employees") : r.type === "shipping" ? pick("عدد الشحنات", "Number of shipments") : pick("عدد وحدات التخزين", "Storage units");
  const total = r.price * draft.qty * draft.days;
  const set = (k: keyof typeof draft, v: string) =>
    setDraft((d) => ({ ...d, [k]: k === "qty" || k === "days" ? Math.max(0, Math.floor(Number(v) || 0)) : v }));

  function next() {
    const d = draft;
    if (d.qty < 1 || d.days < 1 || !d.date || d.date < today() || !d.location.trim()) {
      notify(pick("تحقق من العدد والمدة والتاريخ والموقع", "Check quantity, duration, date and location"));
      return;
    }
    setStep(2);
  }

  const steps = [t("bookRequest"), t("review"), t("confirm")];

  return (
    <>
      <PageHeader title={t("bookRequest")} sub={`${L(r)} · ${L(p)}`} />
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <Card>
          <ol className="mb-7 grid grid-cols-3 gap-2">
            {steps.map((s, i) => {
              const n = i + 1;
              const state = n < step ? "done" : n === step ? "current" : "todo";
              return (
                <li key={s} className="flex items-center gap-2.5">
                  <span
                    className={`grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold ${
                      state === "done" ? "bg-teal-500 text-white" : state === "current" ? "bg-navy-800 text-white" : "bg-canvas text-muted"
                    }`}
                  >
                    {state === "done" ? <Check className="size-3.5" strokeWidth={3} /> : n}
                  </span>
                  <span className={`truncate text-[13px] font-semibold ${state === "todo" ? "text-muted" : "text-ink"}`}>{s}</span>
                </li>
              );
            })}
          </ol>

          {step === 1 && (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label={qtyLabel}>
                  <Input type="number" min={1} max={99} value={draft.qty} onChange={(e) => set("qty", e.target.value)} />
                </Field>
                <Field label={t("days")}>
                  <Input type="number" min={1} max={90} value={draft.days} onChange={(e) => set("days", e.target.value)} />
                </Field>
              </div>
              <Field label={t("startDate")}>
                <Input type="date" min={today()} value={draft.date} onChange={(e) => set("date", e.target.value)} />
              </Field>
              <Field label={t("serviceLocation")}>
                <Input value={draft.location} maxLength={100} onChange={(e) => set("location", e.target.value)} />
              </Field>
              <Field label={`${t("notes")} (${t("optional")})`}>
                <Textarea rows={3} value={draft.notes} maxLength={300} onChange={(e) => set("notes", e.target.value)} />
              </Field>
              <div className="flex justify-end">
                <Button onClick={next}>
                  {t("continue")}
                  <Arrow className="size-4" />
                </Button>
              </div>
            </div>
          )}

          {step > 1 && (
            <div className="space-y-5">
              <OrderSummary o={{ ...draft, resourceId: r.id, providerId: r.providerId }} />
              <Notice tone={step === 3 ? "warning" : "info"}>{step === 3 ? `${t("requestSentInfo")} ${t("demoDisclaimer")}` : t("pricingNote")}</Notice>
              <div className="flex justify-between gap-2">
                <Button variant="outline" onClick={() => setStep(step - 1)}>
                  {t("back")}
                </Button>
                {step === 2 ? (
                  <Button onClick={() => setStep(3)}>
                    {t("continue")}
                    <Arrow className="size-4" />
                  </Button>
                ) : (
                  <Button
                    variant="accent"
                    onClick={() => {
                      const oid = actions.createOrder(r.id, draft);
                      if (!oid) return notify(t("notAvailable"));
                      setCreated(oid);
                    }}
                  >
                    {t("submit")}
                    <Check className="size-4" />
                  </Button>
                )}
              </div>
            </div>
          )}
        </Card>

        <div>
          <div className="overflow-hidden rounded-2xl border border-line bg-white lg:sticky lg:top-24">
            <CategoryTile type={r.type} className="h-28" />
            <div className="p-5">
              <div className="font-bold text-ink">{L(r)}</div>
              <div className="text-xs text-muted">{L(p)}</div>
              <div className="mt-4">
                <Row label={t("price")}>
                  <span className="tabular-nums">{money(r.price)}</span>
                </Row>
                <Row label={t("quantity")}>
                  <span className="tabular-nums">{draft.qty}</span>
                </Row>
                <Row label={t("days")}>
                  <span className="tabular-nums">{draft.days}</span>
                </Row>
                <Row label={t("clientTotal")} strong>
                  <span className="text-lg text-navy-800 tabular-nums">{money(total)}</span>
                </Row>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-muted">{t("pricingNote")}</p>
              {session.role === "provider" && <Notice tone="warning">{pick("أنت الآن بدور المزود.", "You are in provider mode.")}</Notice>}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
