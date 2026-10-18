"use client";

import { ArrowLeft, ArrowRight, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { ProviderSwitcher, useCurrentProvider } from "@/components/platform/provider";
import { Button } from "@/components/ui/Button";
import { Card, Notice, PageHeader, Row, StatusBadge } from "@/components/ui";
import { actions } from "@/context/StoreContext";
import { useLang } from "@/context/LanguageContext";
import { notify } from "@/lib/toast";

export default function DocumentsPage() {
  const { p } = useCurrentProvider();
  const { t, L, pick, isAr } = useLang();
  const router = useRouter();
  const Arrow = isAr ? ArrowLeft : ArrowRight;
  const steps = [
    [t("upload"), t("simulate")],
    [t("verification"), t("adminApprovals")],
    [t("activeResources"), t("pendingDocs")],
  ];

  return (
    <>
      <PageHeader title={t("documents")} sub={t("pendingDocs")} actions={<ProviderSwitcher />} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 text-base font-bold text-ink">{t("onboarding")}</h2>
          <Row label={t("company")}>{L(p)}</Row>
          <Row label={t("categories")}>{t(p.type)}</Row>
          {p.profile?.phone && (
            <Row label={t("phone")}>
              <span dir="ltr">{p.profile.phone}</span>
            </Row>
          )}
          {p.profile?.documentName && <Row label={t("identity")}>{p.profile.documentName}</Row>}
          <Row label={t("verification")}>
            <StatusBadge status={p.doc} />
          </Row>
          <Row label={t("status")}>
            <StatusBadge status={p.status} />
          </Row>

          <label className="mt-5 flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-line bg-canvas/60 px-4 py-8 text-center transition-colors hover:border-teal-500/60">
            <div className="grid size-11 place-items-center rounded-xl bg-white text-teal-600 shadow-sm">
              <Upload className="size-5" />
            </div>
            <span className="text-sm font-bold text-ink">{t("upload")}</span>
            <span className="text-xs text-muted">{t("docsDemo")}</span>
            <input
              type="file"
              accept=".pdf,.png,.jpg,.jpeg"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                actions.uploadDocument(p.id, f.name);
                notify(pick("اسم الملف محفوظ تجريبيًا: ", "Demo file selected: ") + f.name);
              }}
            />
          </label>
        </Card>

        <Card>
          <h2 className="mb-4 text-base font-bold text-ink">{t("verification")}</h2>
          <Notice tone="warning">{t("pendingDocs")}</Notice>
          <ol className="mt-6 space-y-5">
            {steps.map(([a, b], i) => (
              <li key={i} className="flex gap-4">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-navy-800 text-sm font-bold text-white">{i + 1}</span>
                <div>
                  <div className="text-sm font-bold text-ink">{a}</div>
                  <div className="text-xs text-muted">{b}</div>
                </div>
              </li>
            ))}
          </ol>
          <Button
            variant="outline"
            className="mt-7"
            onClick={() => {
              actions.switchRole("admin");
              router.push("/admin/providers");
            }}
          >
            {t("tryAdmin")}
            <Arrow className="size-4" />
          </Button>
        </Card>
      </div>
    </>
  );
}
