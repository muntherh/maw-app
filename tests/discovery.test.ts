import assert from 'node:assert/strict';
import { test } from 'node:test';
import { seedState } from '../src/data/seed.ts';
import { createOrder, rateOrder, saveResource, transition } from '../src/lib/domain/commands.ts';
import { areaQuantity, distanceKm, matchesResource, normalizeSearch, resourceRating, validCoordinates, validPhotoUrl, validRequestedArea, validWarehouse } from '../src/lib/domain/discovery.ts';
import { migrate } from '../src/lib/domain/migrate.ts';
import { isVisible, providerRating } from '../src/lib/domain/rules.ts';
import type { Result, Role, StoreState } from '../src/lib/domain/types.ts';
const today = '2026-11-14';
const ctx = { today, now: today + 'T10:00:00.000Z' };
const as = (s: StoreState, role: Role, providerId = 'p3'): StoreState => ({ ...s, session: { ...s.session, authenticated: true, role, providerId } });
function unwrap<T>(r: Result<T>) { if (!r.ok) throw Error(r.error); return r; }
const warehouse = { totalArea: 1200, availableArea: 450, areaPerUnit: 10 };
const draft = { qty: 15, requestedArea: 150, days: 2, date: '2026-11-15', location: 'Seeb', notes: '' };

test('bilingual location search finds only matching published listings', () => {
  const s = seedState(today);
  const visible = s.resources.filter(r => isVisible(r, s.providers.find(p => p.id === r.providerId)));
  for (const q of ['السيب', 'السِّيب', 'SeEb']) assert.equal(visible.filter(r => matchesResource(r, q)).length, 2);
  assert.equal(visible.filter(r => matchesResource(r, 'Seeb Mabela')).length, 1);
  assert.equal(normalizeSearch(' أَتمتة '), 'اتمتة');
  assert.equal(matchesResource(visible[0], 'Unique provider', 'Unique provider'), true);
});

test('GPS distance and coordinate bounds', () => {
  const seeb = { lat: 23.65, lng: 58.18 }, mabela = { lat: 23.63, lng: 58.12 };
  assert.equal(distanceKm(seeb, seeb), 0);
  assert.ok(distanceKm(seeb, mabela) > 6 && distanceKm(seeb, mabela) < 7);
  assert.equal(distanceKm(seeb, mabela), distanceKm(mabela, seeb));
  for (const c of [undefined, { lat: NaN, lng: 0 }, { lat: 91, lng: 0 }, { lat: 0, lng: 181 }]) assert.equal(validCoordinates(c), false);
  assert.equal(validCoordinates({ lat: 0, lng: 0 }), true);
});

test('area requests respect capacity including billing-unit rounding', () => {
  assert.equal(validWarehouse(warehouse), true);
  assert.equal(validWarehouse({ ...warehouse, availableArea: 1201 }), false);
  assert.equal(validWarehouse({ ...warehouse, areaPerUnit: 0 }), false);
  for (const a of [undefined, NaN, Infinity, -1, 0, 451]) assert.equal(validRequestedArea(a, warehouse), false);
  assert.equal(validRequestedArea(450, warehouse), true);
  assert.equal(areaQuantity(151, warehouse), 16);
  assert.equal(validRequestedArea(445, { ...warehouse, availableArea: 445 }), false);
  assert.equal(validRequestedArea(20, { ...warehouse, areaPerUnit: 0 }), false);
});

test('warehouse orders reject forged quantity and preserve area and price snapshots', () => {
  let s = as(seedState(today), 'client');
  s = { ...s, resources: s.resources.map(r => r.id === 'demo-seeb-1' ? { ...r, warehouse } : r) };
  assert.equal(createOrder(s, 'demo-seeb-1', { ...draft, qty: 1 }, ctx).ok, false);
  assert.equal(createOrder(s, 'demo-seeb-1', { ...draft, qty: 46, requestedArea: 451 }, ctx).ok, false);
  const c = unwrap(createOrder(s, 'demo-seeb-1', draft, ctx));
  const order = c.state.orders.find(o => o.id === c.value)!;
  assert.equal(order.requestedArea, 150);
  assert.equal(order.warehouseTotalArea, 1200);
  assert.equal(order.qty, 15);
  assert.equal(order.unitPrice, 0.3);
  assert.equal(createOrder(as(s, 'provider'), 'demo-seeb-1', draft, ctx).ok, false);
});

