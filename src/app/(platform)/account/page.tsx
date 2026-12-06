"use client";

import { ChevronLeft, Download, FileLock2, KeyRound, LogOut, RotateCcw, ScrollText, Share2, Trash2, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Button, Card, Field, HexAvatar, Input, Notice, Segmented, Switch } from "@/components/ui";
import { useLang } from "@/context/LanguageContext";
import { api, useStore } from "@/context/StoreContext";
import { useCommand } from "@/hooks/useCommand";
import { confirmAction } from "@/lib/confirm";
import { haptic, shareLink } from "@/lib/native";
import { notify } from "@/lib/toast";

/* صفحة الحساب بنمط إعدادات التطبيقات: بطاقة الملف، ثم مجموعات صفوف واضحة.
   حذف الحساب متاح من داخل التطبيق (متطلب Apple)، وفي النسخة التجريبية يمسح بيانات هذا الجهاز فقط. */

function Group({ title, children, footer }: { title?: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <section>
      {title && <h2 className="mb-2 px-4 text-[12px] font-semibold text-muted">{title}</h2>}
      <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">{children}</div>
      {footer && <p className="mt-2 px-4 text-[12px] leading-relaxed text-muted">{footer}</p>}
    </section>
  );
}

type RowProps = { icon: LucideIcon; label: string; hint?: string; tone?: "default" | "danger"; disabled?: boolean } & ({ href: string; onClick?: never } | { onClick: () => void; href?: never });

function Row({ icon: Icon, label, hint, tone = "default", disabled, ...act }: RowProps) {
  const danger = tone === "danger";
  const body = (
    <>
      <span className={`grid size-8 shrink-0 place-items-center rounded-[10px] ${danger ? "bg-danger-50 text-danger-600" : "bg-navy-50 text-navy-700"}`}>
        <Icon className="size-[17px]" aria-hidden />
      </span>
      <span className="min-w-0 flex-1 text-start">
        <span className={`block truncate text-[15px] font-medium ${danger ? "text-danger-600" : "text-ink"}`}>{label}</span>
        {hint && <span className="block truncate text-[12px] text-muted">{hint}</span>}
      </span>
      {"href" in act && act.href && <ChevronLeft className="size-4 shrink-0 text-subtle ltr:-scale-x-100" aria-hidden />}
    </>
  );
  const cls = `flex min-h-14 w-full items-center gap-3 px-4 py-2.5 transition-colors active:bg-sunken disabled:opacity-50 ${disabled ? "" : "hover:bg-canvas"}`;
  if ("href" in act && act.href)
    return (
      <Link href={act.href} onClick={() => haptic()} className={cls}>
        {body}
      </Link>
    );
  return (
    <button type="button" onClick={act.onClick} disabled={disabled} className={cls}>
      {body}
    </button>
  );
}

