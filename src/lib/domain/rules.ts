import type { Order, OrderStatus, Provider, Resource, Role } from "./types.ts";

/* ———————————————— آلة حالات الطلب ———————————————— */

export type OrderAction = "accept" | "reject" | "pay" | "complete" | "cancel" | "refund" | "declineRefund" | "rate";

type Edge = { to: OrderStatus | ((o: Order) => OrderStatus); roles: Role[] };

/**
 * كل انتقال مسموح به في دورة حياة الطلب، ومن يملك صلاحية تنفيذه.
 * هذا الجدول هو العقد الذي يجب أن يطبقه الخادم لاحقاً (انظر قسم التحقق في وثيقة قاعدة البيانات).
 */
export const TRANSITIONS: Record<OrderStatus, Partial<Record<OrderAction, Edge>>> = {
  pending_provider: {
    accept: { to: "awaiting_payment", roles: ["provider"] },
    reject: { to: "rejected", roles: ["provider"] },
    cancel: { to: "cancelled", roles: ["client"] },
  },
  awaiting_payment: {
    pay: { to: "in_progress", roles: ["client"] },
    cancel: { to: "cancelled", roles: ["client"] },
  },
  in_progress: {
    complete: { to: "completed", roles: ["provider"] },
    // الطلب المدفوع لا يُلغى مباشرة: يتحول إلى طلب استرداد تراجعه الإدارة
    cancel: { to: (o) => (o.paid ? "refund_pending" : "cancelled"), roles: ["client"] },
  },
  refund_pending: {
    refund: { to: "refunded", roles: ["admin"] },
    declineRefund: { to: "in_progress", roles: ["admin"] },
  },
  completed: {
    rate: { to: "completed", roles: ["client"] },
  },
  cancelled: {},
  rejected: {},
  refunded: {},
};

export function can(o: Order, action: OrderAction, role: Role) {
  const edge = TRANSITIONS[o.status][action];
  if (!edge || !edge.roles.includes(role)) return false;
  if (action === "rate") return !o.review;
  return true;
}

export function nextStatus(o: Order, action: OrderAction): OrderStatus | null {
  const edge = TRANSITIONS[o.status][action];
  if (!edge) return null;
  return typeof edge.to === "function" ? edge.to(o) : edge.to;
}

/** الإجراءات المتاحة لهذا الدور على هذا الطلب، بالترتيب المقترح للعرض */
export function availableActions(o: Order, role: Role): OrderAction[] {
  return (Object.keys(TRANSITIONS[o.status]) as OrderAction[]).filter((a) => can(o, a, role));
}

export const ACTIVE_STATUSES: OrderStatus[] = ["pending_provider", "awaiting_payment", "in_progress"];
export const CLOSED_STATUSES: OrderStatus[] = ["completed", "cancelled", "rejected", "refunded"];

/** تصنيف دلالي للحالة يحدد لون الشارة: من ينتظر من؟ */
export type Tone = "action" | "waiting" | "progress" | "success" | "neutral" | "danger";

export function statusTone(s: string): Tone {
  switch (s) {
    case "awaiting_payment":
      return "action";
    case "pending_provider":
    case "pending":
    case "submitted":
    case "refund_pending":
      return "waiting";
    case "in_progress":
      return "progress";
    case "completed":
    case "approved":
    case "refunded":
    case "resolved":
      return "success";
    case "rejected":
    case "suspended":
    case "declined":
      return "danger";
    default:
      return "neutral";
  }
}

/** مراحل الخط الزمني القياسي للطلب */
export const MILESTONES: { status: OrderStatus; ar: string; en: string }[] = [
  { status: "pending_provider", ar: "إرسال الطلب", en: "Request sent" },
  { status: "awaiting_payment", ar: "تأكيد المزود", en: "Provider confirmed" },
  { status: "in_progress", ar: "تسجيل الدفع (تجريبي)", en: "Payment recorded (demo)" },
  { status: "completed", ar: "إتمام الخدمة", en: "Service completed" },
];

/** كم مرحلة اكتملت من الخط الزمني القياسي */
export function milestoneIndex(s: OrderStatus) {
  return { pending_provider: 0, awaiting_payment: 1, in_progress: 2, refund_pending: 2, completed: 3 }[s as string] ?? -1;
}

/* ———————————————— الظهور والاعتماد ———————————————— */

export const providerVerified = (p: Provider | undefined) => p?.status === "approved" && p?.doc === "approved";

/** المورد يظهر للعملاء فقط إذا اعتُمد هو ومزوده ووثائق المزود، ولم يوقفه المزود */
export function isVisible(r: Resource, p: Provider | undefined) {
  return r.status === "approved" && r.active && providerVerified(p);
}

/* ———————————————— التسعير ———————————————— */

