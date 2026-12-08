"use client";

import { ArrowLeft, ArrowRight, BellRing, CircleCheckBig, ClipboardList, Sparkles } from "lucide-react";
import Link from "next/link";
import { CATEGORIES, Mark, NodeGlyph } from "@/components/brand";
import { OrderItem, useClientFlows } from "@/components/platform/orders";
import { Button, ButtonLink, Card, EmptyState, SectionHeader } from "@/components/ui";
import { useLang } from "@/context/LanguageContext";
import { useStore } from "@/context/StoreContext";
import { activityHref, describe } from "@/data/activity";
import { landing } from "@/data/landing";
import { isVisible } from "@/lib/domain/rules";
import { isActive, needsAction, notificationsFor } from "@/lib/domain/selectors";

export default function Dashboard() {
  const s = useStore();
  const { L, pick, isAr, ago, t } = useLang();
  const flows = useClientFlows();
  const Arrow = isAr ? ArrowLeft : ArrowRight;
  const attention = needsAction(s, "client");
  const current = s.orders.filter((o) => isActive(o) && !attention.includes(o));
  const updates = notificationsFor(s, "client").slice(0, 5);
  const hour = new Date().getHours();
  const greet = hour < 12 ? pick("صباح الخير", "Good morning") : pick("مساء الخير", "Good evening");
  const name = s.session.name.split(" ")[0];

  return (
    <>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-sm font-medium text-muted">
            {greet}
            {name ? (isAr ? `، ${name}` : `, ${name}`) : ""}
          </div>
          <h1 className="type-title mt-1 text-ink">
            {attention.length
              ? pick(`لديك ${attention.length} ${attention.length === 1 ? "طلب يحتاج" : "طلبات تحتاج"} إجراءً منك`, `${attention.length} request${attention.length === 1 ? " needs" : "s need"} your action`)
              : pick("كل طلباتك تسير كما يجب", "Everything is on track")}
          </h1>
        </div>
        <ButtonLink href="/explore" variant="accent">
          {pick("طلب مورد جديد", "New request")}
          <Arrow className="size-4" />
        </ButtonLink>
      </div>

      <Link
        href="/assistant"
        className="group relative mb-6 flex items-center gap-4 overflow-hidden rounded-3xl bg-navy-800 p-5 text-white shadow-[0_14px_34px_-18px_rgb(14_42_87/0.7)] transition-transform active:scale-[0.99] sm:p-6"
      >
        <span className="absolute inset-0 bg-[radial-gradient(520px_200px_at_0%_100%,rgb(78_158_152/0.45),transparent)]" aria-hidden />
        <span className="relative grid size-12 shrink-0 place-items-center rounded-2xl bg-white/10">
          <Mark tone="light" size={28} />
        </span>
        <span className="relative min-w-0 flex-1">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-300">
            <Sparkles className="size-3.5" aria-hidden />
            {pick("جديد · المساعد الذكي", "New · Smart assistant")}
          </span>
          <span className="mt-1 block font-display text-lg font-semibold leading-snug">{pick("احكِ لي احتياجك، وأجهز لك الخطة والأسعار", "Tell me what you need — I'll build the plan and prices")}</span>
          <span className="mt-1 block text-[13px] text-white/70">{pick("عمالة ونقل وتخزين في خطة وحدة، بتقرير كامل وروابط مباشرة.", "Staff, transport and storage in one plan, with a full report and direct links.")}</span>
        </span>
        <Arrow className="relative size-5 shrink-0 text-white/70 transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" aria-hidden />
      </Link>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          <Card>
            <SectionHeader title={pick("يحتاج انتباهك", "Needs your attention")} sub={pick("الدفع بعد قبول المزود، والتقييم بعد الإتمام.", "Payment after the provider accepts; a review once it's completed.")} />
            {attention.length ? (
              <div className="divide-y divide-line">
                {attention.map((o) => (
                  <OrderItem
                    key={o.id}
                    o={o}
                    actions={
                      o.status === "awaiting_payment" ? (
                        <Button size="sm" variant="accent" onClick={() => flows.pay(o.id)}>
                          {pick("دفع تجريبي", "Pay (demo)")}
                        </Button>
                      ) : (
                        <Button size="sm" onClick={() => flows.rate(o.id)}>
                          {pick("قيّم الخدمة", "Rate service")}
                        </Button>
                      )
                    }
                  />
                ))}
              </div>
            ) : (
              <EmptyState compact icon={CircleCheckBig} title={pick("لا شيء ينتظرك الآن", "Nothing is waiting on you")} body={pick("سنخبرك هنا حين يقبل مزود طلبك أو يكتمل.", "You'll see it here when a provider accepts or completes a request.")} />
            )}
          </Card>

          <Card>
            <SectionHeader
              title={pick("طلبات جارية", "In progress")}
              action={
                <ButtonLink href="/orders" variant="ghost" size="sm">
                  {pick("كل الطلبات", "All requests")}
                </ButtonLink>
              }
            />
            {current.length ? (
              <div className="divide-y divide-line">
                {current.map((o) => (
                  <OrderItem key={o.id} o={o} />
                ))}
              </div>
            ) : (
              <EmptyState compact icon={ClipboardList} title={pick("لا توجد طلبات جارية", "No requests in progress")} action={<ButtonLink href="/explore" variant="secondary" size="sm">{pick("تصفّح الموارد", "Browse resources")}</ButtonLink>} />
            )}
          </Card>
        </div>

        <aside className="space-y-6">
          <Card>
            <SectionHeader title={pick("ابدأ طلباً", "Start a request")} />
            <ul className="space-y-2">
              {CATEGORIES.map(({ type, icon: Icon }) => {
                const count = s.resources.filter((r) => r.type === type && isVisible(r, s.providers.find((p) => p.id === r.providerId))).length;
                return (
                  <li key={type}>
                    <Link href={`/explore?type=${type}`} className="group flex items-center gap-3.5 rounded-xl border border-line p-3 transition-colors hover:border-teal-500/40 hover:bg-teal-50/40">
                      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-navy-800 text-white">
                        <Icon className="size-[18px]" strokeWidth={1.75} aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2 text-sm font-bold text-ink">
                          <NodeGlyph type={type} size={8} className="text-teal-500" />
                          {L(landing.services.items[type].name)}
                        </span>
                        <span className="num mt-0.5 block text-xs text-muted">{pick(`${count} موارد منشورة`, `${count} published`)}</span>
                      </span>
                      <Arrow className="size-4 text-subtle transition-transform group-hover:translate-x-0.5 group-hover:text-teal-600 rtl:group-hover:-translate-x-0.5" aria-hidden />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Card>

          <Card>
            <SectionHeader title={pick("آخر التحديثات", "Recent updates")} />
            {updates.length ? (
              <ul className="space-y-1">
                {updates.map((e) => (
                  <li key={e.id}>
                    <Link href={activityHref(e, "client")} className="-mx-2 flex gap-3 rounded-xl p-2 transition-colors hover:bg-canvas">
                      <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-teal-500" aria-hidden />
                      <span className="min-w-0">
                        <span className="block text-[13px] leading-snug text-ink-2">{L(describe(e))}</span>
                        <span className="mt-0.5 block text-xs text-muted">{ago(e.at)}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState compact icon={BellRing} title={pick("لا تحديثات بعد", "No updates yet")} />
            )}
            <p className="mt-4 text-xs text-subtle">{t("demoDisclaimer")}</p>
          </Card>
        </aside>
      </div>
      {flows.node}
    </>
  );
}
