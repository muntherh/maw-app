"use client";

import { ArrowLeft, ArrowRight, FileWarning, ShieldCheck, Hourglass } from "lucide-react";
import { useState } from "react";
import { Button, ButtonLink, Drawer, Field, Input, Notice, Textarea, Select } from "@/components/ui";
import { useLang } from "@/context/LanguageContext";
import { api, useStore } from "@/context/StoreContext";
import { useCommand } from "@/hooks/useCommand";
import { providerVerified } from "@/lib/domain/rules";
import { validWarehouse, validCoordinates, validPhotoUrl } from "@/lib/domain/discovery";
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

type Form = { ar: string; en: string; price: string; city: string; cityEn: string; descAr: string; descEn: string; totalArea: string; availableArea: string; areaPerUnit: string; lat: string; lng: string; photoUrls: string; photoKind: "real" | "ai" };

/** درج إضافة/تعديل خدمة — أي حفظ يعيد الخدمة لمراجعة الإدارة */
export function ResourceDrawer({ open, onClose, editing }: { open: boolean; onClose: () => void; editing?: Resource }) {
  const { pick, t } = useLang();
  const { p } = useCurrentProvider();
  const { run, busy } = useCommand();
  const empty: Form = { ar: "", en: "", price: "", city: p.city, cityEn: p.cityEn, descAr: "", descEn: "", totalArea: "", availableArea: "", areaPerUnit: "1", lat: "", lng: "", photoUrls: "", photoKind: "real" };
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
          ? { totalArea: String(editing.warehouse?.totalArea ?? ""), availableArea: String(editing.warehouse?.availableArea ?? ""), areaPerUnit: String(editing.warehouse?.areaPerUnit ?? 1), lat: String(editing.coordinates?.lat ?? ""), lng: String(editing.coordinates?.lng ?? ""), photoUrls: editing.photos?.map(p => p.url).join("\n") ?? "", photoKind: editing.photos?.[0]?.kind ?? "real", ar: editing.ar, en: editing.en, price: String(editing.price), city: editing.city, cityEn: editing.cityEn, descAr: editing.descAr, descEn: editing.descEn }
          : empty,
      );
  }

  const price = Number(form.price);
  const warehouse = p.type === "storage" ? { totalArea: Number(form.totalArea), availableArea: Number(form.availableArea), areaPerUnit: Number(form.areaPerUnit) } : undefined;
  const coordinates = form.lat || form.lng ? { lat: form.lat.trim() ? Number(form.lat) : NaN, lng: form.lng.trim() ? Number(form.lng) : NaN } : undefined;
  const photos = form.photoUrls.split("\n").map(url => url.trim()).filter(Boolean).map(url => ({ url, kind: editing?.photos?.find(photo => photo.url === url)?.kind ?? form.photoKind }));
  const errors = {
    warehouse: p.type === "storage" && (!form.totalArea || !form.availableArea || !validWarehouse(warehouse)) ? pick("أدخل مساحة كلية صحيحة ومتاحة لا تتجاوزها، ومساحة وحدة تسعير صحيحة.", "Enter valid total, available and pricing unit areas; available cannot exceed total.") : undefined,
    coordinates: coordinates && !validCoordinates(coordinates) ? pick("أدخل خط عرض من ‎-90 إلى 90 وخط طول من ‎-180 إلى 180.", "Latitude must be -90 to 90 and longitude -180 to 180.") : undefined,
    photos: photos.length > 5 || photos.some(p => !validPhotoUrl(p.url)) ? pick("أضف حتى 5 روابط صور HTTPS، كل رابط في سطر.", "Use up to five HTTPS image URLs, one per line.") : undefined,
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
      () => api.saveResource({ id: editing?.id, warehouse, coordinates, photos, ar: form.ar, en: form.en, price, city: form.city, cityEn: form.cityEn, descAr: form.descAr, descEn: form.descEn }),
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
        {p.type === "storage" && <div className="space-y-4 rounded-xl bg-canvas p-4">
          <Field label={pick("المساحة الكلية للمستودع (م²)", "Total warehouse area (m²)")} error={err("warehouse")}><Input type="number" min="1" max="100000" value={form.totalArea} onChange={e => setForm({ ...form, totalArea: e.target.value })} /></Field>
          <Field label={pick("المساحة المتاحة (م²)", "Available area (m²)")}><Input type="number" min="0" max={form.totalArea} value={form.availableArea} onChange={e => setForm({ ...form, availableArea: e.target.value })} /></Field>
          <Field label={pick("مساحة وحدة التسعير (م²)", "Area per pricing unit (m²)")} hint={pick("مثال: 1 يعني السعر لكل متر مربع في اليوم. 10 يعني السعر لكل 10 أمتار مربعة.", "1 means price per square metre per day; 10 means per 10 square metres.")}><Input type="number" min="1" value={form.areaPerUnit} onChange={e => setForm({ ...form, areaPerUnit: e.target.value })} /></Field>
        </div>}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={pick("خط العرض GPS", "GPS latitude")} optional error={err("coordinates")}><Input type="number" step="any" min="-90" max="90" value={form.lat} onChange={e => setForm({ ...form, lat: e.target.value })} /></Field>
          <Field label={pick("خط الطول GPS", "GPS longitude")} optional><Input type="number" step="any" min="-180" max="180" value={form.lng} onChange={e => setForm({ ...form, lng: e.target.value })} /></Field>
        </div>
        <Field label={pick("روابط الصور — حتى 5 صور", "Image URLs — up to five")} optional error={err("photos")} hint={pick("كل رابط HTTPS في سطر. استخدم صورًا تملك حق استخدامها.", "One HTTPS URL per line. Use images you have permission to use.")}><Textarea dir="ltr" rows={3} value={form.photoUrls} onChange={e => setForm({ ...form, photoUrls: e.target.value })} /></Field>
        <Field label={pick("نوع الصور الجديدة", "New image type")}><Select value={form.photoKind} onChange={e => setForm({ ...form, photoKind: e.target.value as "real" | "ai" })}><option value="real">{pick("صور حقيقية للموقع", "Real property photos")}</option><option value="ai">{pick("تصور توضيحي بالذكاء الاصطناعي", "AI-generated illustrations")}</option></Select></Field>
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
