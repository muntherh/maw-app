// اختبارات منطق النطاق: آلة الحالات، الصلاحيات، التسعير، التواريخ، والترحيل.
// التشغيل: npm test  (node --test مع إزالة الأنواع، بدون اعتماديات إضافية)
import assert from "node:assert/strict";
import { test } from "node:test";
import { seedState } from "../src/data/seed.ts";
import * as cmd from "../src/lib/domain/commands.ts";
import { migrate } from "../src/lib/domain/migrate.ts";
import { activeOrdersByCity, publishedByCity, publishedResources } from "../src/lib/domain/selectors.ts";
import { addDays, availableActions, blockedOverlap, isVisible, orderCommission, orderNet, orderTotal, parsePrefill, providerRating, validateDraft } from "../src/lib/domain/rules.ts";
import type { Role, StoreState } from "../src/lib/domain/types.ts";

const TODAY = "2026-11-01";
const ctx = { now: `${TODAY}T10:00:00.000Z`, today: TODAY };
const as = (s: StoreState, role: Role, providerId = s.session.providerId): StoreState => ({ ...s, session: { ...s.session, authenticated: true, role, providerId } });

function unwrap<T>(r: { ok: true; state: StoreState; value: T } | { ok: false; error: string }) {
  if (!r.ok) throw new Error("expected ok, got " + r.error);
  return r;
}

const draft = { qty: 2, days: 3, date: addDays(TODAY, 2), location: "مسقط", notes: "" };

test("full order lifecycle across customer, provider and admin", () => {
  let s = as(seedState(TODAY), "client");
  const created = unwrap(cmd.createOrder(s, "r3", draft, ctx));
  const id = created.value;
  assert.match(id, /^MW-\d+$/);
  s = created.state;
  const o = s.orders.find((x) => x.id === id)!;
  assert.equal(o.status, "pending_provider");
  assert.equal(o.unitPrice, 42);
  assert.equal(orderTotal(o), 42 * 2 * 3);

  // العميل لا يستطيع قبول طلبه
  assert.equal(cmd.transition(s, id, "accept", ctx).ok, false);
  // مزود آخر لا يملك الطلب
  assert.deepEqual(cmd.transition(as(s, "provider", "p1"), id, "accept", ctx), { ok: false, error: "not_allowed", field: undefined });

  s = unwrap(cmd.transition(as(s, "provider", "p2"), id, "accept", ctx)).state;
  s = unwrap(cmd.transition(as(s, "client"), id, "pay", ctx)).state;
  assert.equal(s.orders.find((x) => x.id === id)!.paid, true);
  s = unwrap(cmd.transition(as(s, "provider", "p2"), id, "complete", ctx)).state;
  s = unwrap(cmd.rateOrder(as(s, "client"), id, 5, "", ctx)).state;
  const done = s.orders.find((x) => x.id === id)!;
  assert.equal(done.status, "completed");
  assert.deepEqual(done.history.map((h) => h.status), ["pending_provider", "awaiting_payment", "in_progress", "completed"]);
  // لا يمكن التقييم مرتين
  assert.equal(cmd.rateOrder(as(s, "client"), id, 3, "", ctx).ok, false);
  // كل خطوة سُجلت في سجل النشاط
  assert.ok(s.events.filter((e) => e.ref === id).length >= 5);
});

test("invalid transitions are rejected", () => {
  const s = as(seedState(TODAY), "provider", "p2");
  // MW-1041 قيد التنفيذ: لا يمكن قبوله مرة أخرى
  assert.equal(cmd.transition(s, "MW-1041", "accept", ctx).ok, false);
  assert.deepEqual(availableActions(s.orders.find((o) => o.id === "MW-1041")!, "provider"), ["complete"]);
});

test("cancelling a paid order opens a refund that admin can approve or decline", () => {
  let s = as(seedState(TODAY), "client");
  const c = unwrap(cmd.cancelOrder(s, "MW-1041", "تغير الجدول", ctx));
  assert.equal(c.value, "refund_pending");
  s = c.state;
  const d = s.disputes[0];
  assert.equal(d.type, "refund");
  // العميل لا يستطيع اعتماد الاسترداد
  assert.equal(cmd.settleDispute(s, d.id, "resolve", "", ctx).ok, false);
  const declined = unwrap(cmd.settleDispute(as(s, "admin"), d.id, "decline", "الخدمة قيد التنفيذ", ctx)).state;
  assert.equal(declined.orders.find((o) => o.id === "MW-1041")!.status, "in_progress");
  const refunded = unwrap(cmd.settleDispute(as(s, "admin"), d.id, "resolve", "", ctx)).state;
  assert.equal(refunded.orders.find((o) => o.id === "MW-1041")!.status, "refunded");
  assert.equal(refunded.disputes[0].status, "refunded");
});

