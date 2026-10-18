"use client";

import { Star } from "lucide-react";
import { ProviderSwitcher, useCurrentProvider } from "@/components/platform/provider";
import { Card, Empty, PageHeader } from "@/components/ui";
import { useLang } from "@/context/LanguageContext";
import { useLookups } from "@/context/StoreContext";

export default function Reviews() {
  const { orders } = useCurrentProvider();
  const { resource } = useLookups();
  const { t, L } = useLang();
  const reviewed = orders.filter((o) => o.review);

  return (
    <>
      <PageHeader title={t("providerReviews")} sub={t("reviewsNote")} actions={<ProviderSwitcher />} />
      <Card className="divide-y divide-line">
        {reviewed.length ? (
          reviewed.map((o) => (
            <div key={o.id} className="flex items-center justify-between gap-4 py-4 first:pt-0 last:pb-0">
              <div>
                <div className="font-bold text-ink" dir="ltr">
                  {o.id}
                </div>
                <div className="text-xs text-muted">{L(resource(o.resourceId))}</div>
              </div>
              <div className="flex gap-0.5" dir="ltr">
                {[1, 2, 3, 4, 5].map((i) => (
                  <Star key={i} className={`size-5 ${i <= o.review ? "fill-amber-400 text-amber-400" : "text-line"}`} />
                ))}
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