export default function AccountPage() {
  const { session, providers } = useStore();
  const { t, pick, L, lang, toggle } = useLang();
  const { run, busy } = useCommand();
  const router = useRouter();
  const [form, setForm] = useState({ name: session.name, email: session.email, company: session.company, phone: session.phone, city: session.city });
  const [touched, setTouched] = useState(false);
  const provider = providers.find((p) => p.id === session.providerId);
  const nameError = touched && !form.name.trim() ? pick("الاسم مطلوب", "Name is required") : undefined;
  const dirty = (Object.keys(form) as (keyof typeof form)[]).some((k) => form[k] !== session[k]);
  const displayName = session.role === "provider" ? L(provider) : session.name || pick("حساب تجريبي", "Demo account");

  async function save() {
    setTouched(true);
    if (!form.name.trim()) return;
    await run("profile", () => api.updateProfile({ ...form, name: form.name.trim() }), pick("حُفظت بيانات الحساب", "Profile saved"));
    haptic("success");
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

  async function share() {
    haptic();
    const r = await shareLink({ title: pick("مَورِد", "MAWRID"), text: pick("موظفون، نقل، وتخزين في عُمان — من مزودين تُراجع وثائقهم.", "Staff, transport and storage in Oman — from document-checked providers."), path: "/" });
    if (r === "copied") notify(pick("نُسخ الرابط", "Link copied"));
  }

  async function reset() {
    const r = await confirmAction({
      title: pick("إعادة ضبط البيانات التجريبية؟", "Reset demo data?"),
      body: pick("تُحذف الطلبات والتعديلات التي أجريتها وتعود البيانات الافتراضية. تبقى مسجلاً.", "Your requests and changes are removed and the sample data is restored. You stay signed in."),
      confirmLabel: pick("إعادة الضبط", "Reset"),
      tone: "danger",
    });
    if (!r.ok) return;
    api.reset();
    haptic("success");
    notify(pick("أُعيدت البيانات التجريبية", "Demo data restored"));
  }

  function signOut() {
    haptic();
    api.signOut();
    router.push("/login");
  }

  async function deleteAccount() {
    haptic("warning");
    const r = await confirmAction({
      title: pick("حذف الحساب نهائياً؟", "Delete your account?"),
      body: pick(
        "يُحذف ملفك الشخصي وكل طلباتك ومحادثاتك وتقييماتك من هذا الجهاز، ويُسجَّل خروجك. لا يمكن التراجع. (النسخة التجريبية لا تحفظ بيانات على أي خادم.)",
        "Your profile and all requests, messages and reviews are deleted from this device and you are signed out. This cannot be undone. (The demo stores no data on any server.)",
      ),
      confirmLabel: pick("حذف الحساب", "Delete account"),
      tone: "danger",
    });
    if (!r.ok) return;
    api.deleteAccount();
    notify(pick("حُذف الحساب وكل بياناته من هذا الجهاز", "Account and all its data deleted from this device"));
    router.replace("/login");
  }

  return (
    <div className="mx-auto max-w-2xl space-y-7">
      {/* بطاقة الملف */}
      <div className="flex flex-col items-center pt-2 text-center">
        <HexAvatar name={session.role === "provider" ? L(provider) : form.name || "?"} size={76} tone={session.role === "admin" ? "teal" : "navy"} />
        <h1 className="type-title mt-3 text-2xl text-ink">{displayName}</h1>
        <p className="mt-1 text-sm text-muted">
          {t(session.role)} · {pick("حساب تجريبي", "Demo account")}
        </p>
      </div>

      <section>
        <h2 className="mb-2 px-4 text-[12px] font-semibold text-muted">{pick("المعلومات الشخصية", "Personal details")}</h2>
        <Card>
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
      </section>

      <section>
        <h2 className="mb-2 px-4 text-[12px] font-semibold text-muted">{pick("التفضيلات", "Preferences")}</h2>
        <Card>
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
      </section>

      <Group title={pick("الدعم والخصوصية", "Support & privacy")}>
        <Row icon={FileLock2} label={pick("سياسة الخصوصية", "Privacy policy")} hint={pick("ما نحفظه وأين", "What we store and where")} href="/privacy" />
        <Row icon={ScrollText} label={pick("نطاق النسخة التجريبية", "Demo scope")} hint={pick("ما يعمل فعلاً وما يحتاج خادماً", "What works and what needs a backend")} href="/policies" />
        <Row icon={Share2} label={pick("مشاركة مَورِد", "Share MAWRID")} onClick={share} />
      </Group>

      <Group title={pick("الأمان", "Security")} footer={pick("كلمات المرور والتحقق الثنائي تتطلب نظام مصادقة على الخادم — غير متاحة في هذه النسخة.", "Passwords and two-factor authentication need a server-side auth system — not available in this version.")}>
        <Row icon={KeyRound} label={pick("تغيير كلمة المرور", "Change password")} hint={pick("غير متاح في النسخة التجريبية", "Not available in the demo")} onClick={() => {}} disabled />
      </Group>

      <Group title={pick("البيانات التجريبية", "Demo data")} footer={pick("كل ما تفعله محفوظ على هذا الجهاز فقط.", "Everything you do is saved on this device only.")}>
        <Row icon={Download} label={pick("تنزيل نسخة JSON", "Download a JSON copy")} onClick={download} />
        <Row icon={RotateCcw} label={pick("إعادة ضبط البيانات التجريبية", "Reset demo data")} onClick={reset} />
      </Group>

      <Group>
        <Row icon={LogOut} label={t("signOut")} onClick={signOut} />
        <Row icon={Trash2} label={pick("حذف الحساب", "Delete account")} hint={pick("يمسح ملفك وكل بياناتك من هذا الجهاز", "Erases your profile and all data on this device")} tone="danger" onClick={deleteAccount} />
      </Group>

      <Notice>{t("demoAuth")}</Notice>
    </div>
  );
}
