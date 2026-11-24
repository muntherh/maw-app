import type { Coordinates, Order, Resource, Warehouse } from "./types.ts";

export function normalizeSearch(value: string) {
  return value.toLowerCase().normalize("NFKC").replace(/[\u064B-\u065F\u0670ـ]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").trim();
}
export function matchesResource(r: Resource, query: string, provider = "") {
  const hay = normalizeSearch(`${r.ar} ${r.en} ${r.city} ${r.cityEn} ${r.descAr} ${r.descEn} ${provider}`);
  return normalizeSearch(query).split(/\s+/).filter(Boolean).every(word => hay.includes(word));
}
export function validCoordinates(c: Coordinates | undefined): c is Coordinates {
  return !!c && Number.isFinite(c.lat) && Number.isFinite(c.lng) && Math.abs(c.lat) <= 90 && Math.abs(c.lng) <= 180;
}
export function distanceKm(a: Coordinates, b: Coordinates) {
  const rad = (n: number) => n * Math.PI / 180;
  const dlat = rad(b.lat - a.lat), dlng = rad(b.lng - a.lng);
  const h = Math.sin(dlat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dlng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(Math.min(1, h)), Math.sqrt(Math.max(0, 1 - h)));
}
export function validWarehouse(w: Warehouse | undefined): w is Warehouse {
  return !!w && [w.totalArea, w.availableArea, w.areaPerUnit].every(Number.isFinite)
    && w.totalArea > 0 && w.totalArea <= 100000 && w.availableArea >= 0
    && w.availableArea <= w.totalArea && w.areaPerUnit > 0 && w.areaPerUnit <= w.totalArea;
}
export function areaQuantity(area: number, w: Warehouse) { return Math.ceil(area / w.areaPerUnit); }
export function validRequestedArea(area: number | undefined, w: Warehouse) {
  return validWarehouse(w) && typeof area === "number" && Number.isFinite(area) && area > 0
    && areaQuantity(area, w) * w.areaPerUnit <= w.availableArea;
}
export function validPhotoUrl(url: string) {
  if (url.startsWith("/warehouses/") && !url.includes("..")) return true;
  try { return new URL(url).protocol === "https:" && url.length <= 2048; } catch { return false; }
}
export function resourceRating(orders: Order[], resourceId: string) {
  const rated = orders.filter(o => o.resourceId === resourceId && o.status === "completed" && o.review >= 1 && o.review <= 5);
  return { count: rated.length, avg: rated.length ? rated.reduce((n, o) => n + o.review, 0) / rated.length : 0 };
}
