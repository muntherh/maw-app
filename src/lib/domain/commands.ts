import { areaQuantity, validCoordinates, validPhotoUrl, validRequestedArea, validWarehouse } from "./discovery.ts";
import { blockedOverlap, can, isVisible, nextStatus, providerVerified, validateDraft, type Draft, type OrderAction } from "./rules.ts";
import type { Activity, ActivityType, Category, ErrorCode, Order, Provider, Resource, Result, Role, Session, Settings, StoreState } from "./types.ts";

/*
  أوامر النطاق — دوال نقية: (الحالة، المدخلات، السياق) ← نتيجة.
  كل أمر يقابل نقطة API مستقبلية (انظر «تخطيط الواجهات البرمجية» في وثيقة قاعدة البيانات)
  ويطبق نفس قيود الصلاحية التي سيطبقها الخادم: الدور، ملكية المزود، وآلة الحالات.
  لا تعتمد على المتصفح، فتُختبر مباشرة بـ node --test.
*/

export type Ctx = { now: string; today: string };

const fail = (error: ErrorCode, field?: string): Result<never> => ({ ok: false, error, field });
const ok = <T>(state: StoreState, value: T): Result<T> => ({ ok: true, state, value });

const role = (s: StoreState): Role => s.session.role;

function nextNumber(ids: string[], prefix: string, floor: number) {
  const nums = ids.map((id) => Number(id.slice(prefix.length))).filter(Number.isFinite);
  return Math.max(floor, ...nums) + 1;
}

function log(s: StoreState, ctx: Ctx, type: ActivityType, ref: string, extra: Partial<Activity> = {}): StoreState {
  const id = "E-" + nextNumber(s.events.map((e) => e.id), "E-", 0);
  const event: Activity = { id, at: ctx.now, actor: role(s), type, ref, ...extra };
  return { ...s, events: [event, ...s.events].slice(0, 300) };
}

const mapOrder = (s: StoreState, id: string, fn: (o: Order) => Order): StoreState => ({ ...s, orders: s.orders.map((o) => (o.id === id ? fn(o) : o)) });
const mapProvider = (s: StoreState, id: string, fn: (p: Provider) => Provider): StoreState => ({ ...s, providers: s.providers.map((p) => (p.id === id ? fn(p) : p)) });
const mapResource = (s: StoreState, id: string, fn: (r: Resource) => Resource): StoreState => ({ ...s, resources: s.resources.map((r) => (r.id === id ? fn(r) : r)) });

/* ———————————————— الجلسة (تجريبية) ———————————————— */

export function signIn(s: StoreState, input: { role: Role; name: string; email: string; providerId?: string }): Result {
  const session: Session = {
    ...s.session,
    authenticated: true,
    role: input.role,
    name: input.name,
    email: input.email,
    providerId: input.providerId ?? s.session.providerId,
  };
  return ok({ ...s, session }, undefined);
}

export function updateProfile(s: StoreState, input: Partial<Pick<Session, "name" | "email" | "company" | "phone" | "city" | "prefs">>): Result {
  if (input.name !== undefined && !input.name.trim()) return fail("validation", "name");
  return ok({ ...s, session: { ...s.session, ...input } }, undefined);
}

export function registerProvider(
  s: StoreState,
  input: { name: string; email: string; city: string; phone: string; type: Category; documentName: string },
  ctx: Ctx,
): Result<string> {
  if (!input.name.trim() || !input.city.trim()) return fail("validation", !input.name.trim() ? "name" : "city");
  const id = "p" + nextNumber(s.providers.map((p) => p.id), "p", 0);
  const provider: Provider = {
    id,
    ar: input.name.trim(),
    en: input.name.trim(),
    status: "pending",
    doc: input.documentName ? "submitted" : "not_submitted",
    city: input.city.trim(),
    cityEn: input.city.trim(),
    type: input.type,
    createdAt: ctx.today,
    blocked: [],
    profile: { phone: input.phone, city: input.city.trim(), documentName: input.documentName },
  };
  let next: StoreState = {
    ...s,
    providers: [...s.providers, provider],
    session: { ...s.session, authenticated: true, role: "provider", name: input.name.trim(), email: input.email, providerId: id },
  };
  next = log(next, ctx, "provider.registered", id, { providerId: id });
  return ok(next, id);
}

