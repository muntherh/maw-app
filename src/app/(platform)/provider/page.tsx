"use client";

import { Boxes, ClipboardList, Hourglass, Wallet } from "lucide-react";
import { OrderRow } from "@/components/platform/orders";
import { ProviderSwitcher, useCurrentProvider } from "@/components/platform/provider";
import { ButtonLink } from "@/components/ui/Button";
import { Card, Empty, Notice, PageHeader, SectionTitle, Stat } from "@/components/ui";
import { useLang } from "@/context/LanguageContext";
import { useLookups } from "@/context/StoreContext";
import { isVisible, orderBase, providerNet } from "@/lib/orders";

export default function ProviderDashboard() {
  const { p, orders, resources } = useCurrentProvider();
  const { resource } = useLookups();
  const { t, L, money } = useLang();
  const verified = p.status === "approved" && p.doc === "approved";
  const payout = orders
    .filter((o) => o.paid && !["refunded", "refund_pending"].includes(o.status))
    .reduce((a, o) => a + providerNet(orderBase(o, resource(o.resourceId))), 0);

  return (
    <>
      <PageHeader title={t("providerDashboard")} sub={L(p)} actions={<ProviderSwitcher />} />
      <div className="mb-6">
        {verified ? (
          <Notice tone="success">✓ {t("verified")}</Notice>
        ) : (
          <Notice tone="warning">
            <span className="flex flex-wrap items-center justify-between gap-3">
              {t("pendingDocs")}
              <ButtonLink href="/provider/documents" variant="outline" size="sm">
                {t("documents")}
              </ButtonLink>
            </span>
          </Notice>
        )}
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label={t("totalRequests")} value={orders.length} icon={<ClipboardList className="size-4" />} />
        <Stat label={t("activeResources")} value={resources.filter((r) => isVisible(r, p)).length} icon={<Boxes className="size-4" />} />
        <Stat label={t("pending_provider")} value={orders.filter((o) => o.status === "pending_provider").length} icon={<Hourglass className="size-4" />} />
        <Stat label={t("payout")} value={<span className="text-xl md:text-2xl">{money(payout)}</span>} icon={<Wallet className="size-4" />} />
      </div>
      <SectionTitle
        action={
          <ButtonLink href="/provider/orders" variant="outline" size="sm">
            {t("seeAll")}
          </ButtonLink>
        }
      >
        {t("providerOrders")}
      </SectionTitle>
      <Card className="divide-y divide-line">{orders.length ? orders.map((o) => <OrderRow key={o.id} o={o} />) : <Empty>{t("noOrders")}</Empty>}</Card>
    </>
  );
}
