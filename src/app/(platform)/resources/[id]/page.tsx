"use client";

import { ArrowLeft, ArrowRight, BadgeCheck, Building2, CalendarClock, MapPin, ShieldCheck, Star, Users } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { CategoryTile } from "@/components/brand";
import { ButtonLink } from "@/components/ui/Button";
import { Badge, Card, Empty, Notice, Row, StatusBadge } from "@/components/ui";
import { useLang } from "@/context/LanguageContext";
import { useLookups } from "@/context/StoreContext";
import { isVisible } from "@/lib/orders";

export default function ResourcePage() {
  const { id } = useParams<{ id: string }>();
  const { resource, provider } = useLookups();
  const { t, L, city, money, isAr, pick } = useLang();
  const r = resource(id);
  const p = provider(r?.providerId);
  const Back = isAr ? ArrowRight : ArrowLeft;
  const Arrow = isAr ? ArrowLeft : ArrowRight;

  if (!r || !isVisible(r, p))
    return (
      <Card>
        <Empty>{t("notAvailable")}</Empty>
      </Card>
    );

  const features = [
    { icon: BadgeCheck, label: t("verified") },
    { icon: CalendarClock, label: t("available") },
    { icon: Users, label: t("quantity") },
    { icon: ShieldCheck, label: t("duration") },
  ];

  return (
    <>
      <Link href="/explore" className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink">
        <Back className="size-4" />
        {t("explore")}
      </Link>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <div className="overflow-hidden rounded-3xl border border-line bg-white">
            <CategoryTile type={r.type} className="h-52 md:h-64" />
            <div className="p-6 md:p-8">
              <Badge>{t(r.type)}</Badge>
              <h1 className="mt-3 text-2xl font-bold text-ink md:text-3xl">{L(r)}</h1>
              <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-muted">
                <span className="flex items-center gap-1.5">
                  <MapPin className="size-4" />
                  {city(r)}
                </span>
                <span className="flex items-center gap-1.5">
                  <Building2 className="size-4" />
                  {L(p)}
                </span>
              </div>
              <h2 className="mt-8 text-base font-bold text-ink">{t("description")}</h2>
              <p className="mt-2 leading-relaxed text-muted">{isAr ? r.descAr : r.descEn}</p>
              <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
                {features.map(({ icon: Icon, label }) => (
                  <div key={label} className="flex items-center gap-2 rounded-xl bg-canvas px-3 py-2.5 text-[13px] font-medium text-ink">
                    <Icon className="size-4 text-teal-600" />
                    {label}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <Card>
            <h2 className="text-base font-bold text-ink">{t("providerName")}</h2>
            <div className="mt-4 flex flex-wrap items-center gap-4">
              <div className="grid size-12 place-items-center rounded-2xl bg-navy-800 text-white">
                <Building2 className="size-5" />
              </div>
              <div>
                <div className="font-bold text-ink">{L(p)}</div>
                <div className="mt-0.5 flex items-center gap-2 text-xs text-muted">
                  <Star className="size-3.5 fill-amber-400 text-amber-400" />
                  {p?.rating} · {city(p)}
                </div>
              </div>
              <div className="ms-auto">
                <StatusBadge status={p!.status} />
              </div>
            </div>
          </Card>
        </div>

        <div>
          <Card className="lg:sticky lg:top-24">
            <Badge tone="green">{t("verified")}</Badge>
            <div className="mt-5 text-3xl font-bold text-navy-800 tabular-nums">{money(r.price)}</div>
            <div className="text-sm text-muted">
              {t("per")} {isAr ? r.unitAr : r.unitEn}
            </div>
            <div className="my-5 border-t border-line" />
            <Row label={t("city")}>{city(r)}</Row>
            <Row label={t("providerName")}>{L(p)}</Row>
            <Row label={t("status")}>
              <StatusBadge status="approved" />
            </Row>
            <ButtonLink href={`/resources/${r.id}/request`} variant="accent" size="lg" className="mt-5 w-full">
              {t("book")}
              <Arrow className="size-4" />
            </ButtonLink>
            <div className="mt-4">
              <Notice>{pick("لا يُضاف شيء على السعر: عمولة المنصة تُخصم من المزود.", "Nothing is added to this price: the platform commission is deducted from the provider.")}</Notice>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