/* ———————————————— الطلبات ———————————————— */

export function createOrder(s: StoreState, resourceId: string, d: Draft, ctx: Ctx): Result<string> {
  if (role(s) !== "client") return fail("not_allowed");
  const r = s.resources.find((x) => x.id === resourceId);
  const p = s.providers.find((x) => x.id === r?.providerId);
  if (!r) return fail("not_found");
  if (!isVisible(r, p)) return fail("not_visible");
  const errors = validateDraft(d, ctx.today, r.warehouse ? 100000 : 99);
  if (r.type === "storage" && r.warehouse) {
    if (!validRequestedArea(d.requestedArea, r.warehouse)) return fail("validation", "requestedArea");
    if (d.qty !== areaQuantity(d.requestedArea!, r.warehouse)) return fail("validation", "qty");
  }
  const first = Object.keys(errors)[0];
  if (first) return fail("validation", first);
  if (blockedOverlap(p, d.date, d.days).length) return fail("dates_blocked", "date");

  const id = "MW-" + nextNumber(s.orders.map((o) => o.id), "MW-", 1042);
  const order: Order = {
    id,
    resourceId,
    requestedArea: r.warehouse ? d.requestedArea : undefined,
    warehouseTotalArea: r.warehouse?.totalArea,
    providerId: r.providerId,
    qty: d.qty,
    days: d.days,
    date: d.date,
    location: d.location.trim(),
    notes: d.notes.trim(),
    status: "pending_provider",
    paid: false,
    review: 0,
    created: ctx.today,
    unitPrice: r.price,
    feeRate: s.settings.feeRate,
    history: [{ status: "pending_provider", at: ctx.now, by: "client" }],
  };
  const next = log({ ...s, orders: [order, ...s.orders] }, ctx, "order.created", id, { providerId: r.providerId });
  return ok(next, id);
}

const ACTION_EVENT: Partial<Record<OrderAction, ActivityType>> = {
  accept: "order.accepted",
  reject: "order.rejected",
  pay: "order.paid",
  complete: "order.completed",
  refund: "order.refunded",
};

/** ينفّذ انتقالاً في آلة الحالات بعد التحقق من الدور وملكية المزود */
export function transition(s: StoreState, orderId: string, action: Exclude<OrderAction, "rate" | "cancel">, ctx: Ctx, note?: string): Result {
  const o = s.orders.find((x) => x.id === orderId);
  if (!o) return fail("not_found");
  const r = role(s);
  if (r === "provider" && o.providerId !== s.session.providerId) return fail("not_allowed");
  if (!can(o, action, r)) return fail("invalid_transition");
  const to = nextStatus(o, action)!;
  let next = mapOrder(s, orderId, (x) => ({
    ...x,
    status: to,
    paid: action === "pay" ? true : x.paid,
    history: [...x.history, { status: to, at: ctx.now, by: r, note }],
  }));
  const type = ACTION_EVENT[action];
  if (type) next = log(next, ctx, type, orderId, { providerId: o.providerId, note });
  return ok(next, undefined);
}

