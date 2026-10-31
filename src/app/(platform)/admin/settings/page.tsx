"use client";

import { Download, RotateCcw } from "lucide-react";
import { useState } from "react";
import { Button, Card, Field, Input, Notice, PageHeader, SectionHeader, Switch } from "@/components/ui";
import { useLang } from "@/context/LanguageContext";
import { api, useStore } from "@/context/StoreContext";
import { useCommand } from "@/hooks/useCommand";
import { confirmAction } from "@/lib/confirm";
import { notify } from "@/lib/toast";

export default function AdminSettings() {
  const { settings } = useStore();
  const { pick, money } = useLang();
  const { run, busy } = useCommand();
  const [fee, setFee] = useState(String(Math.round(settings.feeRate * 1000) / 10));
  const n = Number(fee);
  const invalid = !(n >= 0 && n <= 30);
  const changed = !invalid && n / 100 !== settings.feeRate;

  return (
    <>
      <PageHeader title={pick("إعدادات المنصة", "Platform settings")} sub={pick("إعدادات العرض التجريبي — محفوظة في هذا المتصفح، وكل تغيير يُسجَّل في سجل النشاط.", "Demo settings — saved in this browser; every change is recorded in the activity log.")} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-6">
          <Card>
            <SectionHeader title={pick("العمولة", "Commission")} />
            <form
              className="flex flex-wrap items-end gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (invalid || !changed) return;
                run("fee", () => api.updateSettings({ feeRate: n / 100 }), pick("حُدّثت نسبة العمولة للطلبات الجديدة", "Commission updated for new requests"));
              }}
            >
              <Field className="w-48" label={pick("نسبة عمولة المنصة (%)", "Platform fee (%)")} error={invalid ? pick("من 0 إلى 30", "Between 0 and 30") : undefined}>
                <Input type="number" inputMode="decimal" min={0} max={30} step={0.5} dir="ltr" value={fee} onChange={(e) => setFee(e.target.value)} />
              </Field>
              <Button type="submit" disabled={!changed} loading={busy("fee")}>
                {pick("حفظ", "Save")}
              </Button>
            </form>
            <p className="mt-4 text-sm leading-relaxed text-muted">
              {pick(
                `تُطبَّق على الطلبات الجديدة فقط — كل طلب يحفظ نسبته وقت إنشائه، فلا تتغير تسويات سابقة. مثال: طلب بقيمة ${money(100)} يمنح المزود ${money(100 - (invalid ? 0 : n))}.`,
                `Applies to new requests only — each request keeps the rate in force when it was created, so past settlements never change. Example: a ${money(100)} request pays the provider ${money(100 - (invalid ? 0 : n))}.`,
              )}
            </p>
          </Card>

          <Card>
            <SectionHeader title={pick("قواعد النشر", "Publishing rules")} />
            <Switch checked disabled onChange={() => {}} label={pick("اعتماد وثائق المزود قبل نشر أي خدمة", "Approve provider documents before any service is published")} description={pick("قاعدة ثابتة في منطق المنصة ولا يمكن تعطيلها.", "A fixed platform rule; it can't be turned off.")} />
            <Switch checked disabled onChange={() => {}} label={pick("إعادة المراجعة عند تعديل خدمة منشورة", "Re-review when a published service is edited")} description={pick("أي تعديل من المزود يعيد الخدمة لحالة «قيد المراجعة».", "Any provider edit sends the service back to review.")} />
          </Card>

          <Card>
            <SectionHeader title={pick("سلوك العرض التجريبي", "Demo behaviour")} />
            <Switch
              checked={settings.latency}
              onChange={(v) => run("latency", () => api.updateSettings({ latency: v }), v ? pick("تفعيل محاكاة زمن الاستجابة", "Simulated latency on") : pick("إيقاف محاكاة زمن الاستجابة", "Simulated latency off"))}
              label={pick("محاكاة زمن استجابة الخادم", "Simulate server latency")}
              description={pick("تأخير 0.3–0.5 ثانية لكل عملية حتى تظهر حالات التحميل كما ستكون مع خادم حقيقي.", "A 0.3–0.5s delay per operation so loading states behave as they will with a real server.")}
            />
          </Card>
        </div>

        <aside className="space-y-6">
          <Card>
            <SectionHeader title={pick("البيانات", "Data")} />
            <p className="text-sm leading-relaxed text-muted">{pick("تصدير الحالة الكاملة كـ JSON — الخطوة الأولى في خطة ترحيل البيانات إلى قاعدة البيانات.", "Export the full state as JSON — step one of the database migration plan.")}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  const url = URL.createObjectURL(new Blob([api.exportJSON()], { type: "application/json" }));
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = "mawrid-demo-state.json";
                  a.click();
                  URL.revokeObjectURL(url);
                }}
              >
                <Download className="size-4" />
                JSON
              </Button>
              <Button
                variant="dangerSoft"
                size="sm"
                onClick={async () => {
                  const r = await confirmAction({ title: pick("إعادة ضبط كل البيانات التجريبية؟", "Reset all demo data?"), body: pick("تعود البيانات والإعدادات للقيم الافتراضية.", "Data and settings return to their defaults."), confirmLabel: pick("إعادة الضبط", "Reset"), tone: "danger" });
                  if (r.ok) {
                    api.reset();
                    setFee("10");
                    notify(pick("أُعيدت البيانات التجريبية", "Demo data restored"));
                  }
                }}
              >
                <RotateCcw className="size-4" />
                {pick("إعادة الضبط", "Reset")}
              </Button>
            </div>
          </Card>
          <Notice tone="warning">{pick("في الإنتاج: تُعدّل هذه الإعدادات من الخادم فقط وبصلاحية «مالك المنصة»، مع تسجيل كل تغيير.", "In production these settings change server-side only, with a platform-owner permission, and every change is logged.")}</Notice>
        </aside>
      </div>
    </>
  );
}
