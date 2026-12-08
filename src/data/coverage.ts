// مدن خريطة التغطية. الإحداثيات جغرافية حقيقية (تقريبية)، والموانئ معالم عامة معروفة.
// عدد الموارد في كل مدينة يُحسب من بيانات العرض التجريبي — لا أرقام تغطية أو تشغيل حقيقية هنا.
// المسارات بين المدن توضيحية لحركة الطلبات، وليست خطوط شحن فعلية.

import { project } from "./omanGeo";

type T = { ar: string; en: string };

/** side: جهة التسمية من النقطة (جهة فيزيائية ثابتة لا تنعكس مع الاتجاه، لأن الخريطة لا تنعكس) */
/** includes: مدن أخرى تُحسب مواردها ضمن هذه النقطة (ولايات قريبة من نفس المحافظة) */
export type CoverageCity = { id: string; name: T; port?: T; lon: number; lat: number; side: "left" | "right" | "top" | "bottom"; includes?: string[] };

export const COVERAGE_CITIES: CoverageCity[] = [
  { id: "Muscat", name: { ar: "مسقط", en: "Muscat" }, lon: 58.41, lat: 23.59, side: "right", includes: ["Seeb"] },
  { id: "Barka", name: { ar: "بركاء", en: "Barka" }, lon: 57.89, lat: 23.68, side: "top" },
  { id: "Sohar", name: { ar: "صحار", en: "Sohar" }, port: { ar: "ميناء صحار", en: "Port of Sohar" }, lon: 56.71, lat: 24.35, side: "left" },
  { id: "Nizwa", name: { ar: "نزوى", en: "Nizwa" }, lon: 57.53, lat: 22.93, side: "left" },
  { id: "Sur", name: { ar: "صور", en: "Sur" }, lon: 59.53, lat: 22.57, side: "bottom" },
  { id: "Duqm", name: { ar: "الدقم", en: "Duqm" }, port: { ar: "ميناء الدقم", en: "Port of Duqm" }, lon: 57.7, lat: 19.65, side: "right" },
  { id: "Salalah", name: { ar: "صلالة", en: "Salalah" }, port: { ar: "ميناء صلالة", en: "Port of Salalah" }, lon: 54.09, lat: 17.02, side: "top" },
];

/** مسارات توضيحية: الساحل الشمالي، الداخل، والطريق جنوباً إلى الدقم وصلالة */
export const COVERAGE_ROUTES = [
  { a: "Sohar", b: "Barka", bend: -0.12 },
  { a: "Barka", b: "Muscat", bend: -0.2 },
  { a: "Muscat", b: "Nizwa", bend: 0.14 },
  { a: "Muscat", b: "Sur", bend: -0.14 },
  { a: "Barka", b: "Nizwa", bend: -0.1 },
  { a: "Nizwa", b: "Duqm", bend: -0.12 },
  { a: "Duqm", b: "Salalah", bend: -0.1 },
  { a: "Nizwa", b: "Salalah", bend: 0.1 },
];

/** تسميات جغرافية خافتة حول الخريطة */
export const AREA_LABELS: { name: T; lon: number; lat: number; sea?: boolean }[] = [
  { name: { ar: "خليج عُمان", en: "Gulf of Oman" }, lon: 58.6, lat: 24.75, sea: true },
  { name: { ar: "بحر العرب", en: "Arabian Sea" }, lon: 59.0, lat: 19.2, sea: true },
  { name: { ar: "الإمارات", en: "UAE" }, lon: 54.6, lat: 24.0 },
  { name: { ar: "السعودية", en: "Saudi Arabia" }, lon: 53.0, lat: 21.4 },
  { name: { ar: "اليمن", en: "Yemen" }, lon: 52.5, lat: 17.4 },
];

export const cityPoint = (c: { lon: number; lat: number }) => project(c.lon, c.lat);

/** موارد نقطة على الخريطة: المدينة نفسها وما تضمّه من ولايات */
export function cityItems<T>(byCity: Record<string, T[]>, c: CoverageCity): T[] {
  return [c.id, ...(c.includes ?? [])].flatMap((k) => byCity[k] ?? []);
}
