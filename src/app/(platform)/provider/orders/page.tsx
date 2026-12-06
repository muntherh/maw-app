"use client";

import { Inbox } from "lucide-react";
import { useState } from "react";
import { CATEGORY_ICON } from "@/components/brand";
import { ChatThread } from "@/components/platform/Chat";
import { OrderSummary, OrderTimeline, useProviderFlows } from "@/components/platform/orders";
import { useCurrentProvider, VerificationBanner } from "@/components/platform/provider";
import { Button, ButtonLink, DataTable, Drawer, EmptyState, PageHeader, Segmented, StatusBadge, type Column } from "@/components/ui";
import { useLang } from "@/context/LanguageContext";
import { useLookups } from "@/context/StoreContext";
import { orderNet } from "@/lib/domain/rules";
import type { Order } from "@/lib/domain/types";
import { orderHref } from "@/lib/routes";

type Tab = "new" | "payment" | "progress" | "completed" | "closed" | "all";

const IN: Record<Tab, (o: Order) => boolean> = {
  new: (o) => o.status === "pending_provider",
  payment: (o) => o.status === "awaiting_payment",
  progress: (o) => o.status === "in_progress",
  completed: (o) => o.status === "completed",
  closed: (o) => ["rejected", "cancelled", "refunded", "refund_pending"].includes(o.status),
  all: () => true,
};

export default function ProviderOrders() {
  const { orders } = useCurrentProvider();
  const { resource } = useLookups();
  const { L, pick, money, date } = useLang();
  const flows = useProviderFlows();
  const [tab, setTab] = useState<Tab>(orders.some(IN.new) ? "new" : "all");
  const [openId, setOpenId] = useState<string | null>(null);
  const open = orders.find((o) => o.id === openId);
  const rows = orders.filter(IN[tab]);

  const actions = (o: Order) =>
    o.status === "pending_provider" ? (
      <>
        <Button size="xs" variant="accent" loading={flows.busy("accept:" + o.id)} onClick={() => flows.accept(o)}>
          {pick("قبول", "Accept")}
        </Button>
        <Button size="xs" variant="dangerSoft" loading={flows.busy("reject:" + o.id)} onClick={() => flows.reject(o)}>
          {pick("اعتذار", "Decline")}
        </Button>
      </>
    ) : o.status === "in_progress" ? (
      <Button size="xs" loading={flows.busy("complete:" + o.id)} onClick={() => flows.complete(o)}>
        {pick("تأكيد الإتمام", "Mark completed")}
      </Button>
    ) : null;

  const columns: Column<Order>[] = [
    {
      key: "req",
      header: pick("الطلب", "Request"),
      mobile: "primary",
      cell: (o) => {
        const r = resource(o.resourceId);
        const Icon = r ? CATEGORY_ICON[r.type] : Inbox;
        return (
          <span className="flex items-center gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-navy-50 text-navy-700 max-md:hidden">
              <Icon className="size-4" aria-hidden />
            </span>
            <span className="min-w-0">
              <span className="block font-semibold text-ink">{L(r)}</span>
              <span className="num block text-xs font-normal text-muted" dir="ltr">
                {o.id}
              </span>
            </span>
          </span>
        );
      },
    },
    { key: "date", header: pick("البدء", "Start"), mobile: "meta", cell: (o) => <span className="num">{date(o.date, { day: "numeric", month: "short" })}</span> },
    { key: "qty", header: pick("الكمية × الأيام", "Qty × days"), mobile: "meta", cell: (o) => <span className="num">{o.qty} × {o.days}</span> },
    { key: "net", header: pick("صافيك", "Your net"), mobile: "meta", align: "end", cell: (o) => <span className="num font-semibold text-ink">{money(orderNet(o))}</span> },
    { key: "status", header: pick("الحالة", "Status"), mobile: "aside", cell: (o) => <StatusBadge status={o.status} /> },
    { key: "actions", header: <span className="sr-only">{pick("إجراءات", "Actions")}</span>, mobile: "end", align: "end", cell: (o) => <span className="inline-flex flex-wrap justify-end gap-1.5">{actions(o)}</span> },
  ];

  const count = (t: Tab) => orders.filter(IN[t]).length;

  return (
    <>
      <PageHeader title={pick("الطلبات", "Requests")} sub={pick("اقبل أو اعتذر مباشرة من القائمة. انقر أي طلب لتفاصيله الكاملة.", "Accept or decline right from the list. Click any request for full details.")} />
      <VerificationBanner />
      <Segmented
        label={pick("تصفية الطلبات", "Filter requests")}
        value={tab}
        onChange={setTab}
        className="mb-5 w-fit"
        options={[
          { value: "new", label: pick("جديدة", "New"), count: count("new") },
          { value: "payment", label: pick("بانتظار الدفع", "Awaiting payment"), count: count("payment") },
          { value: "progress", label: pick("قيد التنفيذ", "In progress"), count: count("progress") },
          { value: "completed", label: pick("مكتملة", "Completed"), count: count("completed") },
          { value: "closed", label: pick("مغلقة", "Closed"), count: count("closed") },
          { value: "all", label: pick("الكل", "All"), count: orders.length },
        ]}
      />
      <DataTable
        rows={rows}
        columns={columns}
        rowKey={(o) => o.id}
        onRowClick={(o) => setOpenId(o.id)}
        caption={pick("طلبات المزود", "Provider requests")}
        empty={<EmptyState icon={Inbox} title={pick("لا طلبات في هذا القسم", "No requests in this view")} />}
      />

      <Drawer
        open={Boolean(open)}
        onClose={() => setOpenId(null)}
        title={open ? L(resource(open.resourceId)) : ""}
        subtitle={
          open && (
            <span className="flex items-center gap-2">
              <span className="num" dir="ltr">
                {open.id}
              </span>
              <StatusBadge status={open.status} />
            </span>
          )
        }
        footer={
          open && (
            <>
              <ButtonLink href={orderHref(open.id)} variant="secondary">
                {pick("الصفحة الكاملة", "Full page")}
              </ButtonLink>
              {actions(open)}
            </>
          )
        }
      >
        {open && (
          <div className="space-y-7">
            <OrderSummary o={open} withSettlement />
            {open.notes && <div className="rounded-xl bg-canvas p-4 text-sm leading-relaxed text-ink-2">{open.notes}</div>}
            <div>
              <h3 className="mb-4 text-sm font-bold text-ink">{pick("التتبّع", "Tracking")}</h3>
              <OrderTimeline o={open} />
            </div>
            <div>
              <h3 className="mb-3 text-sm font-bold text-ink">{pick("المحادثة", "Conversation")}</h3>
              <ChatThread orderId={open.id} compact />
            </div>
          </div>
        )}
      </Drawer>
    </>
  );
}
