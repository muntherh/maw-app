"use client";

import { OrderRow } from "@/components/platform/orders";
import { ProviderSwitcher, useCurrentProvider } from "@/components/platform/provider";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Card, Empty, PageHeader } from "@/components/ui";
import { actions } from "@/context/StoreContext";
import { useLang } from "@/context/LanguageContext";
import { notify } from "@/lib/toast";

export default function ProviderOrders() {
  const { orders } = useCurrentProvider();
  const { t } = useLang();
  const run = (fn: (id: string) => void, id: string) => {
    fn(id);
    notify(t("success"));
  };

  return (
    <>
      <PageHeader title={t("providerOrders")} sub={t("demoDisclaimer")} actions={<ProviderSwitcher />} />
      <Card className="divide-y divide-line">
        {orders.length ? (
          orders.map((o) => (
            <OrderRow
              key={o.id}
              o={o}
              actions={
                <>
                  {o.status === "pending_provider" && (
                    <>
                      <Button size="sm" variant="accent" onClick={() => run(actions.accept, o.id)}>
                        {t("accept")}
                      </Button>
                      <Button size="sm" variant="danger" onClick={() => run(actions.reject, o.id)}>
                        {t("reject")}
                      </Button>
                    </>
                  )}
                  {o.status === "in_progress" && (
                    <Button size="sm" onClick={() => run(actions.complete, o.id)}>
                      {t("finish")}
                    </Button>
                  )}
                  <ButtonLink href={`/messages/${o.id}`} size="sm" variant="ghost">
                    {t("chat")}
                  </ButtonLink>
                </>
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
