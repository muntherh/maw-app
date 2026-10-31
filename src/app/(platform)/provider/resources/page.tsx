"use client";

import { Boxes, MapPin, Pencil, Plus } from "lucide-react";
import { useState } from "react";
import { CategoryTile } from "@/components/brand";
import { ResourceDrawer, useCurrentProvider, VerificationBanner } from "@/components/platform/provider";
import { Button, EmptyState, PageHeader, StatusBadge, Switch } from "@/components/ui";
import { useLang } from "@/context/LanguageContext";
import { api } from "@/context/StoreContext";
import { useCommand } from "@/hooks/useCommand";
import { isVisible } from "@/lib/domain/rules";
import type { Resource } from "@/lib/domain/types";

export default function ProviderResources() {
  const { p, resources } = useCurrentProvider();
  const { L, city, money, pick, isAr } = useLang();
  const { run } = useCommand();
  const [drawer, setDrawer] = useState<{ open: boolean; editing?: Resource }>({ open: false });

  return (
    <>
      <PageHeader
        title={pick("خدماتي", "My services")}
        sub={pick("ما يراه العملاء: الخدمات المعتمدة والمفعّلة فقط. أي تعديل يعيد الخدمة للمراجعة.", "What customers see: approved and active services only. Any edit sends a service back for review.")}
        actions={
          <Button onClick={() => setDrawer({ open: true })}>
            <Plus className="size-4" />
            {pick("خدمة جديدة", "New service")}
          </Button>
        }
      />
      <VerificationBanner />

      {resources.length ? (
        <ul className="grid gap-4 md:grid-cols-2">
          {resources.map((r) => {
            const live = isVisible(r, p);
            return (
              <li key={r.id} className="flex overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
                <CategoryTile type={r.type} seed={r.id} className="w-24 shrink-0 max-sm:hidden" showIcon={false} />
                <div className="min-w-0 flex-1 p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="truncate font-bold text-ink">{L(r)}</h3>
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
                        <span className="num font-semibold text-ink-2">
                          {money(r.price)} / {isAr ? r.unitAr : r.unitEn}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="size-3.5" aria-hidden />
                          {city(r)}
                        </span>
                      </div>
                    </div>
                    <StatusBadge status={r.status} />
                  </div>
                  {r.note && <p className="mt-3 rounded-lg bg-danger-50 px-3 py-2 text-xs leading-relaxed text-danger-700">{r.note}</p>}
                  <div className="mt-2 border-t border-line">
                    <Switch
                      checked={r.active}
                      onChange={(v) => run("active:" + r.id, () => api.setResourceActive(r.id, v), v ? pick("أُعيد عرض الخدمة", "Service resumed") : pick("أُوقف عرض الخدمة مؤقتاً", "Service paused"))}
                      label={pick("ظاهرة للعملاء", "Visible to customers")}
                      description={live ? pick("منشورة الآن في صفحة الاستكشاف.", "Live on the browse page now.") : r.active ? pick("ستظهر بعد اعتماد الإدارة.", "Will appear once approved.") : pick("موقوفة مؤقتاً — لا تظهر في البحث.", "Paused — hidden from search.")}
                    />
                  </div>
                  <Button variant="secondary" size="sm" onClick={() => setDrawer({ open: true, editing: r })}>
                    <Pencil className="size-3.5" />
                    {pick("تعديل", "Edit")}
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="rounded-2xl border border-line bg-surface shadow-card">
          <EmptyState icon={Boxes} title={pick("لم تضف خدمات بعد", "No services yet")} body={pick("أضف أول خدمة بسعرها ومدينتها، وتظهر للعملاء بعد اعتماد الإدارة.", "Add your first service with its price and city. Customers see it after admin approval.")} action={<Button onClick={() => setDrawer({ open: true })}>{pick("إضافة خدمة", "Add a service")}</Button>} />
        </div>
      )}

      <ResourceDrawer open={drawer.open} editing={drawer.editing} onClose={() => setDrawer({ open: false })} />
    </>
  );
}