export function cancelOrder(s: StoreState, orderId: string, reason: string, ctx: Ctx): Result<"cancelled" | "refund_pending"> {
  const o = s.orders.find((x) => x.id === orderId);
  if (!o) return fail("not_found");
  if (!can(o, "cancel", role(s))) return fail("invalid_transition");
  const to = nextStatus(o, "cancel") as "cancelled" | "refund_pending";
  const note = reason.trim() || undefined;
  let next = mapOrder(s, orderId, (x) => ({ ...x, status: to, history: [...x.history, { status: to, at: ctx.now, by: "client", note }] }));
  if (to === "refund_pending") {
    const id = "D-" + nextNumber(s.disputes.map((d) => d.id), "D-", 100);
    next = { ...next, disputes: [{ id, orderId, type: "refund", reason: note ?? "-", status: "pending", createdAt: ctx.now }, ...next.disputes] };
    next = log(next, ctx, "order.refund_requested", orderId, { providerId: o.providerId, note });
  } else {
    next = log(next, ctx, "order.cancelled", orderId, { providerId: o.providerId, note });
  }
  return ok(next, to);
}

export function rateOrder(s: StoreState, orderId: string, stars: number, text: string, ctx: Ctx): Result {
  const o = s.orders.find((x) => x.id === orderId);
  if (!o) return fail("not_found");
  if (!can(o, "rate", role(s))) return fail("invalid_transition");
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) return fail("validation", "stars");
  if (text.trim().length > 300) return fail("validation", "text");
  const next = mapOrder(s, orderId, (x) => ({ ...x, review: stars, reviewedAt: ctx.now, reviewText: text.trim() || undefined }));
  return ok(log(next, ctx, "order.reviewed", orderId, { providerId: o.providerId, note: String(stars) }), undefined);
}

export function openComplaint(s: StoreState, orderId: string, reason: string, ctx: Ctx): Result {
  const o = s.orders.find((x) => x.id === orderId);
  if (!o) return fail("not_found");
  if (role(s) !== "client") return fail("not_allowed");
  if (!reason.trim()) return fail("validation", "reason");
  const id = "D-" + nextNumber(s.disputes.map((d) => d.id), "D-", 100);
  const next = { ...s, disputes: [{ id, orderId, type: "complaint" as const, reason: reason.trim(), status: "pending" as const, createdAt: ctx.now }, ...s.disputes] };
  return ok(log(next, ctx, "dispute.opened", orderId, { providerId: o.providerId }), undefined);
}

export function sendMessage(s: StoreState, orderId: string, text: string, ctx: Ctx): Result {
  const o = s.orders.find((x) => x.id === orderId);
  const v = text.trim();
  if (!o) return fail("not_found");
  if (!v || v.length > 500) return fail("validation", "text");
  if (role(s) === "provider" && o.providerId !== s.session.providerId) return fail("not_allowed");
  const list = s.messages[orderId] ?? [];
  const next = { ...s, messages: { ...s.messages, [orderId]: [...list, { from: role(s), text: v, at: ctx.now }] } };
  return ok(log(next, ctx, "message.sent", orderId, { providerId: o.providerId }), undefined);
}

/* ———————————————— المزود ———————————————— */

const currentProvider = (s: StoreState) => s.providers.find((p) => p.id === s.session.providerId);

export function submitDocument(s: StoreState, fileName: string, ctx: Ctx): Result {
  const p = currentProvider(s);
  if (!p || role(s) !== "provider") return fail("not_allowed");
  if (!fileName.trim()) return fail("validation", "file");
  const next = mapProvider(s, p.id, (x) => ({
    ...x,
    doc: x.doc === "approved" ? "approved" : "submitted",
    status: x.status === "rejected" ? "pending" : x.status,
    note: x.doc === "approved" ? x.note : undefined,
    profile: { phone: x.profile?.phone ?? "", city: x.profile?.city ?? x.city, documentName: fileName.trim() },
  }));
  return ok(log(next, ctx, "provider.document_submitted", p.id, { providerId: p.id }), undefined);
}

export type ResourceInput = { id?: string; ar: string; en: string; price: number; city: string; cityEn: string; descAr: string; descEn: string; warehouse?: Resource["warehouse"]; coordinates?: Resource["coordinates"]; photos?: Resource["photos"] };