test('provider listing validates photos, capacity and location before review', () => {
  const s = as(seedState(today), 'provider');
  const input = { ar: 'مستودع', en: 'Warehouse', city: 'السيب', cityEn: 'Seeb', price: 1, descAr: '', descEn: '', warehouse, coordinates: { lat: 23.65, lng: 58.18 }, photos: [{ url: 'https://example.com/photo.jpg', kind: 'real' as const }] };
  const r = unwrap(saveResource(s, input, ctx));
  const saved = r.state.resources.find(x => x.id === r.value)!;
  assert.equal(saved.status, 'pending');
  assert.deepEqual(saved.warehouse, warehouse);
  assert.equal(saved.unitEn, '10 m² / day');
  assert.equal(saveResource(s, { ...input, warehouse: undefined }, ctx).ok, false);
  assert.equal(saveResource(s, { ...input, coordinates: { lat: NaN, lng: 58 } }, ctx).ok, false);
  assert.equal(saveResource(s, { ...input, photos: [{ url: 'javascript:alert(1)', kind: 'real' }] }, ctx).ok, false);
  assert.equal(saveResource(as(s, 'client'), input, ctx).ok, false);
  assert.equal(saveResource(s, { ...input, id: 'r1' }, ctx).ok, false);
  for (const u of ['javascript:alert(1)', 'http://example.com/a.png', '/warehouses/../secret']) assert.equal(validPhotoUrl(u), false);
});

test('feedback appears for its service and provider only after completion and survives reload', () => {
  const c = unwrap(createOrder(as(seedState(today), 'client'), 'demo-seeb-1', { ...draft, qty: 150 }, ctx));
  const id = c.value;
  assert.equal(rateOrder(c.state, id, 5, 'Great storage', ctx).ok, false);
  let s = unwrap(transition(as(c.state, 'provider'), id, 'accept', ctx)).state;
  s = unwrap(transition(as(s, 'client'), id, 'pay', ctx)).state;
  s = unwrap(transition(as(s, 'provider'), id, 'complete', ctx)).state;
  s = unwrap(rateOrder(as(s, 'client'), id, 5, '  Great storage  ', ctx)).state;
  assert.deepEqual(resourceRating(s.orders, 'demo-seeb-1'), { avg: 5, count: 1 });
  assert.deepEqual(resourceRating(s.orders, 'demo-seeb-2'), { avg: 0, count: 0 });
  assert.deepEqual(providerRating(s.orders, 'p3'), { avg: 5, count: 2 });
  assert.equal(rateOrder(s, id, 4, 'again', ctx).ok, false);
  const restored = migrate(JSON.parse(JSON.stringify(s)), today);
  assert.equal(restored.orders.find(o => o.id === id)!.reviewText, 'Great storage');
  assert.equal(restored.orders.find(o => o.id === id)!.reviewedAt, ctx.now);
});

test('catalog migration appends examples once without overwriting saved edits or orders', () => {
  const old = seedState(today);
  delete old.catalogRevision;
  old.resources = old.resources.filter(r => !r.id.startsWith('demo-seeb-'));
  old.resources[0].ar = 'تعديل محفوظ';
  const restored = migrate(old, today);
  assert.equal(restored.resources.length, old.resources.length + 2);
  assert.equal(restored.resources[0].ar, 'تعديل محفوظ');
  assert.deepEqual(restored.orders, old.orders);
  assert.equal(migrate(restored, today).resources.length, restored.resources.length);
  restored.resources = restored.resources.filter(r => r.id !== 'demo-seeb-1');
  assert.equal(migrate(restored, today).resources.some(r => r.id === 'demo-seeb-1'), false);
});
