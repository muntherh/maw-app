import { areaQuantity, distanceKm, normalizeSearch, resourceRating, validWarehouse } from "./discovery.ts";
import { addDays, blockedOverlap, isVisible, LIMITS, parseISO, round3 } from "./rules.ts";
import type { Category, Provider, Resource, StoreState } from "./types.ts";

/*
  المساعد الذكي — منطق نقي بلا واجهة.
  1) فهم الاحتياج (Brief) من كلام المستخدم: محلياً بقواعد بسيطة هنا، أو من Claude عبر الخادم (نفس الشكل، ثم sanitizeBrief).
  2) ما الناقص؟ سؤال واحد في كل مرة (missingField).
  3) الخطة: مطابقة الموارد المنشورة فقط، التحقق من تقويم المزود، والحساب بنفس قاعدة الطلب (سعر × كمية × أيام).
  الأسعار والتوفر يقررها هذا الملف من بيانات المنصة — النموذج اللغوي لا يخترع سعراً أو مزوداً.
*/

export type NeedKind =
  | "general"
  | "loading"
  | "forklift"
  | "picking"
  | "supervisor"
  | "truck"
  | "heavy"
  | "refrigerated"
  | "flatbed"
  | "parcel"
  | "warehouse"
  | "cold"
  | "yard";

export type Need = { category: Category; kind: NeedKind; qty?: number; area?: number };

export type Brief = {
  needs: Need[];
  /** المدينة بالاسم الإنجليزي (نفس مفتاح cityEn في الموارد) */
  city?: string;
  /** تاريخ البدء YYYY-MM-DD */
  date?: string;
  days?: number;
  /** الميزانية الإجمالية بالريال (اختيارية) */
  budget?: number;
};

export const emptyBrief = (): Brief => ({ needs: [] });

/* ———————————————— المدن ———————————————— */

export const AGENT_CITIES: { en: string; ar: string; lat: number; lng: number; words: string[] }[] = [
  { en: "Muscat", ar: "مسقط", lat: 23.59, lng: 58.41, words: ["مسقط", "muscat", "مطرح", "الخوير", "روي"] },
  { en: "Seeb", ar: "السيب", lat: 23.67, lng: 58.19, words: ["السيب", "seeb", "المعبيله", "الموالح"] },
  { en: "Barka", ar: "بركاء", lat: 23.68, lng: 57.89, words: ["بركاء", "بركا", "barka"] },
  { en: "Sohar", ar: "صحار", lat: 24.35, lng: 56.71, words: ["صحار", "sohar"] },
  { en: "Nizwa", ar: "نزوى", lat: 22.93, lng: 57.53, words: ["نزوي", "نزوى", "nizwa"] },
  { en: "Sur", ar: "صور", lat: 22.57, lng: 59.53, words: ["صور", "sur"] },
  { en: "Duqm", ar: "الدقم", lat: 19.65, lng: 57.7, words: ["الدقم", "دقم", "duqm"] },
  { en: "Salalah", ar: "صلالة", lat: 17.02, lng: 54.09, words: ["صلاله", "صلالة", "salalah"] },
];

export const cityInfo = (en: string | undefined) => AGENT_CITIES.find((c) => c.en === en);

/** المسافة التقريبية بين مدينتين (كم) — صفر للمدينة نفسها، ومسقط والسيب تُعامل كمنطقة واحدة قريبة */
export function cityDistance(a: string | undefined, b: string | undefined) {
  const x = cityInfo(a), y = cityInfo(b);
  if (!x || !y) return 0;
  return Math.round(distanceKm(x, y));
}

/* ———————————————— فهم النص (بديل محلي) ———————————————— */

const DIGITS: Record<string, string> = { "٠": "0", "١": "1", "٢": "2", "٣": "3", "٤": "4", "٥": "5", "٦": "6", "٧": "7", "٨": "8", "٩": "9", "۰": "0", "۱": "1", "۲": "2", "۳": "3", "۴": "4", "۵": "5", "۶": "6", "۷": "7", "۸": "8", "۹": "9" };

