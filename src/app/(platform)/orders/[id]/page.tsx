"use client";

import { ArrowLeft, ArrowRight, MessagesSquare } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { OrderActions, OrderSummary, Timeline, useOrderModals } from "@/components/platform/orders";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Card, Empty, Notice, PageHeader, StatusBadge } from "@/components/ui";
import { useLang } from "@/context/LanguageContext";
import { useLookups, useStore } from "@/context/StoreContext";
import { ACTIVE_STATUSES } from "@/lib/orders";

export default function OrderPage() {
  const { id } = useParams<{ id: string }>();
  const { session } = useStore();
  const { order, resource } = useLookups();
  const { t, L, isAr } = useLang();
  const { open, node } = useOrderModals();
  const o = order(id);
  const Back = isAr ? ArrowRight : ArrowLeft;
  const back = session.role === "provider" ? "/provider/orders" : session.role === "admin" ? "/admin/orders" : "/orders";

  if (!o)
    return (
      <Card>
        <Empty>{t("noOrders")}</Empty>
      </Card>
    );

  return (
    <>
      <Link href={back} className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink">
        <Back className="size-4" />
        {t("allRequests")}
      </Link>
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-3">
            {L(resource(o.resourceId))}
            <span className="text-base font-semibold text-muted tabular-nums" dir="ltr">
              {o.id}
            </span>
          </span>
        }
        sub={t("demoDisclaimer")}
        actions={<StatusBadge status={o.status} />}
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <Card>
          <h2 className="mb-2 text-base font-bold text-ink">{t("serviceDetails")}</h2>
          <OrderSummary o={o} />
          {o.notes && (
            <div className="mt-4 rounded-xl bg-canvas p-4 text-sm text-muted">
              <b className="text-ink">{t("notes")}:</b> {o.notes}
            </div>
          )}
          {session.role !== "admin" && session.role !== "provider" && (
            <div className="mt-6 flex flex-wrap gap-2 border-t border-line pt-5">
              <OrderActions o={o} open={open} />
              {ACTIVE_STATUSES.includes(o.status) && (
                <Button size="sm" variant="danger" onClick={() => open("cancel", o.id)}>
                  {t("cancel")}
                </Button>
              )}
              <Button size="sm" variant="outline" onClick={() => open("complaint", o.id)}>
                {t("complaint")}
              </Button>
            </div>
          )}
        </Card>

        <Card>
          <h2 className="mb-5 text-base font-bold text-ink">{t("track")}</h2>
          <Timeline o={o} />
          {o.status === "pending_provider" && (
            <div className="mt-5">
              <Notice tone="warning">{t("pending_provider")}</Notice>
            </div>
          )}
          <ButtonLink href={`/messages/${o.id}`} variant="outline" className="mt-6 w-full">
            <MessagesSquare className="size-4" />
            {t("chat")}
          </ButtonLink>
        </Card>
      </div>
      {node}
    </>
  );
}
