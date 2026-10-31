"use client";

import { Search, Users } from "lucide-react";
import { useState } from "react";
import { DataTable, EmptyState, HexAvatar, Input, Notice, PageHeader, Segmented, StatusBadge, type Column } from "@/components/ui";
import { useLang } from "@/context/LanguageContext";
import { useStore } from "@/context/StoreContext";
import type { Role } from "@/lib/domain/types";

type U = { id: string; name: string; role: Role; org: string; city: string; status: string; requests: number };

export default function AdminUsers() {
  const s = useStore();
  const { L, t, city, pick } = useLang();
  const [role, setRole] = useState<Role | "all">("all");
  const [q, setQ] = useState("");

  // العرض التجريبي فيه حساب عميل واحد (هذا المتصفح) + حسابات المزودين + مشرف تجريبي
  const users: U[] = [
    { id: "u-client", name: s.session.name || pick("عميل تجريبي", "Demo customer"), role: "client", org: s.session.company || "—", city: s.session.city || "—", status: "approved", requests: s.orders.length },
    ...s.providers.map((p) => ({ id: "u-" + p.id, name: L(p), role: "provider" as const, org: L(p), city: city(p), status: p.status, requests: s.orders.filter((o) => o.providerId === p.id).length })),
    { id: "u-admin", name: pick("مشرف تجريبي", "Demo admin"), role: "admin", org: "MAWRID", city: pick("مسقط", "Muscat"), status: "approved", requests: 0 },
  ];
  const term = q.trim().toLowerCase();
  const rows = users.filter((u) => (role === "all" || u.role === role) && (!term || `${u.name} ${u.org} ${u.city}`.toLowerCase().includes(term)));

  const columns: Column<U>[] = [
    {
      key: "name",
      header: pick("المستخدم", "User"),
      mobile: "primary",
      cell: (u) => (
        <span className="flex items-center gap-3">
          <HexAvatar name={u.name} size={32} tone={u.role === "admin" ? "teal" : "light"} />
          <span className="font-semibold text-ink">{u.name}</span>
        </span>
      ),
    },
    { key: "role", header: pick("الدور", "Role"), mobile: "meta", cell: (u) => t(u.role) },
    { key: "org", header: pick("الجهة", "Organization"), mobile: "hidden", cell: (u) => u.org },
    { key: "city", header: t("city"), mobile: "meta", cell: (u) => u.city },
    { key: "req", header: pick("الطلبات", "Requests"), mobile: "meta", align: "end", cell: (u) => <span className="num">{u.requests}</span> },
    { key: "status", header: pick("الحالة", "Status"), mobile: "aside", cell: (u) => <StatusBadge status={u.status} /> },
  ];

  return (
    <>
      <PageHeader title={pick("المستخدمون", "Users")} sub={pick("الحسابات والأدوار في العرض التجريبي.", "Accounts and roles in the demo.")} />
      <Notice className="mb-5">{pick("لا توجد حسابات حقيقية: العرض يضم حساب العميل في هذا المتصفح وحسابات المزودين التجريبية. إدارة المستخدمين الفعلية (دعوات، تعطيل، صلاحيات المنظمة) تحتاج خادماً.", "There are no real accounts: the demo holds this browser's customer account and the demo provider accounts. Real user management (invites, deactivation, organization roles) needs a backend.")}</Notice>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Segmented
          label={pick("الدور", "Role")}
          value={role}
          onChange={setRole}
          options={[
            { value: "all", label: pick("الكل", "All"), count: users.length },
            { value: "client", label: t("client"), count: users.filter((u) => u.role === "client").length },
            { value: "provider", label: t("provider"), count: users.filter((u) => u.role === "provider").length },
            { value: "admin", label: t("admin"), count: 1 },
          ]}
        />
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute top-1/2 start-3 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={pick("الاسم أو الجهة أو المدينة", "Name, organization, city")} aria-label={pick("بحث في المستخدمين", "Search users")} className="h-10 ps-9" />
        </div>
      </div>
      <DataTable rows={rows} columns={columns} rowKey={(u) => u.id} caption={pick("المستخدمون", "Users")} empty={<EmptyState icon={Users} title={pick("لا نتائج", "No results")} />} />
    </>
  );
}