// الكلمات بعد normalizeSearch (بلا تشكيل، والألف موحدة، والياء بدل الألف المقصورة). التاء المربوطة تبقى.
const NUMBER_WORDS: [RegExp, number][] = [
  [/^(?:واحد|واحده|واحدة|one)$/, 1],
  [/^(?:اثنين|اثنان|ثنين|two)$/, 2],
  [/^(?:ثلاث|ثلاثه|ثلاثة|three)$/, 3],
  [/^(?:اربع|اربعه|اربعة|four)$/, 4],
  [/^(?:خمس|خمسه|خمسة|five)$/, 5],
  [/^(?:ست|سته|ستة|six)$/, 6],
  [/^(?:سبع|سبعه|سبعة|seven)$/, 7],
  [/^(?:ثمان|ثماني|ثمانيه|ثمانية|eight)$/, 8],
  [/^(?:تسع|تسعه|تسعة|nine)$/, 9],
  [/^(?:عشر|عشره|عشرة|ten)$/, 10],
  [/^(?:عشرين|عشرون|twenty)$/, 20],
  [/^(?:ثلاثين|thirty)$/, 30],
  [/^(?:اربعين|forty)$/, 40],
  [/^(?:خمسين|fifty)$/, 50],
  [/^(?:مية|ميه|مئة|مائة|hundred)$/, 100],
];

/** توحيد النص: أرقام لاتينية، أرقام مكتوبة بالحروف، ومسافات حول الأرقام الملتصقة بالكلمات */
export function normalizeText(text: string) {
  let s = normalizeSearch(text.replace(/[٠-٩۰-۹]/g, (d) => DIGITS[d] ?? d)).replace(/[،,؛;!؟?.]+/g, " ");
  s = s.replace(/(\d)([^\d\s.])/g, "$1 $2").replace(/([^\d\s.])(\d)/g, "$1 $2");
  return s
    .split(/\s+/)
    .map((w) => {
      const bare = w.replace(/^و(?=.{3,})/, "");
      for (const [re, n] of NUMBER_WORDS) if (re.test(w) || re.test(bare)) return String(n);
      return w;
    })
    .join(" ")
    .trim();
}

// كلمة تبدأ بها كلمة في النص، مع السوابق الشائعة: و/ب/ل/ف/ك ثم «ال» اختيارياً (والمستودع، بالشاحنة، للتخزين)
const has = (s: string, words: string[]) => words.some((w) => new RegExp(`(?:^|\\s)(?:[وبلفك])?(?:ال|لل)?${w}`).test(s));

const W = {
  employees: ["عمال", "عامل", "عماله", "عمالة", "موظف", "طاقم", "انفار", "نفر", "اشخاص", "شخص", "مشغل", "مشرف", "worker", "staff", "labo", "crew", "manpower", "people", "operator", "supervisor", "hands"],
  shipping: ["شاحن", "نقل", "شحن", "توصيل", "تريل", "دينه", "دينة", "سيار", "وانيت", "فان", "truck", "transport", "shipping", "delivery", "deliver", "haul", "van", "lorr", "trip"],
  storage: ["مستودع", "مخزن", "مخازن", "تخزين", "ساحه", "ساحة", "مساحه", "مساحة", "storage", "warehouse", "store ", "yard", "space"],
  cold: ["مبرد", "تبريد", "مثلج", "مجمد", "بارد", "refrigerat", "chilled", "cold", "frozen", "freez"],
  forklift: ["رافعه", "رافعة", "فوركلفت", "forklift"],
  picking: ["فرز", "تغليف", "تجهيز", "تعبئه", "تعبئة", "picking", "packing", "pack "],
  loading: ["تحميل", "تفريغ", "شيل", "loading", "unloading"],
  supervisor: ["مشرف", "supervisor"],
  heavy: ["ثقيل", "ثقيله", "ثقيلة", "10 طن", "heavy", "10 ton"],
  flatbed: ["مسطح", "معدات", "flatbed", "equipment"],
  parcel: ["طرود", "طرد", "parcel", "packages"],
  yard: ["ساحه مفتوحه", "ساحة مفتوحة", "مكشوف", "حاويات", "open yard", "container"],
};

const EMP_UNIT = "(?:عمال|عامل|موظف|موظفين|اشخاص|شخص|انفار|نفر|workers?|staff|people|persons?|crew|hands)";
const TRUCK_UNIT = "(?:شاحنات|شاحنه|شاحنة|سيارات|سياره|سيارة|رحلات|رحله|رحلة|نقلات|نقله|نقلة|شحنات|شحنه|شحنة|trucks?|vans?|trips?|shipments?|loads?)";

