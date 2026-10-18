"use client";

import { ProviderSwitcher, useCurrentProvider } from "@/components/platform/provider";
import { Notice, PageHeader, Stat, Table } from "@/components/ui";
import { useLang } from "@/context/LanguageContext";
import { useLookups } from "@/context/StoreContext";
import { commission, orderBase, providerNet } from "@/lib/orders";

export default function Settlements() {
  const { orders } = useCurrentProvider();
  const { resource } = useLookups();
  const { t, money } = useLang();
  const paid = orders.filter((o) => o.paid);
  const base = (o: (typeof paid)[number]) => orderBase(o, resource(o.resourceId));
  const sum = (fn: (n: number) => number) => paid.reduce((a, o) => a + fn(base(o)), 0);

  return (
    <>
      <PageHeader title={t("settlements")} sub={t("settlementNote")} actions={<ProviderSwitcher />} />
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label={t("resourceCost")} value={<span className="text-xl md:text-2xl">{money(sum((n) => n))}</span>} />
        <Stat label={t("platformCommission")} value={<span className="text-xl md:text-2xl">{money(sum(commission))}</span>} />
        <Stat label={t("providerNet")} value={<span className="text-xl text-teal-600 md:text-2xl">{money(sum(providerNet))}</span>} />
      </div>
      <div className="mt-6">
        <Table head={[t("reference"), t("total"), t("platformCommission"), t("payout")]}>
          {paid.map((o) => (
            <tr key={o.id} className="tabular-nums">
              <td dir="ltr" className="text-start font-semibold">
                {o.id}
              </td>
              <td>{money(base(o))}</td>
              <td className="text-muted">{money(commission(base(o)))}</td>
              <td className="font-bold text-ink">{money(providerNet(base(o)))}</td>
            </tr>
          ))}
        </Table>
      </div>
      <div className="mt-5">
        <Notice>{t("settlementNote")}</Notice>
      </div>
    </>
  );
}
