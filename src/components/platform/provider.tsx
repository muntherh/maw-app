"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Field, Input, Modal, Notice, Select } from "@/components/ui";
import { actions, useStore } from "@/context/StoreContext";
import { useLang } from "@/context/LanguageContext";
import type { Resource } from "@/data/seed";
import { notify } from "@/lib/toast";

export function useCurrentProvider() {
  const s = useStore();
  const p = s.providers.find((x) => x.id === s.session.providerId) ?? s.providers[0];
  return {
    p,
    orders: s.orders.filter((o) => o.providerId === p.id),
    resources: s.resources.filter((r) => r.providerId === p.id),
  };
}

// اختيار حساب المزود في العرض التجريبي (نفس قائمة «حساب المزود» في النموذج الأولي)
export function ProviderSwitcher() {
  const { providers, session } = useStore();
  const { t, L } = useLang();
  return (
    <label className="flex items-center gap-2 text-xs font-medium text-muted">
      {t("myProvider")}
      <Select value={session.providerId} onChange={(e) => actions.selectProvider(e.target.value)} className="h-9 w-52">
        {providers.map((p) => (
          <option key={p.id} value={p.id}>
            {L(p)}
          </option>
        ))}
      </Select>
    </label>
  );
}

export function ResourceModal({ open, onClose, editing }: { open: boolean; onClose: () => void; editing?: Resource }) {
  const { t, pick } = useLang();
  const { p } = useCurrentProvider();
  const [form, setForm] = useState({ ar: "", en: "", price: "18", city: "مسقط" });
  const [seen, setSeen] = useState<string | undefined>(undefined);

  // عند فتح النافذة لمورد مختلف نملأ الحقول ببياناته
  const key = open ? (editing?.id ?? "new") : undefined;
  if (key !== seen) {
    setSeen(key);
    if (open) setForm({ ar: editing?.ar ?? "", en: editing?.en ?? "", price: String(editing?.price ?? 18), city: editing?.city ?? "مسقط" });
  }

  function save() {
    const price = Number(form.price);
    if (!form.ar.trim() || !form.en.trim() || !(price > 0) || !form.city.trim()) {
      notify(pick("أكمل الحقول المطلوبة", "Fill required fields"));
      return;
    }
    actions.saveResource({ id: editing?.id, ar: form.ar.trim(), en: form.en.trim(), price, city: form.city.trim() });
    onClose();
    notify(t("pendingDocs"));
  }

  return (
    <Modal open={open} onClose={onClose} title={editing ? t("edit") : t("createResource")}>
      <div className="space-y-4">
        <Field label={`${t("serviceDetails")} (AR)`}>
          <Input value={form.ar} onChange={(e) => setForm({ ...form, ar: e.target.value })} />
        </Field>
        <Field label={`${t("serviceDetails")} (EN)`}>
          <Input value={form.en} onChange={(e) => setForm({ ...form, en: e.target.value })} dir="ltr" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t("categories")}>
            <Input value={t(p.type)} disabled />
          </Field>
          <Field label={`${t("price")} (OMR)`}>
            <Input type="number" min={0.1} step={0.1} value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
          </Field>
        </div>
        <Field label={t("city")}>
          <Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
        </Field>
        <Notice>{t("pendingDocs")}</Notice>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            {t("close")}
          </Button>
          <Button onClick={save}>{t("save")}</Button>
        </div>
      </div>
    </Modal>
  );
}
