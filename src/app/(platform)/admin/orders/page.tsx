"use client";

import { OrderRow } from "@/components/platform/orders";
import { ButtonLink } from "@/components/ui/Button";
import { Card, Empty, PageHeader } from "@/components/ui";
import { useLang } from "@/context/LanguageContext";
import { useStore } from "@/context/StoreContext";

export default function AdminOrders() {
  const { orders } = useStore();
  const { t } = useLang();
  return (
    <>
      <PageHeader title={t("adminOrders")} sub={t("demoDisclaimer")} />
      <Card className="divide-y divide-line">
        {orders.length ? (
          orders.map((o) => (
            <OrderRow
              key={o.id}
              o={o}
              actions={
                <ButtonLink href={`/orders/${o.id}`} size="sm" variant="outline">
                  {t("view")}
                </ButtonLink>
              }
            />
          ))
        ) : (
          <Empty>{t("noOrders")}</Empty>
        )}
      </Card>
    </>
  );
}
