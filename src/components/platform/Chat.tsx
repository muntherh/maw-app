"use client";

import { Send } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card, Empty, Input, PageHeader } from "@/components/ui";
import { actions, useLookups, useStore } from "@/context/StoreContext";
import { useLang } from "@/context/LanguageContext";
import type { DictKey } from "@/data/i18n";

// صفحة المحادثات: قائمة الطلبات + المحادثة المختارة
export default function Chat({ orderId }: { orderId?: string }) {
  const { orders, messages, session } = useStore();
  const { resource } = useLookups();
  const { t, L, pick } = useLang();
  const [text, setText] = useState("");
  const scroller = useRef<HTMLDivElement>(null);

  // المزود يرى محادثات طلباته فقط
  const list = session.role === "provider" ? orders.filter((o) => o.providerId === session.providerId) : orders;
  const active = list.find((o) => o.id === orderId);
  const msgs = active ? (messages[active.id] ?? []) : [];
  const me = session.role === "requester" ? "client" : session.role;

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight });
  }, [msgs.length]);

  function send() {
    const v = text.trim();
    if (!v || !active) return;
    actions.sendMessage(active.id, me, v);
    setText("");
  }

  return (
    <>
      <PageHeader title={t("conversations")} sub={t("demoDisclaimer")} />
      <div className="grid gap-5 lg:grid-cols-[300px_1fr]">
        <Card className="p-2! md:p-2!">
          {list.length ? (
            list.map((o) => (
              <Link
                key={o.id}
                href={`/messages/${o.id}`}
                className={`block rounded-xl px-3.5 py-3 transition-colors ${o.id === active?.id ? "bg-navy-800 text-white" : "hover:bg-canvas"}`}
              >
                <div className="text-sm font-bold tabular-nums" dir="ltr">
                  {o.id}
                </div>
                <div className={`truncate text-xs ${o.id === active?.id ? "text-white/65" : "text-muted"}`}>{L(resource(o.resourceId))}</div>
              </Link>
            ))
          ) : (
            <Empty>{t("noOrders")}</Empty>
          )}
        </Card>

        <Card className="flex min-h-[460px] flex-col p-0! md:p-0!">
          {!active ? (
            <div className="grid flex-1 place-items-center">
              <Empty>{t("selectOrder")}</Empty>
            </div>
          ) : (
            <>
              <div className="border-b border-line px-5 py-4">
                <div className="font-bold text-ink">{L(resource(active.resourceId))}</div>
                <div className="text-xs text-muted tabular-nums" dir="ltr">
                  {active.id}
                </div>
              </div>
              <div ref={scroller} className="flex-1 space-y-3 overflow-y-auto bg-canvas/50 px-5 py-5" style={{ maxHeight: 420 }}>
                {msgs.length ? (
                  msgs.map((m, i) => {
                    const mine = m.from === me;
                    return (
                      <div key={i} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                        <div className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${mine ? "rounded-ee-md bg-navy-800 text-white" : "rounded-es-md border border-line bg-white text-ink"}`}>
                          {m.text}
                          <div className={`mt-1 text-[10.5px] ${mine ? "text-white/55" : "text-muted"}`}>
                            {mine ? t("account") : t(m.from as DictKey)} · {m.at}
                          </div>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <Empty>{pick("ابدأ المحادثة التجريبية", "Start demo conversation")}</Empty>
                )}
              </div>
              <form
                className="flex gap-2 border-t border-line p-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  send();
                }}
              >
                <Input value={text} onChange={(e) => setText(e.target.value)} maxLength={300} placeholder={t("message")} />
                <Button type="submit" variant="accent" aria-label={t("send")}>
                  <Send className="size-4 rtl:-scale-x-100" />
                </Button>
              </form>
            </>
          )}
        </Card>
      </div>
    </>
  );
}
