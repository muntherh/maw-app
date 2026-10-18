"use client";

import { Button } from "@/components/ui/Button";
import { PageHeader, StatusBadge, Table } from "@/components/ui";
import { actions, useStore } from "@/context/StoreContext";
import { useLang } from "@/context/LanguageContext";
import { notify } from "@/lib/toast";

export default function AdminProviders() {
  const { providers } = useStore();
  const { t, L, city } = useLang();
  return (
    <>
      <PageHeader title={t("adminApprovals")} sub={t("pendingDocs")} />
      <Table head={[t("providerName"), t("categories"), t("city"), t("documents"), t("status"), t("actions")]}>
        {providers.map((p) => (
          <tr key={p.id}>
            <td className="font-semibold text-ink">{L(p)}</td>
            <td>{t(p.type)}</td>
            <td>{city(p)}</td>
            <td>
              <StatusBadge status={p.doc} />
            </td>
            <td>
              <StatusBadge status={p.status} />
            </td>
            <td>
              {p.status === "pending" ? (
                <Button size="sm" variant="accent" onClick={() => notify(actions.approveProvider(p.id) ? t("success") : t("pendingDocs"))}>
                  {t("approve")}
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    actions.suspendProvider(p.id);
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