function firstNumber(s: string, re: RegExp) {
  const m = s.match(re);
  return m ? Number(m[1]) : undefined;
}

const MONTHS: [RegExp, number][] = [
  [/^(?:يناير|jan(?:uary)?)$/, 0], [/^(?:فبراير|feb(?:ruary)?)$/, 1], [/^(?:مارس|mar(?:ch)?)$/, 2], [/^(?:ابريل|apr(?:il)?)$/, 3],
  [/^(?:مايو|may)$/, 4], [/^(?:يونيو|jun(?:e)?)$/, 5], [/^(?:يوليو|jul(?:y)?)$/, 6], [/^(?:اغسطس|aug(?:ust)?)$/, 7],
  [/^(?:سبتمبر|sep(?:t(?:ember)?)?)$/, 8], [/^(?:اكتوبر|oct(?:ober)?)$/, 9], [/^(?:نوفمبر|nov(?:ember)?)$/, 10], [/^(?:ديسمبر|dec(?:ember)?)$/, 11],
];
const WEEKDAYS: [RegExp, number][] = [
  // بالعربي مع «ال» فقط: «احد» وحدها تعني «شخص» في اللهجة
  [/^(?:يوم)?الاحد$|^sunday$/, 0], [/^الاثنين$|^monday$/, 1], [/^الثلاثاء$|^tuesday$/, 2], [/^الاربعاء$|^wednesday$/, 3],
  [/^الخميس$|^thursday$/, 4], [/^الجمعه$|^الجمعة$|^friday$/, 5], [/^السبت$|^saturday$/, 6],
];

/** تاريخ البدء من عبارات مثل: بكرة، بعد 3 أيام، الأسبوع الجاي، السبت، 15 ديسمبر */
function parseDate(s: string, today: string): string | undefined {
  const words = s.split(" ");
  if (/(?:^| )(?:بعد بكره|بعد بكرة|بعد غد|day after tomorrow)/.test(s)) return addDays(today, 2);
  const after = s.match(/(?:بعد|in) (\d+) (?:يوم|ايام|days?)/);
  if (after) return addDays(today, Number(after[1]));
  if (/(?:بعد|in) (?:يومين|2 days)/.test(s)) return addDays(today, 2);
  if (/(?:^| )(?:بكره|بكرة|باكر|غدا|غدوه|tomorrow)(?: |$)/.test(s)) return addDays(today, 1);
  if (/(?:^| )(?:اليوم|today)(?: |$)/.test(s) && !/(?:لمده|لمدة|for) (?:اليوم|today)/.test(s)) return today;
  if (/(?:الاسبوع|الأسبوع|اسبوع) (?:الجاي|القادم|الياي|المقبل)|next week/.test(s)) return addDays(today, 7);
  if (/(?:الشهر) (?:الجاي|القادم|الياي|المقبل)|next month/.test(s)) return addDays(today, 30);
  for (let i = 0; i < words.length; i++) {
    const n = Number(words[i]);
    const month = MONTHS.find(([re]) => re.test(words[i + 1] ?? ""))?.[1];
    if (Number.isInteger(n) && n >= 1 && n <= 31 && month !== undefined) {
      const t = parseISO(today);
      let y = t.getFullYear();
      const pad = (k: number) => String(k).padStart(2, "0");
      let iso = `${y}-${pad(month + 1)}-${pad(n)}`;
      if (iso < today) iso = `${++y}-${pad(month + 1)}-${pad(n)}`;
      return iso;
    }
  }
  for (const w of words) {
    const day = WEEKDAYS.find(([re]) => re.test(w))?.[1];
    if (day !== undefined) {
      const diff = (day - parseISO(today).getDay() + 7) % 7 || 7;
      return addDays(today, diff);
    }
  }
  return undefined;
}