export function saveResource(s: StoreState, input: ResourceInput, ctx: Ctx): Result<string> {
  const p = currentProvider(s);
  if (!p || role(s) !== "provider") return fail("not_allowed");
  if (!input.ar.trim()) return fail("validation", "ar");
  if (!input.en.trim()) return fail("validation", "en");
  if (!(input.price > 0) || input.price > 10000) return fail("validation", "price");
  if (!input.city.trim()) return fail("validation", "city");
  if (input.coordinates && !validCoordinates(input.coordinates)) return fail("validation", "coordinates");
  if (p.type === "storage" && !validWarehouse(input.warehouse)) return fail("validation", "warehouse");
  if (input.photos && (input.photos.length > 5 || input.photos.some(photo => !validPhotoUrl(photo.url) || !["real", "ai"].includes(photo.kind)))) return fail("validation", "photos");
  const units: Record<Category, [string, string]> = {
    employees: ["عامل / يوم", "worker / day"],
    shipping: ["شحنة / يوم", "shipment / day"],
    storage: ["وحدة / يوم", "unit / day"],
  };
  const clean = {
    warehouse: p.type === "storage" ? input.warehouse : undefined,
    coordinates: input.coordinates,
    photos: input.photos ?? [],
    ...(p.type === "storage" && input.warehouse ? { unitAr: `${input.warehouse.areaPerUnit} م² / يوم`, unitEn: `${input.warehouse.areaPerUnit} m² / day` } : {}),
    ar: input.ar.trim(),
    en: input.en.trim(),
    price: Math.round(input.price * 1000) / 1000,
    city: input.city.trim(),
    cityEn: input.cityEn.trim() || input.city.trim(),
    descAr: input.descAr.trim(),
    descEn: input.descEn.trim(),
  };
  if (input.id) {
    const r = s.resources.find((x) => x.id === input.id);
    if (!r || r.providerId !== p.id) return fail("not_allowed");
    // أي تعديل يعيد المورد للمراجعة — الإدارة تعتمد المحتوى المنشور
    const next = mapResource(s, r.id, (x) => ({ ...x, ...clean, status: "pending", note: undefined }));
    return ok(log(next, ctx, "resource.updated", r.id, { providerId: p.id }), r.id);
  }
  const id = "r" + nextNumber(s.resources.map((r) => r.id), "r", 0);
  const resource: Resource = {
    id,
    providerId: p.id,
    type: p.type,
    ...clean,
    descAr: clean.descAr || "مورد أُضيف في العرض التجريبي.",
    descEn: clean.descEn || "Resource added in the demo.",
    unitAr: clean.unitAr ?? units[p.type][0],
    unitEn: clean.unitEn ?? units[p.type][1],
    status: "pending",
    active: true,
  };
  return ok(log({ ...s, resources: [...s.resources, resource] }, ctx, "resource.created", id, { providerId: p.id }), id);
}

export function setResourceActive(s: StoreState, id: string, active: boolean, ctx: Ctx): Result {
  const r = s.resources.find((x) => x.id === id);
  if (!r) return fail("not_found");
  if (role(s) !== "provider" || r.providerId !== s.session.providerId) return fail("not_allowed");
  const next = mapResource(s, id, (x) => ({ ...x, active }));
  return ok(log(next, ctx, active ? "resource.resumed" : "resource.paused", id, { providerId: r.providerId }), undefined);
}

export function toggleBlocked(s: StoreState, date: string, ctx: Ctx): Result<boolean> {
  const p = currentProvider(s);
  if (!p || role(s) !== "provider") return fail("not_allowed");
  if (date < ctx.today) return fail("validation", "date");
  const blocked = p.blocked.includes(date);
  const next = mapProvider(s, p.id, (x) => ({ ...x, blocked: blocked ? x.blocked.filter((d) => d !== date) : [...x.blocked, date].sort() }));
  return ok(log(next, ctx, "availability.updated", p.id, { providerId: p.id, note: date }), !blocked);
}

