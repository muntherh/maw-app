"use client";

import { useLang } from "@/context/LanguageContext";
import { api } from "@/context/StoreContext";
import { useCommand } from "@/hooks/useCommand";
import { confirmAction } from "@/lib/confirm";
import type { Dispute, Provider, Resource } from "@/lib/domain/types";

/*
  إجراءات الإدارة — كل إجراء حساس يمر بتأكيد، والرفض والتعليق يتطلبان سبباً يُحفظ في سجل التدقيق
  ويظهر للطرف المعني. في الإنتاج تُنفذ هذه على الخادم فقط بعد التحقق من صلاحية المشرف.
*/
export function useAdminFlows() {
  const { pick, L } = useLang();
  const { run, busy } = useCommand();

  const reviewProvider = async (p: Provider, decision: "approve" | "reject" | "suspend") => {
    if (decision === "approve") {
      const ok = await confirmAction({
        title: pick(`اعتماد ${L(p)}؟`, `Approve ${L(p)}?`),
        body: pick("يُعتمد الحساب والوثائق، ويمكن بعدها اعتماد خدماته ونشرها. (لا تحقق حقيقي من الوثائق في العرض التجريبي.)", "The account and documents are approved; its services can then be approved and published. (No real document verification in the demo.)"),
        confirmLabel: pick("اعتماد", "Approve"),
      });
      if (ok.ok) return run("prov:" + p.id, () => api.reviewProvider(p.id, "approve"), pick("اعتُمد المزود", "Provider approved"));
      return;
    }
    const r = await confirmAction({
      title: decision === "reject" ? pick(`رفض وثائق ${L(p)}؟`, `Reject ${L(p)}'s documents?`) : pick(`تعليق ${L(p)}؟`, `Suspend ${L(p)}?`),
      body:
        decision === "reject"
          ? pick("يُطلب من المزود رفع وثيقة جديدة. يظهر السبب له.", "The provider is asked to upload a new document. The reason is shown to them.")
          : pick("تختفي كل خدماته من صفحة الاستكشاف حتى إعادة التفعيل. الطلبات الحالية لا تتأثر.", "All of its services disappear from browse until reinstated. Existing requests are unaffected."),
      confirmLabel: decision === "reject" ? pick("رفض", "Reject") : pick("تعليق", "Suspend"),
      tone: "danger",
      reason: "required",
    });
    if (r.ok) return run("prov:" + p.id, () => api.reviewProvider(p.id, decision, r.reason), decision === "reject" ? pick("رُفضت الوثائق", "Documents rejected") : pick("عُلّق المزود", "Provider suspended"));
  };

  const reviewResource = async (x: Resource, decision: "approve" | "reject" | "suspend") => {
    if (decision === "approve") return run("res:" + x.id, () => api.reviewResource(x.id, "approve"), pick("اعتُمدت الخدمة ونُشرت", "Service approved and published"));
    const r = await confirmAction({
      title: decision === "reject" ? pick(`رفض «${L(x)}»؟`, `Reject “${L(x)}”?`) : pick(`تعليق «${L(x)}»؟`, `Suspend “${L(x)}”?`),
      body: pick("تختفي الخدمة من صفحة الاستكشاف ويرى المزود السبب.", "The service is hidden from browse and the provider sees your reason."),
      confirmLabel: decision === "reject" ? pick("رفض", "Reject") : pick("تعليق", "Suspend"),
      tone: "danger",
      reason: "required",
    });
    if (r.ok) return run("res:" + x.id, () => api.reviewResource(x.id, decision, r.reason), pick("حُدّثت حالة الخدمة", "Service status updated"));
  };

  const settle = async (d: Dispute, decision: "resolve" | "decline") => {
    const refund = d.type === "refund";
    const r = await confirmAction({
      title:
        decision === "resolve"
          ? refund
            ? pick(`اعتماد استرداد الطلب ${d.orderId}؟`, `Approve refund for ${d.orderId}?`)
            : pick(`إغلاق شكوى ${d.orderId} كمعالجة؟`, `Mark the complaint on ${d.orderId} resolved?`)
          : pick(`رفض ${refund ? "طلب الاسترداد" : "الشكوى"} على ${d.orderId}؟`, `Decline the ${refund ? "refund" : "complaint"} on ${d.orderId}?`),
      body:
        decision === "resolve" && refund
          ? pick("تتحول حالة الطلب إلى «مسترد» ويُستبعد من التسويات. لا تُعاد مبالغ حقيقية في العرض التجريبي.", "The request becomes “refunded” and is excluded from settlements. No real money is returned in the demo.")
          : decision === "decline" && refund
            ? pick("يعود الطلب إلى «قيد التنفيذ».", "The request returns to “in progress”.")
            : undefined,
      confirmLabel: decision === "resolve" ? (refund ? pick("اعتماد الاسترداد", "Approve refund") : pick("تمت المعالجة", "Mark resolved")) : pick("رفض", "Decline"),
      tone: decision === "decline" ? "danger" : "primary",
      reason: decision === "decline" ? "required" : "optional",
      reasonLabel: pick("ملاحظة القرار", "Decision note"),
    });
    if (r.ok) return run("disp:" + d.id, () => api.settleDispute(d.id, decision, r.reason), pick("سُجّل القرار", "Decision recorded"));
  };

  return { busy, reviewProvider, reviewResource, settle };
}
