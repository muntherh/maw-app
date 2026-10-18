"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { CategoryIcon } from "@/components/platform/resources";
import { ProviderSwitcher, ResourceModal, useCurrentProvider } from "@/components/platform/provider";
import { Button } from "@/components/ui/Button";
import { Empty, Notice, PageHeader, StatusBadge, Table } from "@/components/ui";
import { useLang } from "@/context/LanguageContext";
import type { Resource } from "@/data/seed";

export default function ProviderResources() {
  const { p, resources } = useCurrentProvider();
  const { t, L, city, money } = useLang();
  const [modal, setModal] = useState<{ open: boolean; editing?: Resource }>({ open: false });

  return (
    <>
      <PageHeader
        title={t("inventory")}
        sub={t("pendingDocs")}
        actions={
          <>
            <ProviderSwitcher />
            <Button onClick={() => setModal({ open: true })}>
              <Plus className="size-4" />
              {t("createResource")}
            </Button>
          </>
        }
      />
      {p.doc !== "approved" && (
        <div className="mb-5">
          <Notice tone="warning">{t("pendingDocs")}</Notice>
        </div>
      )}
      {resources.length ? (
        <Table head={[t("serviceDetails"), t("price"), t("city"), t("status"), t("manage")]}>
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
              <td className="tabular-nums">{money(r.price)}</td>
              <td>{city(r)}</td>
              <td>
                <StatusBadge status={r.status} />
              </td>
              <td>
                <Button size="sm" variant="outline" onClick={() => setModal({ open: true, editing: r })}>
                  {t("edit")}
                </Button>
              </td>
            </tr>
          ))}
        </Table>
      ) : (
        <div className="rounded-2xl border border-line bg-white">
          <Empty>{t("noResources")}</Empty>
        </div>
      )}
      <ResourceModal open={modal.open} editing={modal.editing} onClose={() => setModal({ open: false })} />
    </>
  );
}