function parseDays(s: string): number | undefined {
  const clean = s
    .replace(/(?:بعد|in) (?:\d+ )?(?:يوم|ايام|يومين|days?)/g, " ")
    .replace(/next (?:week|month)|(?:الاسبوع|الشهر) (?:الجاي|القادم|الياي|المقبل)/g, " ");
  const n = firstNumber(clean, /(\d+) (?:يوم|ايام|days?)/);
  if (n) return n;
  const weeks = firstNumber(clean, /(\d+) (?:اسابيع|اسبوع|weeks?)/);
  if (weeks) return weeks * 7;
  const months = firstNumber(clean, /(\d+) (?:شهور|اشهر|شهر|months?)/);
  if (months) return months * 30;
  if (/يومين|2 days/.test(clean)) return 2;
  if (/اسبوعين|two weeks|2 weeks/.test(clean)) return 14;
  if (/شهرين|two months/.test(clean)) return 60;
  if (/(?:^| )(?:اسبوع|week)(?: |$)/.test(clean)) return 7;
  if (/(?:^| )(?:شهر|month)(?: |$)/.test(clean)) return 30;
  if (/(?:يوم 1|1 day|لمده يوم|لمدة يوم|for a day)/.test(clean)) return 1;
  return undefined;
}

function parseBudget(s: string): number | undefined {
  return (
    firstNumber(s, /(?:ميزانيه|ميزانية|ميزانيتي|budget|بحدود|حدود|ما يتجاوز|لا يتجاوز|under|max)\D{0,12}(\d+(?:\.\d+)?)/) ??
    firstNumber(s, /(\d+(?:\.\d+)?) (?:ريال|ر ع|omr|rial|riyal)/)
  );
}

/** الاحتياج كما فُهم من رسالة واحدة. لا يعرف شيئاً عن الرسائل السابقة — الدمج في mergeBrief. */
export function parseMessage(text: string, today: string): Brief & { bareNumber?: number } {
  const s = ` ${normalizeText(text)} `;
  const needs: Need[] = [];
  const cold = has(s, W.cold);
  const area = firstNumber(s, /(\d+(?:\.\d+)?) (?:م 2|م2|م ²|م²|متر|امتار|مترمربع|m 2|m2|m²|sqm|square|sq)/);

  // العمالة: قد تكون أكثر من نوع في رسالة واحدة (5 عمال تحميل + مشغل رافعة)
  const empQty = firstNumber(s, new RegExp(`(\\d+) ${EMP_UNIT}`)) ?? (/(?:عاملين|شخصين|موظفين اثنين)/.test(s) ? 2 : undefined);
  const forklift = has(s, W.forklift);
  const supervisor = has(s, W.supervisor);
  const picking = has(s, W.picking);
  const loading = has(s, W.loading);
  const generalEmp = has(s, W.employees.filter((w) => !["مشغل", "مشرف", "operator", "supervisor"].includes(w))) || (empQty !== undefined && !forklift && !supervisor);
  if (generalEmp || picking || loading) needs.push({ category: "employees", kind: picking ? "picking" : loading ? "loading" : "general", qty: empQty });
  if (forklift) needs.push({ category: "employees", kind: "forklift", qty: firstNumber(s, /(\d+) (?:مشغل|مشغلين|رافعه|رافعات|forklift)/) ?? (generalEmp ? 1 : empQty ?? 1) });
  if (supervisor) needs.push({ category: "employees", kind: "supervisor", qty: firstNumber(s, /(\d+) (?:مشرف|مشرفين|supervisors?)/) ?? 1 });

  const truckQty = firstNumber(s, new RegExp(`(\\d+) ${TRUCK_UNIT}`)) ?? (/(?:شاحنتين|سيارتين|رحلتين|نقلتين|two trucks)/.test(s) ? 2 : undefined);
  if (has(s, W.shipping) || truckQty !== undefined)
    needs.push({ category: "shipping", kind: cold ? "refrigerated" : has(s, W.heavy) ? "heavy" : has(s, W.flatbed) ? "flatbed" : has(s, W.parcel) ? "parcel" : "truck", qty: truckQty });

  if (has(s, W.storage) || (area !== undefined && !needs.some((n) => n.category === "storage")))
    needs.push({ category: "storage", kind: cold ? "cold" : has(s, W.yard) ? "yard" : "warehouse", area });

  const city = AGENT_CITIES.find((c) => c.words.some((w) => new RegExp(`(?:^|\\s)(?:[وبلف]|في |in |at )?${w}(?:\\s|$)`).test(s)))?.en;
  const date = parseDate(s, today);
  const days = parseDays(s);
  const budget = parseBudget(s);
  const nums = s.trim().split(" ").filter((w) => /^\d+(?:\.\d+)?$/.test(w));
  const bareNumber = nums.length === 1 && s.trim().split(" ").length <= 3 ? Number(nums[0]) : undefined;
  return { needs, city, date, days, budget, bareNumber };
}

