"use client";

import { UserRound } from "lucide-react";
import { Card, Empty, Notice, PageHeader, Row } from "@/components/ui";
import { useLang } from "@/context/LanguageContext";
import { useLookups, useStore } from "@/context/StoreContext";
import { orderBase } from "@/lib/orders";

export default function AccountPage() {
  const { session, orders } = useStore();
  const { resource } = useLookups();
  const { t, money, pick } = useLang();
  const paid = orders.filter((o) => o.paid);

  return (
    <>
      <PageHeader title={t("account")} sub={t("demoAuth")} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <div className="flex items-center gap-4">
            <div className="grid size-14 place-items-center rounded-2xl bg-navy-800 text-white">
              <UserRound className="size-6" />
            </div>
            <div>
              <div className="text-lg font-bold text-ink">{session.name || pick("حساب تجريبي", "Demo account")}</div>
              <div className="text-sm text-muted">{t(session.role)}</div>
            </div>
          </div>
          <div className="mt-6">
            <Row label={t("email")}>{pick("حساب تجريبي", "Demo profile")}</Row>
            <Row label={t("phone")}>
              <span dir="ltr">+968 9000 0000</span>
            </Row>
            <Row label={t("role")}>{t(session.role)}</Row>
          </div>
          <div className="mt-5">
            <Notice>{t("demoAuth")}</Notice>
          </div>
        </Card>
        <Card>
          <h2 className="mb-3 text-base font-bold text-ink">{t("transactions")}</h2>
          {paid.length ? (
            paid.map((o) => (
              <Row key={o.id} label={<span dir="ltr">{o.id}</span>}>
                <span className="tabular-nums">{money(orderBase(o, resource(o.resourceId)))}</span>
              </Row>
            ))
          ) : (
            <Empty>{t("noOrders")}</Empty>
          )}
          <p className="mt-4 text-xs text-muted">{t("settlementNote")}</p>
        </Card>
      </div>
    </>
  );
}
