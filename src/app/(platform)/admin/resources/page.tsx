"use client";

import { CategoryIcon } from "@/components/platform/resources";
import { Button } from "@/components/ui/Button";
import { PageHeader, StatusBadge, Table } from "@/components/ui";
import { actions, useLookups, useStore } from "@/context/StoreContext";
import { useLang } from "@/context/LanguageContext";
import { notify } from "@/lib/toast";

export default function AdminResources() {
  const { resources } = useStore();
  const { provider } = useLookups();
  const { t, L, money } = useLang();
  return (
    <>
      <PageHeader title={t("adminResources")} sub={t("pendingDocs")} />
      <Table head={[t("serviceDetails"), t("providerName"), t("price"), t("status"), t("actions")]}>
        {resources.map((r) => (
          <tr key={r.id}>
            <td>
              <span className="flex items-center gap-3 font-semibold text-ink">
                <span className="grid size-9 place-items-center rounded-lg bg-teal-50 text-teal-600">
                  <CategoryIcon type={r.type} className="size-4" />
                </span>
                {L(r)}
              </span>
            </td>
            <td>{L(provider(r.providerId))}</td>
            <td className="tabular-nums">{money(r.price)}</td>
            <td>
              <StatusBadge status={r.status} />
            </td>
            <td>
              {r.status !== "approved" ? (
                <Button size="sm" variant="accent" onClick={() => notify(actions.approveResource(r.id) ? t("success") : t("pendingDocs"))}>
                  {t("approve")}
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    actions.suspendResource(r.id);
                    notify(t("success"));
                  }}
                >
                  {t("suspend")}
                </Button>
              )}
            </td>
          </tr>
        ))}
      </Table>
    </>
  );
}