/* ———————————————— الدمج والتحقق ———————————————— */

export type Field = "needs" | "qty" | "area" | "city" | "date" | "days";

/** دمج ما فهمناه من رسالة جديدة في الاحتياج الحالي. الجديد يكمل الناقص أو يصحح نفس الحقل. */
export function mergeBrief(prev: Brief, next: Brief & { bareNumber?: number }, pending?: { field: Field; index?: number }): Brief {
  const needs = prev.needs.map((n) => ({ ...n }));
  const earlier = [...needs]; // نطابق مع الاحتياجات السابقة فقط — احتياجان في نفس الرسالة يبقيان منفصلين
  const specialist = (k: NeedKind) => k === "forklift" || k === "supervisor";
  const refines = (x: Need, n: Need) =>
    x.category === n.category && (n.category !== "employees" || x.kind === n.kind || (n.kind === "general" && !specialist(x.kind)) || (x.kind === "general" && !specialist(n.kind)));
  for (const n of next.needs) {
    const same = earlier.find((x) => refines(x, n)) ?? (n.kind === "general" ? earlier.find((x) => x.category === n.category) : undefined);
    if (same) {
      // نوع محدد يحل محل العام فقط: «شاحنة» لاحقاً لا تلغي «مبردة» التي قيلت قبلها
      const generic: NeedKind[] = ["general", "truck", "warehouse"];
      if (!generic.includes(n.kind) && (generic.includes(same.kind) || same.category !== "employees")) same.kind = n.kind;
      if (n.qty !== undefined) same.qty = n.qty;
      if (n.area !== undefined) same.area = n.area;
    } else needs.push({ ...n });
  }
  const out: Brief = {
    needs,
    city: next.city ?? prev.city,
    date: next.date ?? prev.date,
    days: next.days ?? prev.days,
    budget: next.budget ?? prev.budget,
  };
  // جواب مختصر على سؤال معلّق: «5» بعد «كم عامل؟»
  if (pending && next.bareNumber !== undefined) {
    const target = pending.index !== undefined ? out.needs[pending.index] : undefined;
    if (pending.field === "qty" && target && target.qty === undefined) target.qty = next.bareNumber;
    else if (pending.field === "area" && target && target.area === undefined) target.area = next.bareNumber;
    else if (pending.field === "days" && next.days === undefined) out.days = next.bareNumber;
  }
  return sanitizeBrief(out);
}

const CATS: Category[] = ["employees", "shipping", "storage"];
const KINDS: NeedKind[] = ["general", "loading", "forklift", "picking", "supervisor", "truck", "heavy", "refrigerated", "flatbed", "parcel", "warehouse", "cold", "yard"];

/** ضبط أي احتياج (من المحلل أو من Claude) ضمن حدود المنصة — أي قيمة غير صالحة تُحذف فيُسأل عنها */
export function sanitizeBrief(raw: unknown, today?: string): Brief {
  const b = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const int = (v: unknown, lo: number, hi: number) => (typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : undefined);
  const needs: Need[] = (Array.isArray(b.needs) ? b.needs : [])
    .map((n: Record<string, unknown>) => ({
      category: n?.category as Category,
      kind: (KINDS.includes(n?.kind as NeedKind) ? n.kind : "general") as NeedKind,
      qty: int(n?.qty, LIMITS.qty[0], LIMITS.qty[1]),
      area: int(n?.area, 1, 100000),
    }))
    .filter((n) => CATS.includes(n.category))
    .slice(0, 6);
  const date = typeof b.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(b.date) && (!today || b.date >= today) ? b.date : undefined;
  return {
    needs,
    city: AGENT_CITIES.some((c) => c.en === b.city) ? (b.city as string) : undefined,
    date,
    days: int(b.days, LIMITS.days[0], LIMITS.days[1]),
    budget: typeof b.budget === "number" && b.budget > 0 ? round3(b.budget) : undefined,
  };
}

