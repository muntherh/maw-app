"use client";

import { PageHeader, Stat, StatusBadge, Table } from "@/components/ui";
import { useLang } from "@/context/LanguageContext";
import { useLookups, useStore } from "@/context/StoreContext";
import { commission, orderBase, providerNet } from "@/lib/orders";

export default function AdminPayments() {
  const { orders } = useStore();
  const { resource } = useLookups();
  const { t, money } = useLang();
  const base = (o: (typeof orders)[number]) => orderBase(o, resource(o.resourceId));
  const paid = orders.filter((o) => o.paid);
  const total = paid.reduce((a, o) => a + base(o), 0);

  return (
    <>
      <PageHeader title={t("adminPayments")} sub={t("settlementNote")} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Stat label={t("totalRevenue")} value={money(total)} />
        <Stat label={t("platformCommission")} value={<span className="text-teal-600">{money(commission(total))}</span>} />
      </div>
      <div className="mt-6">
        <Table head={[t("reference"), t("total"), t("status"), t("providerNet")]}>
          {orders.map((o) => (
            <tr key={o.id} className="tabular-nums">
              <td dir="ltr" className="text-start font-semibold">
                {o.id}
              </td>
              <td>{money(base(o))}</td>
              <td>
                <StatusBadge status={o.paid ? "completed" : "pending"} />
              </td>
              <td>{o.paid ? money(providerNet(base(o))) : t("pendingAmount")}</td>
            </tr>
          ))}
        </Table>
      </div>
    </>
  );
}
