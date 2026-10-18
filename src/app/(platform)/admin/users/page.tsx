"use client";

import { PageHeader, StatusBadge, Table } from "@/components/ui";
import { useStore } from "@/context/StoreContext";
import { useLang } from "@/context/LanguageContext";

export default function AdminUsers() {
  const { providers } = useStore();
  const { t, L, city, pick } = useLang();
  return (
    <>
      <PageHeader title={t("adminUsers")} sub={t("demoDisclaimer")} />
      <Table head={[t("name"), t("role"), t("city"), t("status")]}>
        <tr>
          <td className="font-semibold text-ink">{pick("عميل تجريبي", "Demo customer")}</td>
          <td>{t("client")}</td>
          <td>{pick("مسقط", "Muscat")}</td>
          <td>
            <StatusBadge status="approved" />
          </td>
        </tr>
        {providers.map((p) => (
          <tr key={p.id}>
            <td className="font-semibold text-ink">{L(p)}</td>
            <td>{t("provider")}</td>
            <td>{city(p)}</td>
            <td>
              <StatusBadge status={p.status} />
            </td>
          </tr>
        ))}
      </Table>
    </>
  );
}