/** أول معلومة ناقصة نسأل عنها — سؤال واحد في كل مرة بترتيب منطقي */
export function missingField(b: Brief): { field: Field; index?: number } | null {
  if (!b.needs.length) return { field: "needs" };
  if (!b.city) return { field: "city" };
  const qi = b.needs.findIndex((n) => n.category !== "storage" && n.qty === undefined);
  if (qi >= 0) return { field: "qty", index: qi };
  const ai = b.needs.findIndex((n) => n.category === "storage" && n.area === undefined);
  if (ai >= 0) return { field: "area", index: ai };
  if (!b.date) return { field: "date" };
  if (!b.days) return { field: "days" };
  return null;
}

/* ———————————————— الخطة ———————————————— */

const KIND_TEXT: Partial<Record<NeedKind, string[]>> = {
  loading: ["loading", "warehouse workers"],
  forklift: ["forklift"],
  picking: ["picking"],
  supervisor: ["supervisor"],
  truck: ["cargo truck", "3-ton", "7-ton"],
  heavy: ["10-ton", "7-ton", "heavy"],
  refrigerated: ["refrigerated"],
  flatbed: ["flatbed"],
  parcel: ["parcel", "van"],
  cold: ["cold", "refrigerated"],
  yard: ["yard"],
};

/** هل يطابق المورد نوع الاحتياج؟ exact: مطابق تماماً، alt: من نفس الفئة كبديل */
function kindFit(r: Resource, n: Need): "exact" | "alt" | null {
  if (r.type !== n.category) return null;
  const hay = r.en.toLowerCase();
  const words = KIND_TEXT[n.kind];
  if (!words) {
    // general / warehouse: أي مورد عام من الفئة — نستبعد التخصصات الواضحة
    const special = n.category === "employees" ? ["forklift", "supervisor"] : n.category === "storage" ? ["cold", "yard"] : ["refrigerated"];
    return special.some((w) => hay.includes(w)) ? "alt" : "exact";
  }
  return words.some((w) => hay.includes(w)) ? "exact" : n.kind === "truck" || n.kind === "loading" ? "alt" : null;
}

export type PlanItem = {
  need: Need;
  resourceId: string;
  providerId: string;
  /** الكمية كما تُرسل في الطلب (للمستودعات: وحدات المساحة) */
  qty: number;
  area?: number;
  unitPrice: number;
  total: number;
  distanceKm: number;
  fit: "exact" | "alt";
  rating: { avg: number; count: number };
  /** كم عرضاً قورن لهذا البند، ومدى أسعار الوحدة بينها */
  offers: number;
  priceRange: [number, number];
};

export type PlanKey = "cheapest" | "nearest" | "simplest";

export type PlanOption = { keys: PlanKey[]; items: PlanItem[]; total: number; providers: number; maxDistance: number; withinBudget: boolean | null };

export type PlanGap = { need: Need; reason: "no_match" | "capacity" | "blocked" };

export type Plan = {
  options: PlanOption[];
  gaps: PlanGap[];
  /** كم مزوداً معتمداً وكم خدمة منشورة فُحصت — أرقام حقيقية من بيانات العرض */
  scanned: { providers: number; resources: number; candidates: number };
  /** الفرق بين أوفر خطة وأغلى تركيبة متاحة لنفس الاحتياج */
  spread: number;
};

function candidatesFor(n: Need, b: Brief, s: StoreState, providers: Map<string, Provider>) {
  const out: PlanItem[] = [];
  let blocked = 0, capacity = 0;
  for (const r of s.resources) {
    const p = providers.get(r.providerId);
    if (!isVisible(r, p)) continue;
    const fit = kindFit(r, n);
    if (!fit) continue;
    if (blockedOverlap(p, b.date ?? "", b.days ?? 1).length) {
      blocked++;
      continue;
    }
    let qty = n.qty ?? 1;
    let area: number | undefined;
    if (n.category === "storage") {
      if (r.warehouse && validWarehouse(r.warehouse)) {
        area = n.area ?? r.warehouse.areaPerUnit;
        qty = areaQuantity(area, r.warehouse);
        if (qty * r.warehouse.areaPerUnit > r.warehouse.availableArea) {
          capacity++;
          continue;
        }
      } else if (n.area !== undefined) continue; // وحدات بلا مساحة معروفة لا تُقارن بطلب بالمتر
    }
    if (qty > LIMITS.qty[1] && !r.warehouse) {
      capacity++;
      continue;
    }
    out.push({
      need: n,
      resourceId: r.id,
      providerId: r.providerId,
      qty,
      area,
      unitPrice: r.price,
      total: round3(r.price * qty * (b.days ?? 1)),
      distanceKm: cityDistance(b.city, r.cityEn),
      fit,
      rating: resourceRating(s.orders, r.id),
      offers: 0,
      priceRange: [r.price, r.price],
    });
  }
  // المطابق تماماً أولاً؛ البديل يُستخدم فقط إن لم يوجد مطابق
  const exact = out.filter((c) => c.fit === "exact");
  const pool = exact.length ? exact : out;
  // القرب قبل السعر: عمالة أو مستودع على بعد 1000 كم ليس «أوفر» فعلياً. نقارن فقط ضمن نطاق معقول من أقرب خيار.
  const near = Math.min(...pool.map((c) => c.distanceKm));
  const reach = n.category === "shipping" ? 250 : 120;
  const list = pool.filter((c) => c.distanceKm <= near + reach);
  const prices = list.map((c) => c.unitPrice);
  const range: [number, number] = [Math.min(...prices), Math.max(...prices)];
  return { list: list.map((c) => ({ ...c, offers: list.length, priceRange: range })), blocked, capacity };
}

