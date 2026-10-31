"use client";

import { ArrowLeft, ArrowRight, FileWarning, ShieldCheck, Hourglass } from "lucide-react";
import { useState } from "react";
import { Button, ButtonLink, Drawer, Field, Input, Notice, Textarea } from "@/components/ui";
import { useLang } from "@/context/LanguageContext";
import { api, useStore } from "@/context/StoreContext";
import { useCommand } from "@/hooks/useCommand";
import { providerVerified } from "@/lib/domain/rules";
import type { Resource } from "@/lib/domain/types";

export function useCurrentProvider() {
  const s = useStore();
  const p = s.providers.find((x) => x.id === s.session.providerId) ?? s.providers[0];
  return {
    p,
    orders: s.orders.filter((o) => o.providerId === p.id),
    resources: s.resources.filter((r) => r.providerId === p.id),
    verified: providerVerified(p),
  };
}

/** حالة اعتماد المزود والخطوة التالية — تظهر أعلى لوحات المزود حتى يكتمل الاعتماد */
export function VerificationBanner() {
  const { p, verified } = useCurrentProvider();
  const { pick, isAr } = useLang();
  const Arrow = isAr ? ArrowLeft : ArrowRight;
  if (verified) return null;
  const state =
    p.status === "suspended"
      ? { tone: "danger" as const, icon: FileWarning, text: pick(`الحساب معلّق من الإدارة: ${p.note ?? ""}`, `Account suspended by admin: ${p.note ?? ""}`) }
      : p.doc === "rejected" || p.status === "rejected"
        ? { tone: "danger" as const, icon: FileWarning, text: pick(`رُفضت الوثائق: ${p.note ?? ""} — ارفع وثيقة جديدة لإعادة المراجعة.`, `Documents rejected: ${p.note ?? ""} — upload a new document for re-review.`) }
        : p.doc === "submitted"
          ? { tone: "info" as const, icon: Hourglass, text: pick("وثائقك قيد مراجعة الإدارة. لن تظهر خدماتك للعملاء قبل الاعتماد.", "Your documents are under admin review. Your services stay hidden until approved.") }
          : { tone: "warning" as const, icon: ShieldCheck, text: pick("ارفع السجل التجاري أو الهوية لبدء المراجعة.", "Upload your commercial registration or ID to start the review.") };
  return (
    <Notice
      tone={state.tone}
      className="mb-6"
      action={
        <ButtonLink href="/provider/documents" variant="secondary" size="xs">
          {pick("الوثائق", "Documents")}
          <Arrow className="size-3.5" />
        </ButtonLink>
      }
    >
      {state.text}
    </Notice>
  );
}

type Form = { ar: string; en: string; price: string; city: string; cityEn: string; descAr: string; descEn: string };

