import type { Activity, ActivityType, Role } from "@/lib/domain/types";
import { chatHref, orderHref } from "@/lib/routes";

/*
  وصف أحداث سجل النشاط بلغتين — للإشعارات وسجل التدقيق في الإدارة.
  الوصف يُبنى وقت العرض من نوع الحدث، فلا تُخزَّن نصوص مترجمة في البيانات.
*/

type T = { ar: string; en: string };

const TEXT: Record<ActivityType, (ref: string) => T> = {
  "order.created": (r) => ({ ar: `طلب جديد ${r}`, en: `New request ${r}` }),
  "order.accepted": (r) => ({ ar: `قبل المزود الطلب ${r} — بانتظار الدفع`, en: `Provider accepted ${r} — awaiting payment` }),
  "order.rejected": (r) => ({ ar: `اعتذر المزود عن الطلب ${r}`, en: `Provider declined ${r}` }),
  "order.paid": (r) => ({ ar: `سُجّل دفع تجريبي للطلب ${r}`, en: `Demo payment recorded for ${r}` }),
  "order.completed": (r) => ({ ar: `اكتمل الطلب ${r} — يمكنك تقييمه`, en: `${r} completed — ready for review` }),
  "order.cancelled": (r) => ({ ar: `ألغى العميل الطلب ${r}`, en: `Customer cancelled ${r}` }),
  "order.refund_requested": (r) => ({ ar: `طلب استرداد للطلب ${r}`, en: `Refund requested for ${r}` }),
  "order.refunded": (r) => ({ ar: `اعتُمد استرداد تجريبي للطلب ${r}`, en: `Demo refund approved for ${r}` }),
  "order.reviewed": (r) => ({ ar: `تقييم جديد على الطلب ${r}`, en: `New review on ${r}` }),
  "message.sent": (r) => ({ ar: `رسالة جديدة في الطلب ${r}`, en: `New message on ${r}` }),
  "dispute.opened": (r) => ({ ar: `شكوى جديدة على الطلب ${r}`, en: `Complaint opened on ${r}` }),
  "dispute.resolved": (r) => ({ ar: `عولجت الشكوى/الاسترداد على ${r}`, en: `Dispute on ${r} resolved` }),
  "dispute.declined": (r) => ({ ar: `رُفض طلب الشكوى/الاسترداد على ${r}`, en: `Dispute on ${r} declined` }),
  "provider.registered": () => ({ ar: "تسجيل مزود جديد", en: "New provider registered" }),
  "provider.document_submitted": () => ({ ar: "وثائق مزود بانتظار المراجعة", en: "Provider documents awaiting review" }),
  "provider.approved": () => ({ ar: "اعتُمد حساب المزود ووثائقه", en: "Provider account and documents approved" }),
  "provider.rejected": () => ({ ar: "رُفضت وثائق المزود", en: "Provider documents rejected" }),
  "provider.suspended": () => ({ ar: "عُلّق حساب المزود", en: "Provider account suspended" }),
  "resource.created": () => ({ ar: "خدمة جديدة بانتظار الاعتماد", en: "New service awaiting approval" }),
  "resource.updated": () => ({ ar: "تعديل خدمة بانتظار الاعتماد", en: "Service edit awaiting approval" }),
  "resource.approved": () => ({ ar: "اعتُمدت الخدمة ونُشرت", en: "Service approved and published" }),
  "resource.rejected": () => ({ ar: "رُفضت الخدمة", en: "Service rejected" }),
  "resource.suspended": () => ({ ar: "عُلّقت الخدمة", en: "Service suspended" }),
  "resource.paused": () => ({ ar: "أوقف المزود عرض خدمة مؤقتاً", en: "Provider paused a service" }),
  "resource.resumed": () => ({ ar: "أعاد المزود عرض خدمة", en: "Provider resumed a service" }),
  "availability.updated": () => ({ ar: "تحديث أيام التوفر في التقويم", en: "Calendar availability updated" }),
  "settings.updated": () => ({ ar: "تحديث إعدادات المنصة", en: "Platform settings updated" }),
};

export const describe = (e: Activity): T => TEXT[e.type](e.ref);

/** أين يأخذ الإشعار المستخدم عند النقر */
export function activityHref(e: Activity, role: Role): string {
  if (e.type.startsWith("order.") || e.type.startsWith("dispute.")) {
    if (role === "admin" && (e.type.startsWith("dispute.") || e.type === "order.refund_requested")) return "/admin/disputes";
    return orderHref(e.ref);
  }
  if (e.type === "message.sent") return chatHref(e.ref);
  if (e.type.startsWith("provider.")) return role === "admin" ? "/admin/providers" : "/provider/documents";
  if (e.type.startsWith("resource.")) return role === "admin" ? "/admin/resources" : "/provider/resources";
  if (e.type === "availability.updated") return role === "admin" ? "/admin/audit" : "/provider/calendar";
  return role === "admin" ? "/admin/audit" : "/";
}

export const ACTOR: Record<Role, T> = {
  client: { ar: "العميل", en: "Customer" },
  provider: { ar: "المزود", en: "Provider" },
  admin: { ar: "الإدارة", en: "Admin" },
};