const sum = (xs: number[]) => round3(xs.reduce((a, x) => a + x, 0));

function option(keys: PlanKey[], items: PlanItem[], budget?: number): PlanOption {
  const total = sum(items.map((i) => i.total));
  return { keys, items, total, providers: new Set(items.map((i) => i.providerId)).size, maxDistance: Math.max(0, ...items.map((i) => i.distanceKm)), withinBudget: budget ? total <= budget : null };
}

export function buildPlan(s: StoreState, b: Brief): Plan {
  const providers = new Map(s.providers.map((p) => [p.id, p]));
  const published = s.resources.filter((r) => isVisible(r, providers.get(r.providerId)));
  const gaps: PlanGap[] = [];
  const lists: PlanItem[][] = [];
  for (const n of b.needs) {
    const { list, blocked, capacity } = candidatesFor(n, b, s, providers);
    if (list.length) lists.push(list);
    else gaps.push({ need: n, reason: blocked ? "blocked" : capacity ? "capacity" : "no_match" });
  }
  const scanned = { providers: new Set(published.map((r) => r.providerId)).size, resources: published.length, candidates: lists.reduce((a, l) => a + l.length, 0) };
  if (!lists.length) return { options: [], gaps, scanned, spread: 0 };

  const byCost = (a: PlanItem, z: PlanItem) => a.total - z.total || a.distanceKm - z.distanceKm;
  const byNear = (a: PlanItem, z: PlanItem) => a.distanceKm - z.distanceKm || a.total - z.total;
  const cheapest = lists.map((l) => [...l].sort(byCost)[0]);
  const nearest = lists.map((l) => [...l].sort(byNear)[0]);

  // أقل عدد مزودين: نبدأ بالاحتياج الأقل خيارات، ونفضّل مزوداً اخترناه سابقاً، ثم الأقرب، ثم الأرخص
  const order = lists.map((l, i) => i).sort((a, z) => lists[a].length - lists[z].length);
  const chosen = new Set<string>();
  const simplest: PlanItem[] = new Array(lists.length);
  for (const i of order) {
    const pick = [...lists[i]].sort((a, z) => Number(chosen.has(z.providerId)) - Number(chosen.has(a.providerId)) || byNear(a, z))[0];
    chosen.add(pick.providerId);
    simplest[i] = pick;
  }

  const raw: PlanOption[] = [option(["cheapest"], cheapest, b.budget), option(["nearest"], nearest, b.budget), option(["simplest"], simplest, b.budget)];
  const options: PlanOption[] = [];
  for (const o of raw) {
    const sig = o.items.map((i) => i.resourceId).join("|");
    const twin = options.find((x) => x.items.map((i) => i.resourceId).join("|") === sig);
    if (twin) twin.keys.push(...o.keys);
    else options.push(o);
  }
  const priciest = sum(lists.map((l) => Math.max(...l.map((c) => c.total))));
  return { options, gaps, scanned, spread: round3(Math.max(0, priciest - options[0].total)) };
}

/** نهاية الفترة (آخر يوم) للعرض في التقرير */
export const briefEnd = (b: Brief) => (b.date && b.days ? addDays(b.date, b.days - 1) : undefined);
