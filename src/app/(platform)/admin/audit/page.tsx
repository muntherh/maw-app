"use client";

import { History, Search } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Badge, Card, EmptyState, Input, Notice, PageHeader, Segmented } from "@/components/ui";
import { useLang } from "@/context/LanguageContext";
import { useStore } from "@/context/StoreContext";
import { ACTOR, activityHref, describe } from "@/data/activity";
import type { Role } from "@/lib/domain/types";

export default function AuditLog() {
  const s = useStore();
  const { L, pick, date, time } = useLang();
  const [actor, setActor] = useState<Role | "all">("all");
  const [q, setQ] = useState("");
  const term = q.trim().toLowerCase();
  const rows = s.events.filter((e) => (actor === "all" || e.actor === actor) && (!term || `${e.ref} ${e.type} ${L(describe(e))} ${e.note ?? ""}`.toLowerCase().includes(term)));

  return (
    <>
      <PageHeader title={pick("سجل النشاط", "Activity log")} sub={pick("كل عملية غيّرت البيانات: من قام بها، ومتى، وعلى أي عنصر.", "Every operation that changed data: who did it, when, and on what.")} />
      <Notice className="mb-5">{pick("في الإنتاج يكون هذا السجل جدولاً لا يُعدّل ولا يُحذف (audit_logs) ويُكتب من الخادم فقط.", "In production this is an append-only table (audit_logs) written by the server only.")}</Notice>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Segmented
          label={pick("المنفّذ", "Actor")}
          value={actor}
          onChange={setActor}
          options={[
            { value: "all", label: pick("الكل", "All"), count: s.events.length },
            { value: "client", label: L(ACTOR.client) },
            { value: "provider", label: L(ACTOR.provider) },
            { value: "admin", label: L(ACTOR.admin) },
          ]}
        />
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute top-1/2 start-3 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={pick("مرجع أو نوع حدث", "Reference or event")} aria-label={pick("بحث في السجل", "Search the log")} className="h-10 ps-9" />
        </div>
      </div>
      <Card className="p-0! md:p-0!">
        {rows.length ? (
          <ol className="divide-y divide-line">
            {rows.map((e) => (
              <li key={e.id} className="grid gap-2 px-5 py-3.5 sm:grid-cols-[150px_110px_minmax(0,1fr)_auto] sm:items-center">
                <span className="num text-xs text-muted">
                  {date(e.at, { day: "numeric", month: "short" })} · {time(e.at)}
                </span>
                <span>
                  <Badge tone={e.actor === "admin" ? "action" : e.actor === "provider" ? "progress" : "neutral"} dot={false}>
                    {L(ACTOR[e.actor])}
                  </Badge>
                </span>
                <span className="min-w-0 text-sm text-ink-2">
                  {L(describe(e))}
                  {e.note && <span className="text-muted"> — {e.note}</span>}
                </span>
                <Link href={activityHref(e, "admin")} className="num text-xs font-semibold text-navy-700 hover:text-teal-700" dir="ltr">
                  {e.type}
                </Link>
              </li>
            ))}
          </ol>
        ) : (
          <EmptyState icon={History} title={pick("لا أحداث مطابقة", "No matching events")} />
        )}
      </Card>
    </>
  );
}
