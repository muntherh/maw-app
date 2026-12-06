"use client";

import { ArrowLeft, ArrowRight, CircleCheck, Hourglass, Lock, MessagesSquare, SearchX } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { ChatThread } from "@/components/platform/Chat";
import { OrderSummary, OrderTimeline, useClientFlows, useProviderFlows } from "@/components/platform/orders";
import { Button, ButtonLink, Card, EmptyState, SectionHeader, StatusBadge } from "@/components/ui";
import { useLang } from "@/context/LanguageContext";
import { api, useLookups, useStore } from "@/context/StoreContext";
import { can } from "@/lib/domain/rules";
import type { Order } from "@/lib/domain/types";
import { chatHref, orderHref } from "@/lib/routes";

/** لوحة «الخطوة التالية»: ماذا ينتظر من؟ وما الإجراء المتاح لهذا الدور الآن؟ */
function NextStep({ o }: { o: Order }) {
  const { session } = useStore();
  const { pick } = useLang();
  const router = useRouter();
  const client = useClientFlows();
  const provider = useProviderFlows();
  const role = session.role;

  let title: string;
  let body: string;
  let tone: "action" | "wait" | "done" | "closed" = "wait";
  let actions: ReactNode = null;

  const demoSwitch = (to: "provider" | "client", label: string) => (
    <Button
      variant="secondary"
      size="sm"
      onClick={() => {
        if (to === "provider") api.selectProvider(o.providerId);
        api.switchWorkspace(to);
        router.push(orderHref(o.id));
      }}
    >
      {label}
    </Button>
  );

  switch (o.status) {
    case "pending_provider":
      if (role === "provider") {
        tone = "action";
        title = pick("طلب جديد ينتظر ردك", "A new request is waiting for you");
        body = pick("اقبل الطلب ليتمكن العميل من الدفع، أو اعتذر مع ذكر السبب.", "Accept so the customer can pay, or decline with a reason.");
        actions = (
          <>
            <Button variant="accent" size="sm" loading={provider.busy("accept:" + o.id)} onClick={() => provider.accept(o)}>
              {pick("قبول الطلب", "Accept")}
            </Button>
            <Button variant="dangerSoft" size="sm" loading={provider.busy("reject:" + o.id)} onClick={() => provider.reject(o)}>
              {pick("اعتذار", "Decline")}
            </Button>
          </>
        );
      } else {
        title = pick("بانتظار رد المزود", "Waiting for the provider");
        body = pick("يراجع المزود طلبك الآن. لا يلزمك فعل شيء — سيصلك إشعار عند الرد.", "The provider is reviewing your request. Nothing to do — you'll be notified.");
        if (role === "client") actions = demoSwitch("provider", pick("تجربة رد المزود (تجريبي)", "Act as the provider (demo)"));
      }
      break;
    case "awaiting_payment":
      if (role === "client") {
        tone = "action";
        title = pick("قبل المزود طلبك", "The provider accepted");
        body = pick("سجّل الدفع (تجريبياً) ليبدأ التنفيذ. لا يُخصم أي مبلغ حقيقي.", "Record the payment (demo) to start the service. Nothing is actually charged.");
        actions = (
          <Button variant="accent" size="sm" onClick={() => client.pay(o.id)}>
            {pick("دفع تجريبي", "Pay (demo)")}
          </Button>
        );
      } else {
        title = pick("بانتظار دفع العميل", "Waiting for customer payment");
        body = pick("قُبل الطلب. يبدأ التنفيذ بعد تسجيل العميل للدفع.", "Accepted. The service starts once the customer records payment.");
        if (role === "provider") actions = demoSwitch("client", pick("تجربة دور العميل (تجريبي)", "Act as the customer (demo)"));
      }
      break;
    case "in_progress":
      if (role === "provider") {
        tone = "action";
        title = pick("الخدمة قيد التنفيذ", "Service in progress");
        body = pick("عند انتهاء الخدمة، أكّد الإتمام ليُطلب من العميل التقييم.", "When the work is done, mark it completed so the customer can review.");
        actions = (
          <Button size="sm" loading={provider.busy("complete:" + o.id)} onClick={() => provider.complete(o)}>
            {pick("تأكيد الإتمام", "Mark completed")}
          </Button>
        );
      } else {
        title = pick("الخدمة قيد التنفيذ", "Service in progress");
        body = pick("تواصل مع المزود من المحادثة أدناه لأي تفاصيل تنفيذ.", "Use the conversation below for any delivery details.");
      }
      break;
    case "completed":
      tone = "done";
      if (role === "client" && can(o, "rate", "client")) {
        tone = "action";
        title = pick("اكتملت الخدمة — كيف كانت؟", "Completed — how did it go?");
        body = pick("تقييمك يساعد غيرك في الاختيار ويظهر للمزود.", "Your review helps others choose and is shown to the provider.");
        actions = (
          <Button size="sm" onClick={() => client.rate(o.id)}>
            {pick("قيّم الخدمة", "Rate service")}
          </Button>
        );
      } else {
        title = pick("اكتمل الطلب", "Request completed");
        body = o.review ? pick(`تقييم العميل: ${o.review} من 5`, `Customer rating: ${o.review} of 5`) : pick("بانتظار تقييم العميل.", "Awaiting the customer's review.");
      }
      break;
    case "refund_pending":
      title = pick("طلب استرداد قيد المراجعة", "Refund under review");
      body = pick("تراجع إدارة المنصة طلب الاسترداد. الاسترداد تجريبي ولا تُعاد مبالغ حقيقية.", "The platform team is reviewing the refund. Refunds are demo-only — no real money moves.");
      if (role === "admin")
        actions = (
          <ButtonLink href="/admin/disputes" size="sm">
            {pick("فتح قائمة النزاعات", "Open dispute queue")}
          </ButtonLink>
        );
      break;
    default:
      tone = "closed";
      title = pick("الطلب مغلق", "Request closed");
      body = pick("لا إجراءات متاحة على هذا الطلب. السجل الكامل في الخط الزمني.", "No actions are available. The full record is in the timeline.");
  }

  const ring = { action: "border-teal-500/40 bg-teal-50/60", wait: "border-line bg-surface", done: "border-success-600/20 bg-success-50/60", closed: "border-line bg-sunken/60" }[tone];
  const badge = tone === "action" ? "bg-teal-600 text-white" : tone === "done" ? "bg-success-600 text-white" : "bg-navy-50 text-navy-700";
  return (
    <div className={`mb-6 flex flex-wrap items-center gap-4 rounded-2xl border p-5 shadow-card ${ring}`}>
      <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${badge}`}>{tone === "closed" ? <Lock className="size-5" /> : tone === "done" ? <CircleCheck className="size-5" /> : <Hourglass className="size-5" />}</span>
      <div className="min-w-0 flex-1">
        <div className="font-bold text-ink">{title}</div>
        <p className="mt-0.5 text-sm leading-relaxed text-muted">{body}</p>
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      {client.node}
    </div>
  );
}

export default function OrderPage() {
  return (
    <Suspense>
      <OrderView />
    </Suspense>
  );
}

function OrderView() {
  const id = useSearchParams().get("id") ?? "";
  const s = useStore();
  const { order, resource } = useLookups();
  const { L, isAr, pick, date } = useLang();
  const flows = useClientFlows();
  const o = order(id);
  const role = s.session.role;
  const Back = isAr ? ArrowRight : ArrowLeft;
  const back = role === "provider" ? "/provider/orders" : role === "admin" ? "/admin/orders" : "/orders";
  // المزود يرى طلبات موارده فقط — نفس قاعدة أمان الصفوف المستقبلية
  const allowed = o && (role !== "provider" || o.providerId === s.session.providerId);

  if (!o || !allowed)
    return (
      <Card>
        <EmptyState
          icon={SearchX}
          title={pick("الطلب غير متاح لهذا الحساب", "This request isn't available to this account")}
          body={pick("ربما يخص مزوداً آخر، أو أُعيد ضبط البيانات التجريبية.", "It may belong to another provider, or the demo data was reset.")}
          action={<ButtonLink href={back} variant="secondary">{pick("كل الطلبات", "All requests")}</ButtonLink>}
        />
      </Card>
    );

  const r = resource(o.resourceId);
  const canCancel = role === "client" && can(o, "cancel", "client");

  return (
    <>
      <Link href={back} className="mb-5 max-lg:hidden inline-flex items-center gap-1.5 rounded-lg text-sm font-medium text-muted hover:text-ink">
        <Back className="size-4" />
        {pick("كل الطلبات", "All requests")}
      </Link>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="num text-sm font-semibold text-muted" dir="ltr">
            {o.id}
          </div>
          <h1 className="type-title mt-1 text-ink">{L(r)}</h1>
          <div className="mt-1.5 text-sm text-muted">
            {pick("أُنشئ في", "Created")} {date(o.created)}
          </div>
        </div>
        <StatusBadge status={o.status} className="h-7 px-3 text-[13px]" />
      </div>

      <NextStep o={o} />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-6">
          <Card>
            <SectionHeader title={pick("تفاصيل الطلب", "Request details")} />
            <OrderSummary o={o} withSettlement={role !== "client"} />
            {o.notes && (
              <div className="mt-4 rounded-xl bg-canvas p-4 text-sm leading-relaxed text-ink-2">
                <div className="mb-1 text-xs font-semibold text-subtle">{pick("ملاحظات العميل", "Customer notes")}</div>
                {o.notes}
              </div>
            )}
            {role === "client" && (
              <div className="mt-6 flex flex-wrap gap-2 border-t border-line pt-5">
                {canCancel && (
                  <Button size="sm" variant="dangerSoft" loading={flows.busy("cancel:" + o.id)} onClick={() => flows.cancel(o)}>
                    {o.paid ? pick("إلغاء وطلب استرداد", "Cancel & request refund") : pick("إلغاء الطلب", "Cancel request")}
                  </Button>
                )}
                <Button size="sm" variant="ghost" onClick={() => flows.complain(o)}>
                  {pick("الإبلاغ عن مشكلة", "Report a problem")}
                </Button>
              </div>
            )}
          </Card>

          <Card>
            <SectionHeader
              title={
                <span className="flex items-center gap-2">
                  <MessagesSquare className="size-4 text-teal-600" aria-hidden />
                  {pick("المحادثة", "Conversation")}
                </span>
              }
              action={
                <ButtonLink href={chatHref(o.id)} variant="ghost" size="sm">
                  {pick("فتح بالكامل", "Open full view")}
                </ButtonLink>
              }
            />
            <ChatThread orderId={o.id} compact />
          </Card>
        </div>

        <Card className="self-start">
          <SectionHeader title={pick("تتبّع الطلب", "Tracking")} sub={pick("كل تغيير في الحالة مع وقته ومن قام به.", "Every status change, when and by whom.")} />
          <OrderTimeline o={o} />
        </Card>
      </div>
      {flows.node}
    </>
  );
}