/** درج إضافة/تعديل خدمة — أي حفظ يعيد الخدمة لمراجعة الإدارة */
export function ResourceDrawer({ open, onClose, editing }: { open: boolean; onClose: () => void; editing?: Resource }) {
  const { pick, t } = useLang();
  const { p } = useCurrentProvider();
  const { run, busy } = useCommand();
  const empty: Form = { ar: "", en: "", price: "", city: p.city, cityEn: p.cityEn, descAr: "", descEn: "" };
  const [form, setForm] = useState<Form>(empty);
  const [touched, setTouched] = useState(false);
  const [seen, setSeen] = useState<string | undefined>(undefined);

  // عند فتح الدرج لمورد مختلف نملأ الحقول ببياناته
  const key = open ? (editing?.id ?? "new") : undefined;
  if (key !== seen) {
    setSeen(key);
    setTouched(false);
    if (open)
      setForm(
        editing
          ? { ar: editing.ar, en: editing.en, price: String(editing.price), city: editing.city, cityEn: editing.cityEn, descAr: editing.descAr, descEn: editing.descEn }
          : empty,
      );
  }

  const price = Number(form.price);
  const errors = {
    ar: !form.ar.trim() ? pick("الاسم بالعربية مطلوب", "Arabic name is required") : undefined,
    en: !form.en.trim() ? pick("الاسم بالإنجليزية مطلوب", "English name is required") : undefined,
    price: !(price > 0) ? pick("أدخل سعراً أكبر من صفر", "Enter a price above zero") : price > 10000 ? pick("السعر أعلى من المسموح في العرض", "Price is above the demo limit") : undefined,
    city: !form.city.trim() ? pick("المدينة مطلوبة", "City is required") : undefined,
  };
  const err = (k: keyof typeof errors) => (touched ? errors[k] : undefined);

  async function save() {
    setTouched(true);
    if (Object.values(errors).some(Boolean)) return;
    const r = await run(
      "save-resource",
      () => api.saveResource({ id: editing?.id, ar: form.ar, en: form.en, price, city: form.city, cityEn: form.cityEn, descAr: form.descAr, descEn: form.descEn }),
      editing ? pick("حُفظ التعديل — الخدمة بانتظار اعتماد الإدارة", "Saved — the service is awaiting admin approval") : pick("أُضيفت الخدمة — بانتظار اعتماد الإدارة", "Service added — awaiting admin approval"),
    );
    if (r.ok) onClose();
  }

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={editing ? pick("تعديل الخدمة", "Edit service") : pick("خدمة جديدة", "New service")}
      subtitle={`${t(p.type)} · ${pick("الفئة تتبع مجال المزود", "Category follows your provider type")}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t("close")}
          </Button>
          <Button onClick={save} loading={busy("save-resource")}>
            {pick("حفظ وإرسال للمراجعة", "Save & send for review")}
          </Button>
        </>
      }
    >
      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
        noValidate
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label={pick("الاسم بالعربية", "Name (Arabic)")} error={err("ar")}>
            <Input dir="rtl" lang="ar" value={form.ar} maxLength={80} onChange={(e) => setForm({ ...form, ar: e.target.value })} />
          </Field>
          <Field label={pick("الاسم بالإنجليزية", "Name (English)")} error={err("en")}>
            <Input dir="ltr" lang="en" value={form.en} maxLength={80} onChange={(e) => setForm({ ...form, en: e.target.value })} />
          </Field>
        </div>
        <Field label={pick("السعر (ر.ع) لكل وحدة في اليوم", "Price (OMR) per unit per day")} error={err("price")} hint={pick("تُخصم عمولة المنصة من مستحقاتك ولا تُضاف على العميل.", "The platform fee is deducted from your payout, never added for the customer.")}>
          <Input type="number" inputMode="decimal" min={0.1} step={0.5} dir="ltr" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label={pick("المدينة (عربي)", "City (Arabic)")} error={err("city")}>
            <Input dir="rtl" lang="ar" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
          </Field>
          <Field label={pick("المدينة (إنجليزي)", "City (English)")} optional>
            <Input dir="ltr" lang="en" value={form.cityEn} onChange={(e) => setForm({ ...form, cityEn: e.target.value })} />
          </Field>
        </div>
        <Field label={pick("الوصف بالعربية", "Description (Arabic)")} optional>
          <Textarea dir="rtl" lang="ar" rows={3} maxLength={300} value={form.descAr} onChange={(e) => setForm({ ...form, descAr: e.target.value })} />
        </Field>
        <Field label={pick("الوصف بالإنجليزية", "Description (English)")} optional>
          <Textarea dir="ltr" lang="en" rows={3} maxLength={300} value={form.descEn} onChange={(e) => setForm({ ...form, descEn: e.target.value })} />
        </Field>
        <Notice>{pick("كل إضافة أو تعديل يُراجع من الإدارة قبل ظهوره للعملاء.", "Every addition or edit is reviewed by the platform team before customers see it.")}</Notice>
      </form>
    </Drawer>
  );
}