/* ———————————————— الإدارة ———————————————— */

const adminOnly = (s: StoreState) => role(s) === "admin";

export function reviewProvider(s: StoreState, id: string, decision: "approve" | "reject" | "suspend", reason: string, ctx: Ctx): Result {
  if (!adminOnly(s)) return fail("not_allowed");
  const p = s.providers.find((x) => x.id === id);
  if (!p) return fail("not_found");
  if (decision === "approve" && p.doc !== "submitted" && p.doc !== "approved") return fail("docs_not_approved");
  if (decision !== "approve" && !reason.trim()) return fail("validation", "reason");
  const next = mapProvider(s, id, (x) =>
    decision === "approve"
      ? { ...x, status: "approved", doc: "approved", note: undefined }
      : decision === "reject"
        ? { ...x, status: "rejected", doc: x.doc === "approved" ? "approved" : "rejected", note: reason.trim() }
        : { ...x, status: "suspended", note: reason.trim() },
  );
  const type = decision === "approve" ? "provider.approved" : decision === "reject" ? "provider.rejected" : "provider.suspended";
  return ok(log(next, ctx, type, id, { providerId: id, note: reason.trim() || undefined }), undefined);
}

export function reviewResource(s: StoreState, id: string, decision: "approve" | "reject" | "suspend", reason: string, ctx: Ctx): Result {
  if (!adminOnly(s)) return fail("not_allowed");
  const r = s.resources.find((x) => x.id === id);
  if (!r) return fail("not_found");
  const p = s.providers.find((x) => x.id === r.providerId);
  if (decision === "approve" && !providerVerified(p)) return fail("provider_not_approved");
  if (decision !== "approve" && !reason.trim()) return fail("validation", "reason");
  const status = decision === "approve" ? "approved" : decision === "reject" ? "rejected" : "suspended";
  const next = mapResource(s, id, (x) => ({ ...x, status, note: decision === "approve" ? undefined : reason.trim() }));
  return ok(log(next, ctx, `resource.${status === "approved" ? "approved" : status === "rejected" ? "rejected" : "suspended"}`, id, { providerId: r.providerId, note: reason.trim() || undefined }), undefined);
}

export function settleDispute(s: StoreState, id: string, decision: "resolve" | "decline", note: string, ctx: Ctx): Result {
  if (!adminOnly(s)) return fail("not_allowed");
  const d = s.disputes.find((x) => x.id === id);
  if (!d || d.status !== "pending") return fail("not_found");
  const o = s.orders.find((x) => x.id === d.orderId);
  let next: StoreState = s;
  if (d.type === "refund" && o) {
    const r = transition(s, o.id, decision === "resolve" ? "refund" : "declineRefund", ctx, note.trim() || undefined);
    if (!r.ok) return r;
    next = r.state;
  }
  const status = decision === "decline" ? "declined" : d.type === "refund" ? "refunded" : "resolved";
  next = { ...next, disputes: next.disputes.map((x) => (x.id === id ? { ...x, status, resolution: note.trim() || undefined } : x)) };
  return ok(log(next, ctx, decision === "decline" ? "dispute.declined" : "dispute.resolved", d.orderId, { providerId: o?.providerId, note: note.trim() || undefined }), undefined);
}

export function updateSettings(s: StoreState, input: Partial<Settings>, ctx: Ctx): Result {
  if (!adminOnly(s)) return fail("not_allowed");
  if (input.feeRate !== undefined && !(input.feeRate >= 0 && input.feeRate <= 0.3)) return fail("validation", "feeRate");
  const next = { ...s, settings: { ...s.settings, ...input } };
  return ok(log(next, ctx, "settings.updated", "settings", { note: input.feeRate !== undefined ? String(input.feeRate) : undefined }), undefined);
}
