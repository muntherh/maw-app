"use client";

import { ClipboardList, Search } from "lucide-react";
import { useState } from "react";
import { OrderItem, useClientFlows } from "@/components/platform/orders";
import { Button, ButtonLink, Card, EmptyState, Input, PageHeader, Segmented } from "@/components/ui";
import { useLang } from "@/context/LanguageContext";
import { useLookups, useStore } from "@/context/StoreContext";
import { CLOSED_STATUSES } from "@/lib/domain/rules";
import { needsAction } from "@/lib/domain/selectors";
import type { Order } from "@/lib/domain/types";

type Filter = "attention" | "active" | "closed" | "all";

export default function OrdersPage() {
  const s = useStore();
  const { L, pick } = useLang();
  const { resource } = useLookups();
  const flows = useClientFlows();
  const attention = needsAction(s, "client");
  const [f, setF] = useState<Filter>(attention.length ? "attention" : "all");
  const [q, setQ] = useState("");

  const groups: Record<Filter, (o: Order) => boolean> = {
    attention: (o) => attention.includes(o),
    active: (o) => ["pending_provider", "awaiting_payment", "in_progress", "refund_pending"].includes(o.status),
    closed: (o) => CLOSED_STATUSES.includes(o.status),
    all: () => true,
  };
  const term = q.trim().toLowerCase();
  const list = s.orders.filter((o) => groups[f](o) && (!term || `${o.id} ${L(resource(o.resourceId))}`.toLowerCase().includes(term)));

  return (
    <>
      <PageHeader
        title={pick("طلباتي", "My requests")}
        sub={pick("كل طلباتك وحالاتها في مكان واحد.", "All your requests and their status in one place.")}
        actions={
          <ButtonLink href="/explore" variant="accent">
            {pick("طلب جديد", "New request")}
          </ButtonLink>
        }
      />
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Segmented
          label={pick("تصفية الطلبات", "Filter requests")}
          value={f}
          onChange={setF}
          options={[
            { value: "attention", label: pick("تحتاج إجراء", "Needs action"), count: attention.length },
            { value: "active", label: pick("جارية", "Active"), count: s.orders.filter(groups.active).length },
            { value: "closed", label: pick("مغلقة", "Closed"), count: s.orders.filter(groups.closed).length },
            { value: "all", label: pick("الكل", "All"), count: s.orders.length },
          ]}
        />
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute top-1/2 start-3 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={pick("رقم الطلب أو المورد", "Reference or resource")} aria-label={pick("بحث في الطلبات", "Search requests")} className="h-10 ps-9" />
        </div>
      </div>
      <Card>
        {list.length ? (
          <div className="divide-y divide-line">
            {list.map((o) => (
              <OrderItem
                key={o.id}
                o={o}
                actions={
                  o.status === "awaiting_payment" ? (
                    <Button size="sm" variant="accent" onClick={() => flows.pay(o.id)}>
                      {pick("دفع تجريبي", "Pay (demo)")}
                    </Button>
                  ) : o.status === "completed" && !o.review ? (
                    <Button size="sm" onClick={() => flows.rate(o.id)}>
                      {pick("قيّم", "Rate")}
                    </Button>
                  ) : null
                }
              />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={ClipboardList}
            title={f === "attention" ? pick("لا شيء يحتاج إجراءً منك", "Nothing needs your action") : pick("لا توجد طلبات هنا", "No requests here")}
            body={term ? pick("جرّب كلمة بحث أخرى.", "Try a different search.") : undefined}
            action={<ButtonLink href="/explore" variant="secondary" size="sm">{pick("تصفّح الموارد", "Browse resources")}</ButtonLink>}
          />
        )}
      </Card>
      {flows.node}
    </>
  );
}
