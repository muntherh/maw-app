"use client";

import { Button } from "@/components/ui/Button";
import { Card, Empty, PageHeader, StatusBadge } from "@/components/ui";
import { actions, useStore } from "@/context/StoreContext";
import { useLang } from "@/context/LanguageContext";
import { notify } from "@/lib/toast";

export default function AdminDisputes() {
  const { disputes } = useStore();
  const { t } = useLang();
  return (
    <>
      <PageHeader title={t("adminDisputes")} sub={t("demoDisclaimer")} />
      <Card className="divide-y divide-line">
        {disputes.length ? (
          disputes.map((d) => (
            <div key={d.id} className="flex flex-wrap items-center justify-between gap-4 py-4 first:pt-0 last:pb-0">
              <div>
                <div className="font-bold text-ink">
                  <span dir="ltr">{d.orderId}</span> · {d.type === "refund" ? t("refund") : t("complaint")}
                </div>
                <div className="mt-0.5 text-sm text-muted">{d.reason}</div>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={d.status} />
                {d.status === "pending" && (
                  <Button
                    size="sm"
                    variant="accent"
                    onClick={() => {
                      actions.resolveDispute(d.id);
                      notify(t("success"));
                    }}
                  >
                    {d.type === "refund" ? t("refund") : t("resolve")}
                  </Button>
                )}
              </div>
            </div>
          ))
        ) : (
          <Empty>{t("noItems")}</Empty>
        )}
      </Card>
    </>
  );
}
