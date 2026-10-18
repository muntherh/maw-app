"use client";

import { Boxes, ClipboardList, Users, Wallet } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { Card, Empty, PageHeader, Stat, StatusBadge } from "@/components/ui";
import { useLang } from "@/context/LanguageContext";
import { useLookups, useStore } from "@/context/StoreContext";
import { isVisible, orderBase } from "@/lib/orders";

export default function AdminDashboard() {
  const { providers, resources, orders, disputes } = useStore();
  const { resource } = useLookups();
  const { t, L, money } = useLang();
  const pending = providers.filter((p) => p.status !== "approved" || p.doc !== "approved");
  const revenue = orders.filter((o) => o.paid).reduce((a, o) => a + orderBase(o, resource(o.resourceId)), 0);

  return (
    <>
      <PageHeader title={t("adminDashboard")} sub={t("demoDisclaimer")} />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label={t("totalUsers")} value={providers.length + 1} icon={<Users className="size-4" />} />
        <Stat label={t("totalRequests")} value={orders.length} icon={<ClipboardList className="size-4" />} />
        <Stat label={t("activeResources")} value={resources.filter((r) => isVisible(r, providers.find((p) => p.id === r.providerId))).length} icon={<Boxes className="size-4" />} />
        <Stat label={t("totalRevenue")} value={<span className="text-xl md:text-2xl">{money(revenue)}</span>} icon={<Wallet className="size-4" />} />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-bold text-ink">{t("adminApprovals")}</h2>
            <ButtonLink href="/admin/providers" size="sm" variant="outline">
              {t("view")}
            </ButtonLink>
          </div>
          <div className="divide-y divide-line">
            {pending.length ? (
              pending.map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-3 py-3">
                  <span className="font-semibold text-ink">{L(p)}</span>
                  <StatusBadge status={p.status} />
                </div>
              ))
            ) : (
              <Empty>{t("noItems")}</Empty>
            )}
          </div>
        </Card>
        <Card>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-bold text-ink">{t("adminDisputes")}</h2>
            <ButtonLink href="/admin/disputes" size="sm" variant="outline">
              {t("view")}
            </ButtonLink>
          </div>
          <div className="divide-y divide-line">
            {disputes.length ? (
              disputes.map((d) => (
                <div key={d.id} className="flex items-center justify-between gap-3 py-3">
                  <span className="font-semibold text-ink" dir="ltr">
                    {d.orderId}
                  </span>
                  <StatusBadge status={d.status} />
                </div>
              ))
            ) : (
              <Empty>{t("noItems")}</Empty>
            )}
          </div>
        </Card>
      </div>
    </>
  );
}
