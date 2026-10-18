"use client";

import { useState } from "react";
import { OrderActions, OrderRow, useOrderModals } from "@/components/platform/orders";
import { Card, Empty, PageHeader, Tabs } from "@/components/ui";
import { useLang } from "@/context/LanguageContext";
import { useStore } from "@/context/StoreContext";
import type { OrderStatus } from "@/data/seed";

const FILTERS = ["all", "pending_provider", "awaiting_payment", "in_progress", "completed"] as const;

export default function OrdersPage() {
  const { orders } = useStore();
  const { t } = useLang();
  const [f, setF] = useState<(typeof FILTERS)[number]>("all");
  const { open, node } = useOrderModals();
  const list = orders.filter((o) => f === "all" || o.status === (f as OrderStatus));

  return (
    <>
      <PageHeader title={t("myorders")} sub={t("demoDisclaimer")} />
      <Tabs value={f} onChange={setF} options={FILTERS.map((v) => ({ value: v, label: t(v) }))} />
      <Card className="divide-y divide-line">
        {list.length ? list.map((o) => <OrderRow key={o.id} o={o} actions={<OrderActions o={o} open={open} compact />} />) : <Empty>{t("noOrders")}</Empty>}
      </Card>
      {node}
    </>
  );
}
