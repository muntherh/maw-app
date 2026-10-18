"use client";

import { ArrowLeft, ArrowRight, BadgeCheck, Boxes, ClipboardList, Percent } from "lucide-react";
import { CategoryCards, ResourceCard } from "@/components/platform/resources";
import { ButtonLink } from "@/components/ui/Button";
import { SectionTitle, Stat } from "@/components/ui";
import { useLang } from "@/context/LanguageContext";
import { useStore } from "@/context/StoreContext";
import { isVisible } from "@/lib/orders";

export default function Dashboard() {
  const { providers, resources, orders, session } = useStore();
  const { t, pick, isAr } = useLang();
  const Arrow = isAr ? ArrowLeft : ArrowRight;
  const published = resources.filter((r) => isVisible(r, providers.find((p) => p.id === r.providerId)));
  const verified = providers.filter((p) => p.status === "approved" && p.doc === "approved").length;

  return (
    <>
      <section className="relative overflow-hidden rounded-3xl bg-navy-900 p-7 text-white md:p-10">
        <div className="hex-grid absolute inset-0" />
        <div className="absolute -top-24 end-10 size-72 rounded-full bg-teal-500/25 blur-[90px]" />
        <div className="relative max-w-xl">
          <div className="text-[13px] font-semibold text-teal-400">
            {pick("أهلاً", "Welcome")}
            {session.name ? `، ${session.name}` : ""}
          </div>
          <h1 className="mt-3 text-3xl leading-tight font-bold md:text-4xl">{t("welcome")}</h1>
          <p className="mt-3 text-[15px] leading-relaxed text-white/65">{t("welcomeSub")}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <ButtonLink href="/explore" variant="accent">
              {t("discover")}
              <Arrow className="size-4" />
            </ButtonLink>
            <ButtonLink href="/orders" variant="light">
              {t("viewOrders")}
            </ButtonLink>
          </div>
        </div>
      </section>

      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label={t("activeResources")} value={published.length} hint={t("demo")} icon={<Boxes className="size-4" />} />
        <Stat label={t("totalRequests")} value={orders.length} hint={t("demo")} icon={<ClipboardList className="size-4" />} />
        <Stat label={t("verified")} value={verified} hint={t("demo")} icon={<BadgeCheck className="size-4" />} />
        <Stat label={t("platformCommission")} value="10%" hint={pick("تُخصم من المزود", "Deducted from provider")} icon={<Percent className="size-4" />} />
      </div>

      <SectionTitle>{t("categoriesTitle")}</SectionTitle>
      <CategoryCards />

      <SectionTitle
        action={
          <ButtonLink href="/explore" variant="outline" size="sm">
            {t("seeAll")}
          </ButtonLink>
        }
      >
        {t("featured")}
      </SectionTitle>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {published.slice(0, 3).map((r) => (
          <ResourceCard key={r.id} r={r} />
        ))}
      </div>
    </>
  );
}
