import { PLATFORM_FEE, type Order, type OrderStatus, type Provider, type Resource } from "@/data/seed";

// قيمة الطلب = سعر المورد × الكمية × الأيام. العمولة تُخصم من المزود ولا تضاف على العميل.
export function orderBase(o: Pick<Order, "qty" | "days">, r: Resource | undefined) {
  return (r?.price ?? 0) * o.qty * o.days;
}

export const commission = (amount: number) => amount * PLATFORM_FEE;
export const providerNet = (amount: number) => amount * (1 - PLATFORM_FEE);

// المورد يظهر للعملاء فقط إذا اعتُمد هو ومزوده ووثائق المزود
export function isVisible(r: Resource, p: Provider | undefined) {
  return r.status === "approved" && p?.status === "approved" && p?.doc === "approved";
}

export type Tone = "green" | "amber" | "red" | "blue";

export function statusTone(s: string): Tone {
  if (["approved", "completed", "in_progress", "refunded"].includes(s)) return "green";
  if (["pending", "pending_provider", "awaiting_payment", "refund_pending", "submitted"].includes(s)) return "amber";
  if (["rejected", "cancelled", "not_submitted"].includes(s)) return "red";
  return "blue";
}

export const ACTIVE_STATUSES: OrderStatus[] = ["pending_provider", "awaiting_payment", "in_progress"];

export const TIMELINE = [
  { ar: "إنشاء الطلب", en: "Request created" },
  { ar: "موافقة المزود", en: "Provider accepted" },
  { ar: "الدفع", en: "Payment" },
  { ar: "بدء التنفيذ", en: "Service started" },
  { ar: "إتمام الخدمة", en: "Completed" },
];

// عدد مراحل الخط الزمني المكتملة لكل حالة
export function timelineDone(s: OrderStatus) {
  return { pending_provider: 1, awaiting_payment: 2, in_progress: 4, completed: 5 }[s as string] ?? 1;
}

export const today = () => new Date().toISOString().slice(0, 10);
