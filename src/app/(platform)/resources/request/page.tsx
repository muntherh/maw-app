"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, SearchX } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { WarehouseFacts } from "@/components/platform/WarehouseDetails";
import { areaQuantity, validRequestedArea } from "@/lib/domain/discovery";
import { CategoryTile } from "@/components/brand";
import { OrderSummary } from "@/components/platform/orders";
import { Button, ButtonLink, Card, EmptyState, Field, Input, Notice, NumberStepper, PageHeader, Skeleton, Textarea } from "@/components/ui";
import { useLang } from "@/context/LanguageContext";
import { api, useLookups, useStore } from "@/context/StoreContext";
import { HOME } from "@/data/nav";
import { useCommand } from "@/hooks/useCommand";
import { addDays, blockedOverlap, isVisible, LIMITS, parseDatePrefill, parsePrefill, todayISO, validateDraft, type Draft } from "@/lib/domain/rules";
import { orderHref } from "@/lib/routes";

const EASE = [0.16, 1, 0.3, 1] as const;

function RequestForm() {
  const { settings } = useStore();
  const { resource, provider } = useLookups();
  const { t, L, money, pick, isAr, date, inDays } = useLang();
  const router = useRouter();
  const { run, busy } = useCommand();
  const params = useSearchParams();
  const id = params.get("id") ?? "";
  const r = resource(id);
  const p = provider(r?.providerId);
  const today = todayISO();
  const [step, setStep] = useState<1 | 2>(1);
  // قيم افتراضية آمنة: يبدأ غداً في مدينة المورد. العدد والمدة من الرابط إن وُجدا (حاسبة التكلفة) ضمن حدود الطلب، وإلا 1.
  // المستودعات المسعّرة بالمساحة تبدأ بوحدة مساحة واحدة — كميتها تُحسب من المساحة لا من الرابط.
  const [d, setD] = useState<Draft>(() => {
    const prefill = parsePrefill(params.get("qty"), params.get("days"));
    // المساحة من الرابط (تقرير المساعد الذكي) تُقبل فقط إن اتسع لها المستودع، وإلا وحدة واحدة
    const area = Number(params.get("area"));
    const okArea = r?.warehouse && validRequestedArea(area, r.warehouse) ? area : undefined;
    return {
      qty: r?.warehouse ? (okArea ? areaQuantity(okArea, r.warehouse) : 1) : prefill.qty,
      days: prefill.days,
      date: parseDatePrefill(params.get("date"), today),
      location: r?.city ?? "",
      notes: params.get("from") === "assistant" ? pick("ضمن خطة المساعد الذكي", "Part of a smart assistant plan") : "",
      requestedArea: okArea ?? r?.warehouse?.areaPerUnit,
    };
  });
  const [touched, setTouched] = useState<Partial<Record<keyof Draft, boolean>>>({});
  const [ack, setAck] = useState(false);
  const [ackError, setAckError] = useState(false);
  const [created, setCreated] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const Arrow = isAr ? ArrowLeft : ArrowRight;
  const Back = isAr ? ArrowRight : ArrowLeft;

  const errors = validateDraft(d, today, r?.warehouse ? 100000 : 99);
  const areaValid = !r?.warehouse || validRequestedArea(d.requestedArea, r.warehouse);
  const blocked = blockedOverlap(p, d.date, d.days);

  if (!r || !isVisible(r, p))
    return (
      <Card>
        <EmptyState icon={SearchX} title={pick("هذا المورد غير متاح للطلب", "This resource can't be requested")} action={<ButtonLink href="/explore" variant="secondary">{pick("تصفّح الموارد", "Browse resources")}</ButtonLink>} />
      </Card>
    );

  const qtyLabel = r.type === "employees" ? pick("عدد العمال", "Number of workers") : r.type === "shipping" ? pick("عدد الشحنات", "Number of shipments") : pick("عدد وحدات التخزين", "Storage units");
  const total = r.price * (Number.isFinite(d.qty) ? d.qty : 0) * (Number.isFinite(d.days) ? d.days : 0);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => {
    setD((x) => ({ ...x, [k]: v }));
    setServerError(null);
  };
  const show = (k: keyof Draft) => touched[k] || step === 2;

  const msg = (k: keyof Draft): string | undefined => {
    const e = errors[k];
    if (k === "date" && !e && blocked.length) return pick(`المزود أغلق ${blocked.map((x) => date(x, { day: "numeric", month: "short" })).join("، ")} في تقويمه. اختر تاريخاً أو مدة أخرى.`, `The provider blocked ${blocked.map((x) => date(x, { day: "numeric", month: "short" })).join(", ")}. Choose another date or duration.`);
    if (!e || !show(k)) return undefined;
    if (k === "qty") return pick(`أدخل عدداً من ${LIMITS.qty[0]} إلى ${LIMITS.qty[1]}`, `Enter a number from ${LIMITS.qty[0]} to ${LIMITS.qty[1]}`);
    if (k === "days") return pick(`المدة من ${LIMITS.days[0]} إلى ${LIMITS.days[1]} يوماً`, `Duration must be ${LIMITS.days[0]}–${LIMITS.days[1]} days`);
    if (k === "date") return e === "past" ? pick("التاريخ في الماضي — اختر اليوم أو بعده", "That date has passed — pick today or later") : pick("اختر تاريخ البدء", "Choose a start date");
    if (k === "location") return pick("أين ستُنفَّذ الخدمة؟", "Where will the service take place?");
    return pick("النص أطول من المسموح", "Too long");
  };

  const step1Valid = !Object.keys(errors).length && !blocked.length && areaValid;

  function next() {
    setTouched({ qty: true, days: true, date: true, location: true, notes: true, requestedArea: true });
    if (!step1Valid) {
      document.querySelector<HTMLElement>("[aria-invalid='true']")?.focus();
      return;
    }
    setStep(2);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function submit() {
    if (!ack) return setAckError(true);
    const res = await run("create", () => api.createOrder(r!.id, d));
    if (res.ok) {
      setCreated(res.value);
      window.scrollTo({ top: 0 });
    } else setServerError(t(`err_${res.error}`));
  }

  /* ——— نجاح ——— */
  if (created)
    return (
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }} className="mx-auto max-w-xl">
        <Card className="overflow-hidden p-0! text-center">
          <div className="hex-grid relative bg-navy-900 px-6 pt-12 pb-10 text-white">
            <motion.div className="relative mx-auto grid size-20 place-items-center" initial={{ scale: 0.4, opacity: 0, rotate: -60 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 220, damping: 16, delay: 0.1 }}>
              <svg viewBox="0 0 80 80" className="absolute inset-0 size-full" aria-hidden>
                <path d="M40 3l32 18.5v37L40 77 8 58.5v-37z" fill="#2f7d77" />
              </svg>
              <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.35, type: "spring", stiffness: 400, damping: 18 }}>
                <Check className="relative size-9" strokeWidth={3} />
              </motion.span>
            </motion.div>
            <h1 className="type-title mt-6">{pick("أُرسل طلبك للمزود", "Your request was sent")}</h1>
            <div className="num mt-3 inline-block rounded-xl bg-white/10 px-4 py-1.5 font-display text-lg font-semibold" dir="ltr">
              {created}
            </div>
          </div>
          <div className="p-6 text-start md:p-8">
            <h2 className="text-sm font-bold text-ink">{pick("ماذا بعد؟", "What happens next")}</h2>
            <ol className="mt-4 space-y-3.5 text-sm text-ink-2">
              {[
                pick(`يراجع ${L(p)} طلبك فيقبله أو يعتذر — يصلك الرد في الإشعارات.`, `${L(p)} reviews your request and accepts or declines — you'll be notified.`),
                pick("بعد القبول تسجّل دفعاً تجريبياً، فيبدأ التنفيذ.", "Once accepted, you record a demo payment and the service starts."),
                pick("تابع كل مرحلة وتواصل مع المزود من صفحة الطلب.", "Track each stage and message the provider from the request page."),
              ].map((x, i) => (
                <li key={i} className="flex gap-3">
                  <span className="num grid size-6 shrink-0 place-items-center rounded-full bg-navy-50 text-xs font-bold text-navy-700">{i + 1}</span>
                  <span className="pt-0.5 leading-relaxed">{x}</span>
                </li>
              ))}
            </ol>
            <Notice className="mt-6">{pick("في هذا العرض التجريبي لا يوجد مزود حقيقي — يمكنك تجربة دوره بنفسك.", "There's no real provider in this demo — you can play the provider role yourself.")}</Notice>
            <div className="mt-6 flex flex-wrap gap-2.5">
              <ButtonLink href={orderHref(created)}>{pick("تتبّع الطلب", "Track request")}</ButtonLink>
              <Button
                variant="secondary"
                onClick={() => {
                  api.selectProvider(r.providerId);
                  api.switchWorkspace("provider");
                  router.push(HOME.provider + "/orders");
                }}
              >
                {pick("جرّب دور المزود (تجريبي)", "Try the provider side (demo)")}
              </Button>
            </div>
          </div>
        </Card>
      </motion.div>
    );

  const steps = [pick("تفاصيل الطلب", "Request details"), pick("المراجعة والإرسال", "Review & send")];

  const primary =
    step === 1 ? (
      <Button onClick={next} className="max-sm:flex-1">
        {pick("متابعة", "Continue")}
        <Arrow className="size-4" />
      </Button>
    ) : (
      <Button variant="accent" onClick={submit} loading={busy("create")} className="max-sm:flex-1">
        {pick("إرسال الطلب", "Send request")}
        <Check className="size-4" />
      </Button>
    );

  return (
    <>
      <PageHeader title={pick("طلب مورد", "Request a resource")} sub={`${L(r)} · ${L(p)}`} />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Card className="p-0! md:p-0!">
          {/* شريط الخطوات */}
          <ol className="grid grid-cols-2 border-b border-line" aria-label={pick("خطوات الطلب", "Request steps")}>
            {steps.map((label, i) => {
              const n = (i + 1) as 1 | 2;
              const state = n < step ? "done" : n === step ? "current" : "todo";
              return (
                <li key={label} aria-current={state === "current" ? "step" : undefined} className="relative flex items-center gap-3 px-5 py-4 md:px-7">
                  <span className={`num grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold transition-colors ${state === "done" ? "bg-teal-500 text-white" : state === "current" ? "bg-navy-800 text-white" : "bg-sunken text-muted"}`}>
                    {state === "done" ? <Check className="size-3.5" strokeWidth={3} /> : n}
                  </span>
                  <span className={`text-[13px] font-semibold ${state === "todo" ? "text-muted" : "text-ink"}`}>{label}</span>
                  <span className={`absolute inset-x-0 -bottom-px h-0.5 origin-left transition-transform duration-500 ease-out-expo rtl:origin-right ${state === "todo" ? "scale-x-0" : "scale-x-100"} ${state === "done" ? "bg-teal-500" : "bg-navy-800"}`} />
                </li>
              );
            })}
          </ol>

          <div className="p-5 md:p-7">
            <WarehouseFacts r={r} />
            <AnimatePresence mode="wait" initial={false}>
              {step === 1 ? (
                <motion.div key="s1" initial={{ opacity: 0, x: isAr ? 16 : -16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: isAr ? -16 : 16 }} transition={{ duration: 0.22, ease: EASE }} className="space-y-6">
                  <div className="grid gap-5 sm:grid-cols-2">
                    {r.warehouse ? <Field label={pick("المساحة التي تحتاجها (م²)", "Area you need (m²)")} error={!areaValid && touched.requestedArea ? pick("أدخل مساحة موجبة ضمن المتاح، مع احتساب وحدات التسعير الكاملة.", "Enter a positive area within availability, allowing for whole pricing units.") : undefined} hint={pick(`سعر الوحدة يغطي ${r.warehouse.areaPerUnit} م² في اليوم. تُقرّب المساحة إلى وحدة كاملة.`, `Each daily pricing unit covers ${r.warehouse.areaPerUnit} m². Area is rounded up to whole units.`)}>
                      <Input type="number" inputMode="decimal" min="1" step="any" max={r.warehouse.availableArea} value={d.requestedArea ?? ""} aria-invalid={!areaValid && touched.requestedArea || undefined} onChange={e => { const area = Number(e.target.value); setD(x => ({ ...x, requestedArea: e.target.value ? area : undefined, qty: areaQuantity(area, r.warehouse!) })); }} onBlur={() => setTouched(x => ({ ...x, requestedArea: true }))} />
                    </Field> : <Field label={qtyLabel} error={msg("qty")}>
                      <NumberStepper label={qtyLabel} value={d.qty} min={LIMITS.qty[0]} max={LIMITS.qty[1]} onChange={(v) => set("qty", v)} />
                    </Field>}
                    <Field label={pick("المدة بالأيام", "Duration (days)")} error={msg("days")}>
                      <NumberStepper label={pick("المدة", "duration")} value={d.days} min={LIMITS.days[0]} max={LIMITS.days[1]} onChange={(v) => set("days", v)} />
                    </Field>
                  </div>
                  <div className="-mt-3 flex flex-wrap gap-1.5">
                    {[1, 3, 7, 14].map((n) => (
                      <button key={n} type="button" onClick={() => set("days", n)} aria-pressed={d.days === n} className={`num h-8 rounded-full border px-3 text-xs font-semibold transition-colors ${d.days === n ? "border-navy-800 bg-navy-800 text-white" : "border-line text-muted hover:border-line-strong hover:text-ink"}`}>
                        {pick(`${n} ${n === 1 ? "يوم" : n < 11 ? "أيام" : "يوماً"}`, `${n} day${n === 1 ? "" : "s"}`)}
                      </button>
                    ))}
                  </div>

                  <Field label={pick("تاريخ البدء", "Start date")} error={msg("date")} hint={!errors.date && d.date ? `${inDays(d.date)}${d.days > 1 ? pick(` · حتى ${date(addDays(d.date, d.days - 1))}`, ` · until ${date(addDays(d.date, d.days - 1))}`) : ""}` : undefined}>
                    <Input type="date" min={today} value={d.date} onChange={(e) => set("date", e.target.value)} onBlur={() => setTouched((x) => ({ ...x, date: true }))} />
                  </Field>
                  <div className="-mt-3 flex flex-wrap gap-1.5">
                    {[
                      [1, pick("غداً", "Tomorrow")],
                      [3, pick("بعد 3 أيام", "In 3 days")],
                      [7, pick("بعد أسبوع", "In a week")],
                    ].map(([n, label]) => {
                      const v = addDays(today, n as number);
                      return (
                        <button key={v} type="button" onClick={() => set("date", v)} aria-pressed={d.date === v} className={`h-8 rounded-full border px-3 text-xs font-semibold transition-colors ${d.date === v ? "border-navy-800 bg-navy-800 text-white" : "border-line text-muted hover:border-line-strong hover:text-ink"}`}>
                          {label}
                        </button>
                      );
                    })}
                  </div>

                  <Field label={t("serviceLocation")} error={msg("location")} hint={pick("المدينة أو عنوان الموقع. مدينة المورد معبأة مسبقاً.", "City or site address. Pre-filled with the resource's city.")}>
                    <Input value={d.location} maxLength={LIMITS.location} onChange={(e) => set("location", e.target.value)} onBlur={() => setTouched((x) => ({ ...x, location: true }))} autoComplete="address-level2" />
                  </Field>
                  <Field label={pick("ملاحظات للمزود", "Notes for the provider")} optional hint={`${d.notes.length}/${LIMITS.notes}`} error={msg("notes")}>
                    <Textarea rows={3} value={d.notes} maxLength={LIMITS.notes} onChange={(e) => set("notes", e.target.value)} placeholder={pick("مثال: نقطة التحميل، أوقات العمل، متطلبات السلامة", "e.g. loading point, working hours, safety requirements")} />
                  </Field>
                  <div className="flex justify-end max-lg:hidden">{primary}</div>
                </motion.div>
              ) : (
                <motion.div key="s2" initial={{ opacity: 0, x: isAr ? 16 : -16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: isAr ? -16 : 16 }} transition={{ duration: 0.22, ease: EASE }} className="space-y-6">
                  <div className="rounded-2xl border border-line p-1 px-4">
                    <OrderSummary o={{ ...d, warehouseTotalArea: r.warehouse?.totalArea, resourceId: r.id, providerId: r.providerId, unitPrice: r.price, feeRate: settings.feeRate }} />
                  </div>
                  {d.notes && (
                    <div className="rounded-xl bg-canvas p-4 text-sm leading-relaxed text-ink-2">
                      <div className="mb-1 text-xs font-semibold text-subtle">{pick("ملاحظاتك", "Your notes")}</div>
                      {d.notes}
                    </div>
                  )}
                  <div>
                    <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line p-4 transition-colors hover:bg-canvas">
                      <input
                        type="checkbox"
                        checked={ack}
                        onChange={(e) => {
                          setAck(e.target.checked);
                          setAckError(false);
                        }}
                        aria-invalid={ackError || undefined}
                        aria-describedby={ackError ? "ack-err" : undefined}
                        className="mt-0.5 size-4 shrink-0 accent-teal-600"
                      />
                      <span className="text-sm leading-relaxed text-ink-2">{pick("أفهم أن هذا طلب تجريبي: لا حجز مؤكد ولا خصم مبالغ، والتوفر يؤكده المزود بعد الإرسال.", "I understand this is a demo request: no confirmed booking or charge, and availability is confirmed by the provider after sending.")}</span>
                    </label>
                    {ackError && (
                      <p id="ack-err" className="mt-1.5 text-xs font-medium text-danger-700">
                        {pick("أكّد هذه النقطة للمتابعة.", "Please confirm to continue.")}
                      </p>
                    )}
                  </div>
                  {serverError && <Notice tone="danger">{serverError}</Notice>}
                  <div className="flex justify-between gap-2 max-lg:hidden">
                    <Button variant="secondary" onClick={() => setStep(1)}>
                      <Back className="size-4" />
                      {pick("تعديل التفاصيل", "Edit details")}
                    </Button>
                    {primary}
                  </div>
                  <button type="button" onClick={() => setStep(1)} className="text-sm font-semibold text-navy-700 lg:hidden">
                    {pick("تعديل التفاصيل", "Edit details")}
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </Card>

        {/* ملخص حي — يتحدث مع كل تعديل */}
        <aside className="max-lg:hidden">
          <div className="sticky top-24 overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
            <CategoryTile type={r.type} seed={r.id} className="h-24" />
            <div className="p-5">
              <div className="font-bold text-ink">{L(r)}</div>
              <div className="text-xs text-muted">{L(p)}</div>
              <dl className="mt-5 space-y-2.5 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">{pick("سعر الوحدة", "Unit price")}</dt>
                  <dd className="num font-medium text-ink">{money(r.price)}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">{qtyLabel}</dt>
                  <dd className="num font-medium text-ink">× {Number.isFinite(d.qty) ? d.qty : "—"}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">{pick("الأيام", "Days")}</dt>
                  <dd className="num font-medium text-ink">× {Number.isFinite(d.days) ? d.days : "—"}</dd>
                </div>
              </dl>
              <div className="mt-4 flex items-baseline justify-between gap-3 border-t border-line pt-4">
                <span className="text-sm font-bold text-ink">{t("clientTotal")}</span>
                <motion.span key={total} initial={{ opacity: 0.4, y: -4 }} animate={{ opacity: 1, y: 0 }} className="num font-display text-2xl font-semibold text-navy-800">
                  {money(total)}
                </motion.span>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-muted">{pick("لا يُضاف شيء على هذا المبلغ. الدفع بعد قبول المزود فقط.", "Nothing is added to this amount. Payment only after the provider accepts.")}</p>
            </div>
          </div>
        </aside>
      </div>

      <div className="h-24 lg:hidden" aria-hidden />
      {/* بطاقة عائمة للجوال فوق شريط التبويبات: الإجمالي + الإجراء الأساسي في متناول الإبهام */}
      <div className="fixed inset-x-3 bottom-[calc(4.75rem+max(0.75rem,env(safe-area-inset-bottom)))] z-30 rounded-[22px] border border-line bg-surface/95 px-4 py-3 shadow-[0_10px_30px_rgb(14_42_87/0.14)] backdrop-blur-xl lg:hidden">
        <div className="mx-auto flex max-w-xl items-center gap-3">
          <div className="min-w-0 flex-1">
            <div className="text-[11px] text-muted">{t("clientTotal")}</div>
            <div className="num truncate font-display text-lg font-semibold text-navy-800">{money(total)}</div>
          </div>
          {primary}
        </div>
      </div>
    </>
  );
}

export default function RequestPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
      <RequestForm />
    </Suspense>
  );
}