/** قيمة الطلب = سعر الوحدة (وقت الطلب) × الكمية × الأيام. العمولة تُخصم من المزود ولا تضاف على العميل. */
export const orderTotal = (o: Pick<Order, "qty" | "days" | "unitPrice">) => round3(o.unitPrice * o.qty * o.days);
export const orderCommission = (o: Pick<Order, "qty" | "days" | "unitPrice" | "feeRate">) => round3(orderTotal(o) * o.feeRate);
export const orderNet = (o: Pick<Order, "qty" | "days" | "unitPrice" | "feeRate">) => round3(orderTotal(o) - orderCommission(o));

/** هل يُحتسب الطلب ضمن المبالغ المدفوعة (المسترد لا يُحتسب) */
export const countsAsPaid = (o: Order) => o.paid && o.status !== "refunded";

export const round3 = (n: number) => Math.round(n * 1000) / 1000;

/* ———————————————— التقييمات ———————————————— */

/** متوسط التقييم محسوب من تقييمات الطلبات الفعلية في العرض — لا أرقام ثابتة */
export function providerRating(orders: Order[], providerId: string) {
  const rated = orders.filter((o) => o.providerId === providerId && o.review > 0);
  const avg = rated.length ? rated.reduce((a, o) => a + o.review, 0) / rated.length : 0;
  return { avg: Math.round(avg * 10) / 10, count: rated.length };
}

/* ———————————————— التواريخ (توقيت محلي، لا UTC) ———————————————— */

const pad = (n: number) => String(n).padStart(2, "0");

/** YYYY-MM-DD بالتوقيت المحلي — toISOString يعطي UTC فيتأخر يوماً في عُمان قبل الرابعة فجراً */
export function isoDate(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export const todayISO = () => isoDate(new Date());

export function parseISO(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDays(iso: string, n: number) {
  const d = parseISO(iso);
  d.setDate(d.getDate() + n);
  return isoDate(d);
}

/** كل الأيام التي يغطيها الطلب */
export function orderDates(o: Pick<Order, "date" | "days">) {
  return Array.from({ length: Math.max(1, o.days) }, (_, i) => addDays(o.date, i));
}

/** الأيام المحجوبة من المزود التي تتقاطع مع فترة الطلب */
export function blockedOverlap(p: Provider | undefined, date: string, days: number) {
  if (!p || !date || days < 1) return [];
  const set = new Set(p.blocked);
  return orderDates({ date, days }).filter((d) => set.has(d));
}

/** هل يشغل الطلب هذا اليوم في تقويم المزود */
export const occupies = (o: Order, iso: string) =>
  !["cancelled", "rejected", "refunded"].includes(o.status) && iso >= o.date && iso <= addDays(o.date, o.days - 1);

/* ———————————————— التحقق من مدخلات الطلب ———————————————— */

export type Draft = { qty: number; days: number; date: string; location: string; notes: string; requestedArea?: number };

export const LIMITS = { qty: [1, 99], days: [1, 90], location: 100, notes: 300 } as const;

/**
 * قيم مبدئية لنموذج الطلب من رابط (مثل حاسبة التكلفة: ?qty=6&days=15).
 * أي قيمة غير صالحة أو خارج الحدود تعود للحد الأقرب أو لـ 1 — الرابط لا يستطيع تجاوز قواعد الطلب.
 */
export function parsePrefill(qty?: string | null, days?: string | null) {
  const pickInt = (v: string | null | undefined, [lo, hi]: readonly [number, number]) => {
    const n = Number.parseInt(v ?? "", 10);
    return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : lo;
  };
  return { qty: pickInt(qty, LIMITS.qty), days: pickInt(days, LIMITS.days) };
}

/** تاريخ بدء من رابط (مثل تقرير المساعد الذكي: ?date=2026-12-12) — يُقبل فقط إن كان تاريخاً صالحاً من اليوم فصاعداً، وإلا غداً */
export function parseDatePrefill(v: string | null | undefined, today: string) {
  return v && /^\d{4}-\d{2}-\d{2}$/.test(v) && isoDate(parseISO(v)) === v && v >= today ? v : addDays(today, 1);
}

/** أخطاء الحقول — نفس القواعد تطبقها الواجهة (فورياً) والأمر (قبل الحفظ) */
export function validateDraft(d: Draft, today = todayISO(), maxQty: number = LIMITS.qty[1]) {
  const e: Partial<Record<keyof Draft, "required" | "range" | "past" | "length">> = {};
  if (!Number.isInteger(d.qty) || d.qty < LIMITS.qty[0] || d.qty > maxQty) e.qty = "range";
  if (!Number.isInteger(d.days) || d.days < LIMITS.days[0] || d.days > LIMITS.days[1]) e.days = "range";
  if (!d.date) e.date = "required";
  else if (d.date < today) e.date = "past";
  if (!d.location.trim()) e.location = "required";
  else if (d.location.length > LIMITS.location) e.location = "length";
  if (d.notes.length > LIMITS.notes) e.notes = "length";
  return e;
}
