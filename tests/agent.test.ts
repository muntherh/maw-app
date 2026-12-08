import assert from "node:assert/strict";
import { test } from "node:test";
import { seedState } from "../src/data/seed.ts";
import { buildPlan, cityDistance, emptyBrief, mergeBrief, missingField, normalizeText, parseMessage, sanitizeBrief, type Brief } from "../src/lib/domain/agent.ts";
import { createOrder } from "../src/lib/domain/commands.ts";
import { migrate } from "../src/lib/domain/migrate.ts";
import { isVisible } from "../src/lib/domain/rules.ts";

const today = "2026-12-08"; // ثلاثاء
const ask = (text: string, prev: Brief = emptyBrief()) => mergeBrief(prev, parseMessage(text, today), missingField(prev) ?? undefined);

test("normalizes Arabic digits, number words and glued numbers", () => {
  assert.equal(normalizeText("٥ عمال"), "5 عمال");
  assert.equal(normalizeText("خمسة عمال وثلاث شاحنات"), "5 عمال 3 شاحنات");
  assert.equal(normalizeText("200م2"), "200 م 2");
});

test("understands a full Gulf-Arabic request in one message", () => {
  const b = ask("عندي بضاعة واصلة، أبغى 5 عمال تحميل وشاحنتين مبردة ومستودع 300 متر في صحار من بكرة لمدة أسبوع، الميزانية 2000 ريال");
  assert.deepEqual(
    b.needs.map((n) => [n.category, n.kind, n.qty ?? n.area]),
    [["employees", "loading", 5], ["shipping", "refrigerated", 2], ["storage", "cold", 300]],
  );
  assert.equal(b.city, "Sohar");
  assert.equal(b.date, "2026-12-09");
  assert.equal(b.days, 7);
  assert.equal(b.budget, 2000);
  assert.equal(missingField(b), null);
});

test("understands English and separate forklift operators", () => {
  const b = ask("I need 4 workers and a forklift operator in Muscat next week for 3 days");
  assert.deepEqual(b.needs.map((n) => [n.kind, n.qty]), [["general", 4], ["forklift", 1]]);
  assert.equal(b.city, "Muscat");
  assert.equal(b.date, "2026-12-15");
  assert.equal(b.days, 3);
});

test("asks one missing field at a time and accepts short answers", () => {
  let b = ask("أحتاج عمال");
  assert.deepEqual(missingField(b), { field: "city" });
  b = ask("في صلالة", b);
  assert.deepEqual(missingField(b), { field: "qty", index: 0 });
  b = ask("٦", b);
  assert.equal(b.needs[0].qty, 6);
  assert.deepEqual(missingField(b), { field: "date" });
  b = ask("السبت", b);
  assert.equal(b.date, "2026-12-12");
  b = ask("يومين", b);
  assert.equal(b.days, 2);
  assert.equal(missingField(b), null);
});

test("dates: weekday needs the article, after-N-days is a start date not a duration", () => {
  assert.equal(parseMessage("ابي احد يساعدني", today).date, undefined);
  const p = parseMessage("بعد 3 ايام لمدة 5 ايام", today);
  assert.equal(p.date, "2026-12-11");
  assert.equal(p.days, 5);
  assert.equal(parseMessage("15 يناير", today).date, "2027-01-15");
  assert.equal(parseMessage("الاسبوع الجاي", today).days, undefined);
});

test("a later generic word does not erase a specific kind", () => {
  const b = ask("شاحنة", ask("شاحنة مبردة"));
  assert.equal(b.needs.length, 1);
  assert.equal(b.needs[0].kind, "refrigerated");
});

test("sanitizeBrief clamps values from the model to platform limits", () => {
  const b = sanitizeBrief({ needs: [{ category: "employees", kind: "x", qty: 500 }, { category: "boats" }], city: "Paris", date: "2020-01-01", days: 400, budget: -3 }, today);
  assert.deepEqual(b, { needs: [{ category: "employees", kind: "general", qty: 99, area: undefined }], city: undefined, date: undefined, days: 90, budget: undefined });
});