test("unpaid cancellation does not create a refund", () => {
  const s = as(seedState(TODAY), "client");
  const c = unwrap(cmd.cancelOrder(s, "MW-1042", "", ctx));
  assert.equal(c.value, "cancelled");
  assert.equal(c.state.disputes.length, 0);
});

test("visibility requires provider, documents and resource approval and an active listing", () => {
  let s = seedState(TODAY);
  const p4 = s.providers.find((p) => p.id === "p4")!;
  const r9 = s.resources.find((r) => r.id === "r9")!;
  assert.equal(isVisible(r9, p4), false);
  // لا يمكن اعتماد مورد قبل اعتماد مزوده
  assert.equal(cmd.reviewResource(as(s, "admin"), "r9", "approve", "", ctx).ok, false);
  s = unwrap(cmd.reviewProvider(as(s, "admin"), "p4", "approve", "", ctx)).state;
  s = unwrap(cmd.reviewResource(as(s, "admin"), "r9", "approve", "", ctx)).state;
  assert.equal(isVisible(s.resources.find((r) => r.id === "r9")!, s.providers.find((p) => p.id === "p4")), true);
  // الإيقاف المؤقت من المزود يخفي المورد
  s = unwrap(cmd.setResourceActive(as(s, "provider", "p4"), "r9", false, ctx)).state;
  assert.equal(isVisible(s.resources.find((r) => r.id === "r9")!, s.providers.find((p) => p.id === "p4")), false);
  // رفض المزود يتطلب سبباً
  assert.equal(cmd.reviewProvider(as(s, "admin"), "p4", "suspend", " ", ctx).ok, false);
});

test("editing a resource sends it back to review but does not reprice existing orders", () => {
  let s = as(seedState(TODAY), "provider", "p2");
  const before = orderTotal(s.orders.find((o) => o.id === "MW-1041")!);
  s = unwrap(cmd.saveResource(s, { id: "r3", ar: "شاحنة", en: "Truck", price: 99, city: "صحار", cityEn: "Sohar", descAr: "", descEn: "" }, ctx)).state;
  assert.equal(s.resources.find((r) => r.id === "r3")!.status, "pending");
  assert.equal(orderTotal(s.orders.find((o) => o.id === "MW-1041")!), before);
  // لا يمكن تعديل مورد مزود آخر
  assert.equal(cmd.saveResource(as(s, "provider", "p1"), { id: "r3", ar: "x", en: "x", price: 1, city: "x", cityEn: "x", descAr: "", descEn: "" }, ctx).ok, false);
});

test("provider blocked dates prevent new requests on those days", () => {
  let s = as(seedState(TODAY), "provider", "p1");
  const day = addDays(TODAY, 4);
  const t = unwrap(cmd.toggleBlocked(s, day, ctx));
  assert.equal(t.value, true);
  s = as(t.state, "client");
  assert.deepEqual(blockedOverlap(s.providers.find((p) => p.id === "p1"), addDays(TODAY, 3), 2), [day]);
  const r = cmd.createOrder(s, "r1", { ...draft, date: addDays(TODAY, 3), days: 2 }, ctx);
  assert.equal(r.ok, false);
  assert.equal(!r.ok && r.error, "dates_blocked");
  // الأيام الماضية لا تُغلق
  assert.equal(cmd.toggleBlocked(as(s, "provider", "p1"), addDays(TODAY, -1), ctx).ok, false);
});

test("draft validation", () => {
  assert.deepEqual(validateDraft(draft, TODAY), {});
  const e = validateDraft({ qty: 0, days: 120, date: addDays(TODAY, -1), location: " ", notes: "" }, TODAY);
  assert.deepEqual(Object.keys(e).sort(), ["date", "days", "location", "qty"]);
  assert.equal(e.date, "past");
});

test("pricing snapshot, commission and provider net", () => {
  const o = { qty: 3, days: 2, unitPrice: 16, feeRate: 0.1 };
  assert.equal(orderTotal(o), 96);
  assert.equal(orderCommission(o), 9.6);
  assert.equal(orderNet(o), 86.4);
  // تغيير نسبة العمولة يؤثر على الطلبات الجديدة فقط
  let s = as(seedState(TODAY), "admin");
  s = unwrap(cmd.updateSettings(s, { feeRate: 0.12 }, ctx)).state;
  assert.equal(cmd.updateSettings(s, { feeRate: 0.9 }, ctx).ok, false);
  s = as(s, "client");
  const created = unwrap(cmd.createOrder(s, "r1", draft, ctx));
  assert.equal(created.state.orders.find((x) => x.id === created.value)!.feeRate, 0.12);
  assert.equal(created.state.orders.find((x) => x.id === "MW-1041")!.feeRate, 0.1);
});

