"use client";

import { ClipboardList, Download, Search } from "lucide-react";
import { useState } from "react";
import { OrderSummary, OrderTimeline } from "@/components/platform/orders";
import { Button, ButtonLink, DataTable, Drawer, EmptyState, Input, PageHeader, Segmented, StatusBadge, type Column } from "@/components/ui";
import { useLang } from "@/context/LanguageContext";
import { useLookups, useStore } from "@/context/StoreContext";
import { downloadCSV } from "@/lib/csv";
import { orderCommission, orderTotal } from "@/lib/domain/rules";
import type { Order } from "@/lib/domain/types";
import { chatHref, orderHref } from "@/lib/routes";

type F = "active" | "attention" | "completed" | "closed" | "all";

export default function AdminOrders() {
  const s = useStore();
  const { resource, provider } = useLookups();
  const { L, pick, money, date, t } = useLang();
  const [f, setF] = useState<F>("all");
  const [q, setQ] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const open = s.orders.find((o) => o.id === openId);

  const match: Record<F, (o: Order) => boolean> = {
    active: (o) => ["pending_provider", "awaiting_payment", "in_progress"].includes(o.status),
    attention: (o) => o.status === "refund_pending",
    completed: (o) => o.status === "completed",
    closed: (o) => ["cancelled", "rejected", "refunded"].includes(o.status),
    all: () => true,
  };
  const term = q.trim().toLowerCase();
  const rows = s.orders.filter((o) => match[f](o) && (!term || `${o.id} ${L(resource(o.resourceId))} ${L(provider(o.providerId))}`.toLowerCase().includes(term)));

  const columns: Column<Order>[] = [
    {
      key: "ref",
      header: pick("الطلب", "Request"),
      mobile: "primary",
      cell: (o) => (
        <span>
          <span className="block font-semibold text-ink">{L(resource(o.resourceId))}</span>
          <span className="num block text-xs font-normal text-muted" dir="ltr">
            {o.id}
          </span>
        </span>
      ),
    },
    { key: "prov", header: t("providerName"), mobile: "meta", cell: (o) => L(provider(o.providerId)) },
    { key: "date", header: pick("البدء", "Start"), mobile: "meta", cell: (o) => <span className="num">{date(o.date, { day: "numeric", month: "short" })}</span> },
    { key: "total", header: pick("القيمة", "Value"), mobile: "meta", align: "end", cell: (o) => <span className="num font-semibold text-ink">{money(orderTotal(o))}</span> },
    { key: "status", header: pick("الحالة", "Status"), mobile: "aside", cell: (o) => <StatusBadge status={o.status} /> },
  ];

  function exportCSV() {
    downloadCSV(`mawrid-orders-${new Date().toISOString().slice(0, 10)}.csv`, [
      ["reference", "resource", "provider", "start_date", "days", "quantity", "unit_price_omr", "total_omr", "fee_rate", "fee_omr", "status", "paid", "created"],
      ...rows.map((o) => [o.id, resource(o.resourceId)?.en ?? "", provider(o.providerId)?.en ?? "", o.date, o.days, o.qty, o.unitPrice, orderTotal(o), o.feeRate, orderCommission(o), o.status, o.paid ? "yes" : "no", o.created]),
    ]);
  }

  const count = (k: F) => s.orders.filter(match[k]).length;
  return (
    <>
      <PageHeader
        title={pick("الطلبات", "Orders")}
        sub={pick("كل طلبات المنصة مع سجل حالاتها. الإدارة تراقب ولا تغيّر الحالة إلا عبر النزاعات.", "Every platform request with its status history. Admin observes, and changes status only through disputes.")}
        actions={
          <Button variant="secondary" onClick={exportCSV}>
            <Download className="size-4" />
            CSV
          </Button>
        }
      />
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Segmented
          label={pick("تصفية", "Filter")}
          value={f}
          onChange={setF}
          options={[
            { value: "all", label: pick("الكل", "All"), count: s.orders.length },
            { value: "active", label: pick("جارية", "Active"), count: count("active") },
            { value: "attention", label: pick("استرداد معلّق", "Refund pending"), count: count("attention") },
            { value: "completed", label: pick("مكتملة", "Completed"), count: count("completed") },
            { value: "closed", label: pick("مغلقة", "Closed"), count: count("closed") },
          ]}
        />
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute top-1/2 start-3 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={pick("المرجع أو المورد أو المزود", "Reference, resource, provider")} aria-label={pick("بحث في الطلبات", "Search orders")} className="h-10 ps-9" />
        </div>
      </div>
      <DataTable rows={rows} columns={columns} rowKey={(o) => o.id} onRowClick={(o) => setOpenId(o.id)} caption={pick("الطلبات", "Orders")} empty={<EmptyState icon={ClipboardList} title={pick("لا طلبات مطابقة", "No matching orders")} />} />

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
              <ButtonLink href={chatHref(open.id)} variant="secondary">
                {pick("المحادثة", "Conversation")}
              </ButtonLink>
              <ButtonLink href={orderHref(open.id)}>{pick("الصفحة الكاملة", "Full page")}</ButtonLink>
            </>
          )
        }
      >
        {open && (
          <div className="space-y-7">
            <OrderSummary o={open} withSettlement />
            <div>
              <h3 className="mb-4 text-sm font-bold text-ink">{pick("سجل الحالات", "Status history")}</h3>
              <OrderTimeline o={open} />
            </div>
          </div>
        )}
      </Drawer>
    </>
  );
}