test("plan uses only published resources, real prices and provider calendars", () => {
  const s = seedState(today);
  const b: Brief = { needs: [{ category: "employees", kind: "loading", qty: 5 }, { category: "shipping", kind: "refrigerated", qty: 2 }, { category: "storage", kind: "cold", area: 200 }], city: "Sohar", date: "2026-12-09", days: 3 };
  const plan = buildPlan(s, b);
  assert.equal(plan.gaps.length, 0);
  const cheapest = plan.options.find((o) => o.keys.includes("cheapest"))!;
  const byId = new Map(s.resources.map((r) => [r.id, r]));
  for (const i of cheapest.items) {
    const r = byId.get(i.resourceId)!;
    assert.ok(isVisible(r, s.providers.find((p) => p.id === r.providerId)));
    assert.equal(i.total, Math.round(r.price * i.qty * 3 * 1000) / 1000);
  }
  assert.equal(cheapest.total, Math.round(cheapest.items.reduce((a, i) => a + i.total, 0) * 1000) / 1000);
  // صحار: عمال سواعد الباطنة (15) أرخص من مسقط (16)، والمبرد من صحار
  assert.deepEqual(cheapest.items.map((i) => i.resourceId), ["s1", "t6", "w2"]);
  assert.ok(plan.scanned.providers >= 8 && plan.scanned.resources >= 20);
  assert.ok(cheapest.items.every((i) => i.offers >= 1 && i.priceRange[0] <= i.unitPrice && i.unitPrice <= i.priceRange[1]));

  // سواعد الباطنة أغلقت يومي today+24 و+25 — طلب يمر عليهما يستبعدها
  const blocked = buildPlan(s, { ...b, needs: [b.needs[0]], date: "2027-01-01", days: 2 });
  assert.ok(blocked.options.every((o) => o.items.every((i) => i.providerId !== "p6")));
});

test("plan reports gaps instead of inventing a match", () => {
  const s = seedState(today);
  const plan = buildPlan(s, { needs: [{ category: "storage", kind: "warehouse", area: 99999 }], city: "Muscat", date: "2026-12-09", days: 1 });
  assert.equal(plan.options.length, 0);
  assert.deepEqual(plan.gaps.map((g) => g.reason), ["capacity"]);
});

test("every planned item can be submitted as a real demo order", () => {
  let s = seedState(today);
  s = { ...s, session: { ...s.session, authenticated: true, role: "client" } };
  const b: Brief = { needs: [{ category: "employees", kind: "general", qty: 3 }, { category: "storage", kind: "warehouse", area: 150 }], city: "Muscat", date: "2026-12-10", days: 2 };
  for (const o of buildPlan(s, b).options)
    for (const i of o.items) {
      const r = createOrder(s, i.resourceId, { qty: i.qty, days: 2, date: b.date!, location: "Muscat", notes: "", requestedArea: i.area }, { today, now: today + "T10:00:00.000Z" });
      assert.ok(r.ok, `${i.resourceId}: ${!r.ok && r.error}`);
    }
});

test("city distances and catalog migration of saved demo data", () => {
  assert.equal(cityDistance("Sohar", "Sohar"), 0);
  assert.ok(cityDistance("Muscat", "Salalah") > 800);
  const old = { ...seedState(today), catalogRevision: 1, resources: seedState(today).resources.filter((r) => !["s1", "w1"].includes(r.id)), providers: seedState(today).providers.filter((p) => p.id !== "p6") };
  const m = migrate(old, today);
  assert.ok(m.resources.some((r) => r.id === "s1") && m.resources.some((r) => r.id === "w1"));
  assert.ok(m.providers.some((p) => p.id === "p6"));
  assert.equal(m.catalogRevision, 2);
});