test("ratings are derived from actual reviews, never hard-coded", () => {
  const s = seedState(TODAY);
  assert.deepEqual(providerRating(s.orders, "p1"), { avg: 4, count: 1 });
  assert.deepEqual(providerRating(s.orders, "p2"), { avg: 0, count: 0 });
});

test("migrates v1 browser data without losing orders", () => {
  const v1 = {
    providers: [{ id: "p1", ar: "أ", en: "A", status: "approved", doc: "approved", city: "مسقط", cityEn: "Muscat", type: "employees", rating: 4.8 }],
    resources: [{ id: "r1", providerId: "p1", type: "employees", ar: "أ", en: "A", city: "مسقط", cityEn: "Muscat", price: 16, unitAr: "", unitEn: "", status: "approved", descAr: "", descEn: "" }],
    orders: [{ id: "MW-1050", resourceId: "r1", providerId: "p1", qty: 2, days: 1, date: "2026-10-22", location: "مسقط", notes: "", status: "in_progress", paid: true, review: 0, created: "2026-10-16" }],
    disputes: [{ id: "D-1", orderId: "MW-1050", type: "complaint", reason: "x", status: "completed" }],
    messages: { "MW-1050": [{ from: "requester", text: "hi", at: "10:30" }] },
    session: { authenticated: true, role: "requester", providerId: "p1", name: "Sara" },
  };
  const s = migrate(v1, TODAY);
  assert.equal(s.version, 2);
  assert.equal(s.session.role, "client");
  assert.equal(s.session.name, "Sara");
  const o = s.orders[0];
  assert.equal(o.unitPrice, 16);
  assert.equal(o.feeRate, 0.1);
  assert.deepEqual(o.history.map((h) => h.status), ["pending_provider", "awaiting_payment", "in_progress"]);
  assert.equal(s.disputes[0].status, "resolved");
  assert.equal(s.messages["MW-1050"][0].from, "client");
  assert.equal(s.resources[0].active, true);
  assert.equal("rating" in s.providers[0], false);
  // بيانات تالفة → البيانات الأولية
  assert.equal(migrate("garbage", TODAY).orders.length, seedState(TODAY).orders.length);
});

test("v1 data without orders or messages keeps the sample conversations and activity", () => {
  const s = migrate({ session: { authenticated: true, role: "client", providerId: "p2", name: "Sara" } }, TODAY);
  const seed = seedState(TODAY);
  assert.deepEqual(Object.keys(s.messages), Object.keys(seed.messages));
  assert.equal(s.events.length, seed.events.length);
  assert.equal(s.session.authenticated, true);
});

test("cost estimate links prefill the request form within the order limits", () => {
  assert.deepEqual(parsePrefill("6", "15"), { qty: 6, days: 15 });
  assert.deepEqual(parsePrefill("500", "0"), { qty: 99, days: 1 });
  assert.deepEqual(parsePrefill("abc", null), { qty: 1, days: 1 });
  assert.deepEqual(parsePrefill("-3", "91"), { qty: 1, days: 90 });
  // نفس صيغة التكلفة التي تعرضها الحاسبة وصفحة الطلب
  assert.equal(orderTotal({ unitPrice: 16, qty: 6, days: 15 }), 1440);
});

test("coverage map counts only published resources, grouped by city", () => {
  let s = seedState(TODAY);
  const byCity = publishedByCity(s);
  // سند للموارد (نزوى) لم تُعتمد بعد، فموردها لا يظهر على الخريطة
  assert.deepEqual(byCity["Nizwa"].map((r) => r.id), ["r8"]);
  assert.equal(Object.values(byCity).flat().length, publishedResources(s).length);
  assert.ok(!Object.values(byCity).flat().some((r) => r.id === "r9"));

  // بعد اعتماد المزود يظهر مورده المعلّق فقط بعد اعتماد المورد نفسه
  s = unwrap(cmd.reviewProvider(as(s, "admin"), "p4", "approve", "", ctx)).state;
  assert.equal(publishedByCity(s)["Nizwa"].length, 1);
  s = unwrap(cmd.reviewResource(as(s, "admin"), "r9", "approve", "", ctx)).state;
  assert.equal(publishedByCity(s)["Nizwa"].length, 2);

  // خريطة العمليات: الطلبات النشطة فقط، حسب مدينة المورد
  const active = activeOrdersByCity(seedState(TODAY));
  const ids = Object.values(active).flat().map((o) => o.id).sort();
  assert.deepEqual(ids, ["MW-1041", "MW-1042", "MW-1043"]);
  assert.deepEqual(active["Sohar"].map((o) => o.id), ["MW-1041"]);
});
