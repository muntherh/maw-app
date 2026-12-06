"use client";

import { ArrowLeft, ArrowRight, MessagesSquare, Search, Send } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CATEGORY_ICON } from "@/components/brand";
import { Button, EmptyState, Input, PageHeader, StatusBadge } from "@/components/ui";
import { useLang } from "@/context/LanguageContext";
import { api, useLookups, useStore } from "@/context/StoreContext";
import { ACTOR } from "@/data/activity";
import { useCommand } from "@/hooks/useCommand";
import { lastMessage, visibleOrders } from "@/lib/domain/selectors";
import { chatHref, orderHref } from "@/lib/routes";

/** محادثة طلب واحد: الرسائل + خانة الإرسال. compact لعرضها داخل صفحة الطلب */
export function ChatThread({ orderId, compact }: { orderId: string; compact?: boolean }) {
  const s = useStore();
  const { L, pick, time, date } = useLang();
  const { provider, order } = useLookups();
  const { run, busy } = useCommand();
  const [text, setText] = useState("");
  const scroller = useRef<HTMLDivElement>(null);
  const o = order(orderId);
  const msgs = s.messages[orderId] ?? [];
  const me = s.session.role;
  const shown = compact ? msgs.slice(-4) : msgs;

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
  }, [msgs.length]);

  async function send() {
    const v = text.trim();
    if (!v) return;
    const r = await run("send", () => api.sendMessage(orderId, v));
    if (r.ok) setText("");
  }

  const who = (from: typeof me) => (from === "provider" ? L(provider(o?.providerId)) : L(ACTOR[from]));
  let lastDay = "";

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div ref={scroller} className={`scroll-quiet min-h-0 flex-1 space-y-2.5 overflow-y-auto ${compact ? "max-h-72 py-1" : "bg-canvas/60 px-4 py-5 md:px-6"}`} aria-live="polite">
        {compact && msgs.length > shown.length && (
          <Link href={chatHref(orderId)} className="block pb-1 text-center text-xs font-semibold text-navy-700 hover:text-teal-700">
            {pick(`عرض ${msgs.length - shown.length} رسائل أقدم`, `Show ${msgs.length - shown.length} earlier messages`)}
          </Link>
        )}
        {shown.length ? (
          shown.map((m, i) => {
            const mine = m.from === me;
            const day = Number.isNaN(Date.parse(m.at)) ? "" : date(m.at, { day: "numeric", month: "long" });
            const showDay = !compact && day && day !== lastDay;
            lastDay = day || lastDay;
            return (
              <div key={i}>
                {showDay && <div className="py-2 text-center text-[11px] font-semibold text-subtle">{day}</div>}
                <div className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-[0_1px_2px_rgb(16_24_39/0.05)] ${mine ? "rounded-ee-md bg-navy-800 text-white" : "rounded-es-md border border-line bg-surface text-ink"}`}>
                    {!mine && <div className="mb-0.5 text-[11px] font-semibold text-teal-700">{who(m.from)}</div>}
                    <p className="break-words whitespace-pre-wrap">{m.text}</p>
                    <div className={`num mt-1 text-end text-[10.5px] ${mine ? "text-white/55" : "text-subtle"}`}>{time(m.at)}</div>
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="py-8 text-center text-sm text-muted">{pick("لا رسائل بعد — ابدأ المحادثة مع الطرف الآخر.", "No messages yet — start the conversation.")}</div>
        )}
      </div>
      <form
        className={`flex items-end gap-2 ${compact ? "mt-3" : "border-t border-line bg-surface p-3"}`}
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <label className="sr-only" htmlFor={`msg-${orderId}`}>
          {pick("رسالتك", "Your message")}
        </label>
        <Input id={`msg-${orderId}`} value={text} onChange={(e) => setText(e.target.value)} maxLength={500} placeholder={pick("اكتب رسالة…", "Write a message…")} autoComplete="off" />
        <Button type="submit" variant="accent" size="icon" loading={busy("send")} disabled={!text.trim()} aria-label={pick("إرسال", "Send")}>
          <Send className="size-4 rtl:-scale-x-100" />
        </Button>
      </form>
    </div>
  );
}

/** صفحة المحادثات: قائمة الطلبات + المحادثة المختارة. على الجوال: القائمة ثم المحادثة بملء الشاشة */
export default function MessagesView({ orderId }: { orderId?: string }) {
  const s = useStore();
  const { resource } = useLookups();
  const { L, pick, ago, isAr } = useLang();
  const [q, setQ] = useState("");
  const list = visibleOrders(s)
    .filter((o) => `${o.id} ${L(resource(o.resourceId))}`.toLowerCase().includes(q.trim().toLowerCase()))
    .sort((a, b) => (Date.parse(lastMessage(s, b.id)?.at ?? "") || 0) - (Date.parse(lastMessage(s, a.id)?.at ?? "") || 0));
  const active = visibleOrders(s).find((o) => o.id === orderId);
  const Back = isAr ? ArrowRight : ArrowLeft;

  return (
    <>
      <div className={active ? "max-lg:hidden" : ""}>
        <PageHeader title={pick("المحادثات", "Messages")} sub={pick("كل محادثة مرتبطة بطلب. الرسائل تجريبية وتبقى في هذا المتصفح.", "Every conversation belongs to a request. Messages are demo-only and stay in this browser.")} />
      </div>
      <div className="grid overflow-hidden rounded-2xl border border-line bg-surface shadow-card lg:h-[calc(100dvh-15rem)] lg:min-h-[520px] lg:grid-cols-[320px_minmax(0,1fr)]">
        <div className={`flex min-h-0 flex-col border-line lg:border-e ${active ? "max-lg:hidden" : ""}`}>
          <div className="border-b border-line p-3">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 start-3 size-4 -translate-y-1/2 text-muted" aria-hidden />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={pick("بحث برقم الطلب أو المورد", "Search by reference or resource")} aria-label={pick("بحث في المحادثات", "Search conversations")} className="h-10 ps-9" />
            </div>
          </div>
          <ul className="scroll-quiet min-h-0 flex-1 overflow-y-auto p-2">
            {list.length ? (
              list.map((o) => {
                const r = resource(o.resourceId);
                const m = lastMessage(s, o.id);
                const Icon = r ? CATEGORY_ICON[r.type] : MessagesSquare;
                const on = o.id === active?.id;
                return (
                  <li key={o.id}>
                    <Link href={chatHref(o.id)} aria-current={on ? "true" : undefined} className={`flex gap-3 rounded-xl px-3 py-3 transition-colors ${on ? "bg-navy-50" : "hover:bg-canvas"}`}>
                      <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${on ? "bg-navy-800 text-white" : "bg-sunken text-muted"}`}>
                        <Icon className="size-[18px]" strokeWidth={1.75} aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline justify-between gap-2">
                          <span className="truncate text-sm font-bold text-ink">{L(r)}</span>
                          {m && <span className="shrink-0 text-[11px] text-subtle">{ago(m.at)}</span>}
                        </span>
                        <span className="num block text-[11px] text-muted" dir="ltr">
                          {o.id}
                        </span>
                        <span className="mt-0.5 block truncate text-xs text-muted">{m ? m.text : pick("لا رسائل بعد", "No messages yet")}</span>
                      </span>
                    </Link>
                  </li>
                );
              })
            ) : (
              <EmptyState compact icon={MessagesSquare} title={pick("لا محادثات", "No conversations")} body={pick("تبدأ المحادثة تلقائياً مع كل طلب.", "A conversation starts with every request.")} />
            )}
          </ul>
        </div>

        <div className={`flex min-h-[70dvh] flex-col lg:min-h-0 ${active ? "" : "max-lg:hidden"}`}>
          {active ? (
            <>
              <div className="flex items-center gap-3 border-b border-line px-4 py-3 md:px-6">
                <Link href="/messages" className="grid size-9 place-items-center rounded-xl text-muted hover:bg-sunken lg:hidden" aria-label={pick("كل المحادثات", "All conversations")}>
                  <Back className="size-4" />
                </Link>
                <div className="min-w-0 flex-1">
                  <Link href={orderHref(active.id)} className="block truncate font-bold text-ink hover:text-navy-700">
                    {L(resource(active.resourceId))}
                  </Link>
                  <div className="num text-xs text-muted" dir="ltr">
                    {active.id}
                  </div>
                </div>
                <StatusBadge status={active.status} />
              </div>
              <ChatThread orderId={active.id} />
            </>
          ) : (
            <div className="grid flex-1 place-items-center">
              <EmptyState icon={MessagesSquare} title={pick("اختر محادثة", "Choose a conversation")} body={pick("اختر طلباً من القائمة لعرض رسائله.", "Pick a request from the list to see its messages.")} />
            </div>
          )}
        </div>
      </div>
    </>
  );
}
