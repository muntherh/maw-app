"use client";

import { Download, KeyRound, RotateCcw } from "lucide-react";
import { useState } from "react";
import { Button, Card, Field, HexAvatar, Input, Notice, PageHeader, SectionHeader, Segmented, Switch } from "@/components/ui";
import { useLang } from "@/context/LanguageContext";
import { api, useStore } from "@/context/StoreContext";
import { useCommand } from "@/hooks/useCommand";
import { confirmAction } from "@/lib/confirm";
import { notify } from "@/lib/toast";

export default function AccountPage() {
  const { session, providers } = useStore();
  const { t, pick, L, lang, toggle } = useLang();
  const { run, busy } = useCommand();
  const [form, setForm] = useState({ name: session.name, email: session.email, company: session.company, phone: session.phone, city: session.city });
  const [touched, setTouched] = useState(false);
  const provider = providers.find((p) => p.id === session.providerId);
  const nameError = touched && !form.name.trim() ? pick("الاسم مطلوب", "Name is required") : undefined;
  const dirty = (Object.keys(form) as (keyof typeof form)[]).some((k) => form[k] !== session[k]);

  async function save() {
    setTouched(true);
    if (!form.name.trim()) return;
    await run("profile", () => api.updateProfile({ ...form, name: form.name.trim() }), pick("حُفظت بيانات الحساب", "Profile saved"));
  }

  function download() {
    const blob = new Blob([api.exportJSON()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `mawrid-demo-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify(pick("نُزّل ملف البيانات التجريبية", "Demo data file downloaded"));
  }

  return (
    <>
      <PageHeader title={pick("حسابي", "My account")} sub={pick("الدخول في هذه النسخة محاكاة: لا كلمة مرور ولا تحقق حقيقي، والبيانات تبقى في هذا المتصفح.", "Sign-in in this version is simulated: no password or real verification, and data stays in this browser.")} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-6">
          <Card>
            <div className="mb-6 flex items-center gap-4">
              <HexAvatar name={session.role === "provider" ? L(provider) : form.name || "?"} size={56} />
              <div>
                <div className="text-lg font-bold text-ink">{session.role === "provider" ? L(provider) : session.name || pick("حساب تجريبي", "Demo account")}</div>
                <div className="text-sm text-muted">
                  {t(session.role)} · {pick("حساب تجريبي", "Demo account")}
                </div>
              </div>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                save();
              }}
              className="space-y-5"
              noValidate
            >
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label={pick("الاسم", "Full name")} error={nameError}>
                  <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} onBlur={() => setTouched(true)} autoComplete="name" />
                </Field>
                <Field label={pick("البريد الإلكتروني", "Email")} hint={pick("لا تُرسل رسائل في النسخة التجريبية.", "No emails are sent in the demo.")}>
                  <Input type="email" dir="ltr" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} autoComplete="email" />
                </Field>
                <Field label={pick("الشركة / الجهة", "Company")} optional>
                  <Input value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} autoComplete="organization" />
                </Field>
                <Field label={pick("رقم الهاتف", "Phone")} optional>
                  <Input type="tel" dir="ltr" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+968 9XXX XXXX" autoComplete="tel" />
                </Field>
                <Field label={pick("المدينة", "City")} optional>
                  <Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} autoComplete="address-level2" />
                </Field>
              </div>
              <div className="flex items-center justify-end gap-3 border-t border-line pt-5">
                {dirty && <span className="text-xs text-muted">{pick("تغييرات غير محفوظة", "Unsaved changes")}</span>}
                <Button type="submit" loading={busy("profile")} disabled={!dirty}>
                  {pick("حفظ", "Save")}
                </Button>
              </div>
            </form>
          </Card>

          <Card>
            <SectionHeader title={pick("التفضيلات", "Preferences")} />
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
              <div>
                <div className="text-sm font-semibold text-ink">{pick("لغة الواجهة", "Interface language")}</div>
                <div className="mt-0.5 text-xs text-muted">{pick("تُحفظ على هذا الجهاز.", "Saved on this device.")}</div>
              </div>
              <Segmented label={pick("اللغة", "Language")} size="sm" value={lang} onChange={(v) => v !== lang && toggle()} options={[{ value: "ar", label: "العربية" }, { value: "en", label: "English" }]} />
            </div>
            <Switch
              checked={session.prefs.orderUpdates}
              onChange={(v) => api.updateProfile({ prefs: { ...session.prefs, orderUpdates: v } })}
              label={pick("تحديثات الطلبات", "Request updates")}
              description={pick("داخل المنصة فقط في النسخة التجريبية. البريد والرسائل النصية تحتاج تكاملاً حقيقياً.", "In-app only in the demo. Email and SMS need a real integration.")}
            />
            <Switch checked={session.prefs.messages} onChange={(v) => api.updateProfile({ prefs: { ...session.prefs, messages: v } })} label={pick("الرسائل الجديدة", "New messages")} description={pick("تنبيه عند وصول رسالة في أي طلب.", "Alert when a message arrives on any request.")} />
          </Card>
        </div>

        <aside className="space-y-6">
          <Card>
            <SectionHeader title={pick("الأمان", "Security")} />
            <p className="text-sm leading-relaxed text-muted">{pick("كلمات المرور والتحقق الثنائي تتطلب نظام مصادقة على الخادم — غير متاحة في هذه النسخة.", "Passwords and two-factor authentication need a server-side auth system — not available in this version.")}</p>
            <Button variant="secondary" size="sm" className="mt-4" disabled>
              <KeyRound className="size-4" />
              {pick("تغيير كلمة المرور", "Change password")}
            </Button>
          </Card>
          <Card>
            <SectionHeader title={pick("البيانات التجريبية", "Demo data")} />
            <p className="text-sm leading-relaxed text-muted">{pick("كل ما تفعله محفوظ في هذا المتصفح. نزّل نسخة JSON (مفيدة لترحيل البيانات لاحقاً) أو أعد البيانات الافتراضية.", "Everything you do is saved in this browser. Download a JSON copy (useful for a future migration) or restore the sample data.")}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button variant="secondary" size="sm" onClick={download}>
                <Download className="size-4" />
                {pick("تنزيل JSON", "Download JSON")}
              </Button>
              <Button
                variant="dangerSoft"
                size="sm"
                onClick={async () => {
                  const r = await confirmAction({
                    title: pick("إعادة ضبط البيانات التجريبية؟", "Reset demo data?"),
                    body: pick("تُحذف الطلبات والتعديلات التي أجريتها وتعود البيانات الافتراضية.", "Your requests and changes are removed and the sample data is restored."),
                    confirmLabel: pick("إعادة الضبط", "Reset"),
                    tone: "danger",
                  });
                  if (r.ok) {
                    api.reset();
                    notify(pick("أُعيدت البيانات التجريبية", "Demo data restored"));
                  }
                }}
              >
                <RotateCcw className="size-4" />
                {pick("إعادة الضبط", "Reset")}
              </Button>
            </div>
          </Card>
          <Notice>{t("demoAuth")}</Notice>
        </aside>
      </div>
    </>
  );
}
