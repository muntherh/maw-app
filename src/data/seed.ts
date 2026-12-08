// البيانات التجريبية للمنصة — نفس مزودي وموارد النموذج الأولي.
// كلها افتراضية لأغراض العرض فقط، ولا تمثل جهات أو أسعاراً أو عملاء حقيقيين.
// تواريخ الطلبات نسبية لليوم حتى يبقى العرض منطقياً متى فُتح.

import { addDays } from "../lib/domain/rules.ts";
import type { Activity, ActivityType, Order, OrderEvent, OrderStatus, Provider, Resource, Role, StoreState } from "../lib/domain/types.ts";

export type { Category, Dispute, Message, Order, OrderStatus, Provider, Resource, Role } from "../lib/domain/types.ts";

/** نسبة عمولة المنصة الافتراضية في المرحلة التجريبية */
export const PLATFORM_FEE = 0.1;

/** يرتفع كلما أضيفت موارد أو مزودون افتراضيون؛ الترحيل يضيف الناقص منها للبيانات المحفوظة */
export const CATALOG_REVISION = 2;

export const seedProviders = (today: string): Provider[] => [
  { id: "p1", ar: "رفد للقوى العاملة", en: "Rafd Workforce", status: "approved", doc: "approved", city: "مسقط", cityEn: "Muscat", type: "employees", createdAt: addDays(today, -60), blocked: [addDays(today, 9), addDays(today, 10)] },
  { id: "p2", ar: "جسور النقل", en: "Jusoor Transport", status: "approved", doc: "approved", city: "صحار", cityEn: "Sohar", type: "shipping", createdAt: addDays(today, -55), blocked: [] },
  { id: "p3", ar: "مدار للتخزين", en: "Madar Storage", status: "approved", doc: "approved", city: "مسقط", cityEn: "Muscat", type: "storage", createdAt: addDays(today, -50), blocked: [] },
  {
    id: "p4", ar: "سند للموارد", en: "Sanad Resources", status: "pending", doc: "submitted", city: "نزوى", cityEn: "Nizwa", type: "employees", createdAt: addDays(today, -2), blocked: [],
    profile: { phone: "+968 9000 0004", city: "نزوى", documentName: "commercial-registration.pdf" },
  },
  // مزودون افتراضيون إضافيون (المراجعة 2 من الكتالوج) — يغطون مدناً أكثر حتى يجد المساعد الذكي بدائل حقيقية للمقارنة
  { id: "p5", ar: "مرساة للنقل", en: "Mirsat Transport", status: "approved", doc: "approved", city: "مسقط", cityEn: "Muscat", type: "shipping", createdAt: addDays(today, -48), blocked: [] },
  { id: "p6", ar: "سواعد الباطنة", en: "Sawaed Al Batinah", status: "approved", doc: "approved", city: "صحار", cityEn: "Sohar", type: "employees", createdAt: addDays(today, -45), blocked: [addDays(today, 24), addDays(today, 25)] },
  { id: "p7", ar: "سديم للتخزين", en: "Sadeem Storage", status: "approved", doc: "approved", city: "صحار", cityEn: "Sohar", type: "storage", createdAt: addDays(today, -44), blocked: [] },
  { id: "p8", ar: "خريف للخدمات اللوجستية", en: "Khareef Logistics", status: "approved", doc: "approved", city: "صلالة", cityEn: "Salalah", type: "shipping", createdAt: addDays(today, -40), blocked: [] },
  { id: "p9", ar: "بيرق للعمالة المؤقتة", en: "Bairaq Staffing", status: "approved", doc: "approved", city: "صلالة", cityEn: "Salalah", type: "employees", createdAt: addDays(today, -38), blocked: [] },
  { id: "p10", ar: "منارة صور للخدمات", en: "Manarat Sur Services", status: "approved", doc: "approved", city: "صور", cityEn: "Sur", type: "employees", createdAt: addDays(today, -30), blocked: [] },
  { id: "p11", ar: "رمال الدقم للتخزين", en: "Duqm Sands Storage", status: "approved", doc: "approved", city: "الدقم", cityEn: "Duqm", type: "storage", createdAt: addDays(today, -28), blocked: [] },
];

const r = (x: Omit<Resource, "active">): Resource => ({ ...x, active: true });

export const seedResources: Resource[] = [
  r({ id: "demo-seeb-1", providerId: "p3", type: "storage", ar: "مستودع السيب — نموذج تجريبي", en: "Seeb warehouse — demo",
    city: "السيب", cityEn: "Seeb", price: 0.3, unitAr: "م² / يوم", unitEn: "m² / day", status: "approved",
    descAr: "مستودع افتراضي لتجربة البحث وطلب المساحات. الموقع تقريبي والصورة توضيحية.", descEn: "Sample warehouse for search and area requests. Approximate location and illustrative image.",
    coordinates: { lat: 23.65, lng: 58.18 }, warehouse: { totalArea: 1200, availableArea: 450, areaPerUnit: 1 }, photos: [{ url: "/warehouses/illustration.webp", kind: "ai" }] }),
  r({ id: "demo-seeb-2", providerId: "p3", type: "storage", ar: "مستودع المعبيلة — نموذج تجريبي", en: "Mabela warehouse — demo",
    city: "السيب", cityEn: "Seeb", price: 0.25, unitAr: "م² / يوم", unitEn: "m² / day", status: "approved",
    descAr: "مساحة تخزين افتراضية في المعبيلة، السيب. الموقع تقريبي والصورة توضيحية.", descEn: "Sample storage in Mabela, Seeb. Approximate location and illustrative image.",
    coordinates: { lat: 23.63, lng: 58.12 }, warehouse: { totalArea: 800, availableArea: 200, areaPerUnit: 1 }, photos: [{ url: "/warehouses/illustration.webp", kind: "ai" }] }),
  r({
    id: "r1", providerId: "p1", type: "employees", ar: "عمال تحميل وتفريغ", en: "Loading & unloading crew",
    city: "مسقط", cityEn: "Muscat", price: 16, unitAr: "عامل / يوم", unitEn: "worker / day", status: "approved",
    descAr: "فريق عمالة مؤقتة لدعم عمليات التحميل والتفريغ في المواقع التجارية والمخازن.",
    descEn: "Temporary crew for loading and unloading at storage and business locations.",
  }),
  r({
    id: "r2", providerId: "p1", type: "employees", ar: "مشغل رافعة شوكية", en: "Forklift operator",
    city: "مسقط", cityEn: "Muscat", price: 26, unitAr: "عامل / يوم", unitEn: "worker / day", status: "approved",
    descAr: "مشغل رافعة شوكية للمناولة في المستودعات ضمن فترة متفق عليها.",
    descEn: "Forklift operator for warehouse handling during an agreed period.",
  }),
  r({
    id: "r3", providerId: "p2", type: "shipping", ar: "شاحنة نقل 3 أطنان", en: "3-ton cargo truck",
    city: "صحار", cityEn: "Sohar", price: 42, unitAr: "شحنة / يوم", unitEn: "shipment / day", status: "approved",
    descAr: "خدمة شحن بضائع خفيفة ومتوسطة بجدولة مرنة حسب الطلب.",
    descEn: "Flexible cargo vehicle for light and medium shipments.",
  }),
  r({
    id: "r4", providerId: "p2", type: "shipping", ar: "شاحنة مبردة", en: "Refrigerated truck",
    city: "مسقط", cityEn: "Muscat", price: 58, unitAr: "شحنة / يوم", unitEn: "shipment / day", status: "approved",
    descAr: "خدمة شحن للمنتجات التي تتطلب درجة حرارة مناسبة.",
    descEn: "Vehicle for shipments requiring temperature-controlled handling.",
  }),
  r({
    id: "r5", providerId: "p3", type: "storage", ar: "مساحة تخزين مرنة", en: "Flexible storage space",
    city: "مسقط", cityEn: "Muscat", price: 12, unitAr: "وحدة / يوم", unitEn: "unit / day", status: "approved",
    descAr: "مساحة تخزين قصيرة الأجل للمخزون والبضائع التجارية.",
    descEn: "Short-term storage space for goods and inventory.",
  }),
  r({
    id: "r6", providerId: "p3", type: "storage", ar: "مستودع تخزين مغلق", en: "Secure indoor warehouse",
    city: "صلالة", cityEn: "Salalah", price: 20, unitAr: "وحدة / يوم", unitEn: "unit / day", status: "approved",
    descAr: "مساحة تخزين داخلية مغلقة مع إمكانية جدولة مدة الحجز.",
    descEn: "Enclosed indoor storage with flexible booking duration.",
  }),
  r({
    id: "r7", providerId: "p1", type: "employees", ar: "طاقم فرز وتجهيز", en: "Picking & packing crew",
    city: "بركاء", cityEn: "Barka", price: 19, unitAr: "عامل / يوم", unitEn: "worker / day", status: "approved",
    descAr: "عمالة مؤقتة لتجهيز وفرز الطلبات في المخازن.",
    descEn: "Temporary staff to pick, sort and pack warehouse orders.",
  }),
  r({
    id: "r8", providerId: "p2", type: "shipping", ar: "شاحنة مسطحة", en: "Flatbed truck",
    city: "نزوى", cityEn: "Nizwa", price: 49, unitAr: "شحنة / يوم", unitEn: "shipment / day", status: "approved",
    descAr: "مركبة بسطح تحميل مفتوح لنقل المعدات والبضائع المناسبة.",
    descEn: "Open-platform cargo truck for compatible equipment and goods.",
  }),
  // ——— المراجعة 2: موارد افتراضية إضافية لتجربة المساعد الذكي (أسعار توضيحية) ———
  r({ id: "s1", providerId: "p6", type: "employees", ar: "عمال تحميل وتفريغ", en: "Loading & unloading crew", city: "صحار", cityEn: "Sohar", price: 15, unitAr: "عامل / يوم", unitEn: "worker / day", status: "approved",
    descAr: "عمالة مؤقتة للتحميل والتفريغ في الميناء والمنطقة الصناعية.", descEn: "Temporary loading and unloading crew for the port and industrial area." }),
  r({ id: "s2", providerId: "p6", type: "employees", ar: "مشغل رافعة شوكية", en: "Forklift operator", city: "صحار", cityEn: "Sohar", price: 24, unitAr: "عامل / يوم", unitEn: "worker / day", status: "approved",
    descAr: "مشغل رافعة شوكية معتمد للمستودعات والساحات.", descEn: "Certified forklift operator for warehouses and yards." }),
  r({ id: "s3", providerId: "p6", type: "employees", ar: "مشرف عمليات مستودع", en: "Warehouse operations supervisor", city: "صحار", cityEn: "Sohar", price: 35, unitAr: "مشرف / يوم", unitEn: "supervisor / day", status: "approved",
    descAr: "مشرف ميداني لتنظيم فرق العمالة المؤقتة وتسليم الوردية.", descEn: "On-site supervisor to coordinate temporary crews and shift handovers." }),
  r({ id: "s4", providerId: "p9", type: "employees", ar: "عمال تحميل وتفريغ", en: "Loading & unloading crew", city: "صلالة", cityEn: "Salalah", price: 14, unitAr: "عامل / يوم", unitEn: "worker / day", status: "approved",
    descAr: "فريق تحميل وتفريغ للمستودعات والمواسم.", descEn: "Loading and unloading crew for warehouses and peak seasons." }),
  r({ id: "s5", providerId: "p9", type: "employees", ar: "طاقم فرز وتجهيز", en: "Picking & packing crew", city: "صلالة", cityEn: "Salalah", price: 17, unitAr: "عامل / يوم", unitEn: "worker / day", status: "approved",
    descAr: "عمالة لفرز الطلبات وتغليفها وتجهيزها للشحن.", descEn: "Staff to pick, pack and prepare orders for dispatch." }),
  r({ id: "s6", providerId: "p10", type: "employees", ar: "عمال مستودعات", en: "Warehouse workers", city: "صور", cityEn: "Sur", price: 15, unitAr: "عامل / يوم", unitEn: "worker / day", status: "approved",
    descAr: "عمالة مؤقتة للتحميل والترتيب داخل المستودعات.", descEn: "Temporary staff for loading and organising inside warehouses." }),
  r({ id: "t1", providerId: "p5", type: "shipping", ar: "شاحنة نقل 3 أطنان", en: "3-ton cargo truck", city: "مسقط", cityEn: "Muscat", price: 39, unitAr: "شحنة / يوم", unitEn: "shipment / day", status: "approved",
    descAr: "نقل بضائع داخل مسقط وما حولها بجدولة يومية.", descEn: "Daily cargo runs within Muscat and nearby." }),
  r({ id: "t2", providerId: "p5", type: "shipping", ar: "شاحنة 10 أطنان", en: "10-ton heavy truck", city: "مسقط", cityEn: "Muscat", price: 75, unitAr: "شحنة / يوم", unitEn: "shipment / day", status: "approved",
    descAr: "شاحنة ثقيلة للحمولات الكبيرة بين المدن.", descEn: "Heavy truck for large intercity loads." }),
  r({ id: "t3", providerId: "p5", type: "shipping", ar: "فان توصيل طرود", en: "Parcel delivery van", city: "مسقط", cityEn: "Muscat", price: 22, unitAr: "رحلة / يوم", unitEn: "trip / day", status: "approved",
    descAr: "توصيل طرود ومنتجات خفيفة للعملاء داخل المدينة.", descEn: "Parcel and light goods delivery within the city." }),
  r({ id: "t4", providerId: "p8", type: "shipping", ar: "شاحنة مبردة", en: "Refrigerated truck", city: "صلالة", cityEn: "Salalah", price: 55, unitAr: "شحنة / يوم", unitEn: "shipment / day", status: "approved",
    descAr: "نقل مبرد للأغذية والمنتجات الحساسة للحرارة.", descEn: "Chilled transport for food and temperature-sensitive goods." }),
  r({ id: "t5", providerId: "p8", type: "shipping", ar: "شاحنة 7 أطنان", en: "7-ton cargo truck", city: "صلالة", cityEn: "Salalah", price: 60, unitAr: "شحنة / يوم", unitEn: "shipment / day", status: "approved",
    descAr: "شاحنة متوسطة للنقل بين صلالة والمحافظات.", descEn: "Mid-size truck between Salalah and other governorates." }),
  r({ id: "t6", providerId: "p2", type: "shipping", ar: "شاحنة مبردة", en: "Refrigerated truck", city: "صحار", cityEn: "Sohar", price: 54, unitAr: "شحنة / يوم", unitEn: "shipment / day", status: "approved",
    descAr: "نقل مبرد من ميناء صحار وإليه.", descEn: "Chilled transport to and from Sohar port." }),
  r({ id: "w1", providerId: "p7", type: "storage", ar: "مستودع صحار الصناعية — نموذج تجريبي", en: "Sohar industrial warehouse — demo", city: "صحار", cityEn: "Sohar", price: 0.22, unitAr: "م² / يوم", unitEn: "m² / day", status: "approved",
    descAr: "مستودع جاف افتراضي قرب الميناء. الموقع تقريبي والصورة توضيحية.", descEn: "Sample dry warehouse near the port. Approximate location and illustrative image.",
    coordinates: { lat: 24.36, lng: 56.73 }, warehouse: { totalArea: 3000, availableArea: 1200, areaPerUnit: 1 }, photos: [{ url: "/warehouses/illustration.webp", kind: "ai" }] }),
  r({ id: "w2", providerId: "p7", type: "storage", ar: "مستودع مبرد — صحار — نموذج تجريبي", en: "Cold store, Sohar — demo", city: "صحار", cityEn: "Sohar", price: 0.45, unitAr: "م² / يوم", unitEn: "m² / day", status: "approved",
    descAr: "مساحة تخزين مبردة افتراضية للأغذية. الموقع تقريبي والصورة توضيحية.", descEn: "Sample refrigerated storage for food. Approximate location and illustrative image.",
    coordinates: { lat: 24.34, lng: 56.75 }, warehouse: { totalArea: 800, availableArea: 450, areaPerUnit: 1 }, photos: [{ url: "/warehouses/illustration.webp", kind: "ai" }] }),
  r({ id: "w3", providerId: "p11", type: "storage", ar: "ساحة تخزين مفتوحة — الدقم — نموذج تجريبي", en: "Open storage yard, Duqm — demo", city: "الدقم", cityEn: "Duqm", price: 0.12, unitAr: "م² / يوم", unitEn: "m² / day", status: "approved",
    descAr: "ساحة مفتوحة افتراضية للمعدات والحاويات. الموقع تقريبي والصورة توضيحية.", descEn: "Sample open yard for equipment and containers. Approximate location and illustrative image.",
    coordinates: { lat: 19.67, lng: 57.7 }, warehouse: { totalArea: 5000, availableArea: 3000, areaPerUnit: 1 }, photos: [{ url: "/warehouses/illustration.webp", kind: "ai" }] }),
  r({ id: "w4", providerId: "p3", type: "storage", ar: "مستودع الرسيل — نموذج تجريبي", en: "Rusayl warehouse — demo", city: "مسقط", cityEn: "Muscat", price: 0.28, unitAr: "م² / يوم", unitEn: "m² / day", status: "approved",
    descAr: "مستودع جاف افتراضي في المنطقة الصناعية. الموقع تقريبي والصورة توضيحية.", descEn: "Sample dry warehouse in the industrial estate. Approximate location and illustrative image.",
    coordinates: { lat: 23.55, lng: 58.21 }, warehouse: { totalArea: 2000, availableArea: 800, areaPerUnit: 1 }, photos: [{ url: "/warehouses/illustration.webp", kind: "ai" }] }),
  r({ id: "w5", providerId: "p3", type: "storage", ar: "مستودع ريسوت — نموذج تجريبي", en: "Raysut warehouse — demo", city: "صلالة", cityEn: "Salalah", price: 0.2, unitAr: "م² / يوم", unitEn: "m² / day", status: "approved",
    descAr: "مستودع افتراضي قرب الميناء في صلالة. الموقع تقريبي والصورة توضيحية.", descEn: "Sample warehouse near the Salalah port. Approximate location and illustrative image.",
    coordinates: { lat: 16.95, lng: 54.0 }, warehouse: { totalArea: 1500, availableArea: 700, areaPerUnit: 1 }, photos: [{ url: "/warehouses/illustration.webp", kind: "ai" }] }),
  r({
    id: "r9", providerId: "p4", type: "employees", ar: "فريق مساندة لوجستية", en: "Logistics support crew",
    city: "نزوى", cityEn: "Nizwa", price: 18, unitAr: "عامل / يوم", unitEn: "worker / day", status: "pending",
    descAr: "طاقم مساعد للأعمال اللوجستية القصيرة.",
    descEn: "Short-term logistics support team.",
  }),
];

/** تاريخ + وقت محلي ← ISO كامل (UTC) بنفس صيغة الأحداث التي تُنشأ أثناء الاستخدام */
const at = (iso: string, time: string) => new Date(`${iso}T${time}:00`).toISOString();

type SeedOrder = { id: string; res: string; qty: number; days: number; start: number; created: number; path: [OrderStatus, number, string][]; review?: number };

const PLAN: SeedOrder[] = [
  { id: "MW-1039", res: "r5", qty: 10, days: 5, start: -20, created: -24, review: 5, path: [["pending_provider", -24, "10:05"], ["awaiting_payment", -23, "09:12"], ["in_progress", -23, "13:40"], ["completed", -15, "17:20"]] },
  { id: "MW-1040", res: "r2", qty: 1, days: 3, start: -9, created: -12, review: 4, path: [["pending_provider", -12, "11:30"], ["awaiting_payment", -12, "15:02"], ["in_progress", -11, "08:45"], ["completed", -6, "16:10"]] },
  { id: "MW-1041", res: "r3", qty: 1, days: 3, start: -1, created: -5, path: [["pending_provider", -5, "09:20"], ["awaiting_payment", -4, "10:00"], ["in_progress", -4, "12:30"]] },
  { id: "MW-1043", res: "r4", qty: 1, days: 1, start: 5, created: -2, path: [["pending_provider", -2, "14:15"], ["awaiting_payment", -1, "09:50"]] },
  { id: "MW-1042", res: "r1", qty: 3, days: 2, start: 3, created: -1, path: [["pending_provider", -1, "16:40"]] },
];

const BY: Record<OrderStatus, Role> = {
  pending_provider: "client", awaiting_payment: "provider", in_progress: "client", completed: "provider",
  cancelled: "client", rejected: "provider", refund_pending: "client", refunded: "admin",
};

const EVENT: Partial<Record<OrderStatus, ActivityType>> = {
  pending_provider: "order.created", awaiting_payment: "order.accepted", in_progress: "order.paid", completed: "order.completed",
};

export function seedOrders(today: string): Order[] {
  return PLAN.map((p) => {
    const res = seedResources.find((x) => x.id === p.res)!;
    const history: OrderEvent[] = p.path.map(([status, d, time]) => ({ status, at: at(addDays(today, d), time), by: BY[status] }));
    const status = history[history.length - 1].status;
    return {
      id: p.id,
      resourceId: res.id,
      providerId: res.providerId,
      qty: p.qty,
      days: p.days,
      date: addDays(today, p.start),
      location: res.city,
      notes: "",
      status,
      paid: ["in_progress", "completed"].includes(status),
      review: p.review ?? 0,
      created: addDays(today, p.created),
      unitPrice: res.price,
      feeRate: PLATFORM_FEE,
      history,
    };
  }).sort((a, b) => (a.created < b.created ? 1 : -1));
}

export function seedState(today: string): StoreState {
  const orders = seedOrders(today);
  const events: Activity[] = [];
  for (const o of orders)
    for (const h of o.history) {
      const type = EVENT[h.status];
      if (type) events.push({ id: "", at: h.at, actor: h.by, type, ref: o.id, providerId: o.providerId });
    }
  events.push({ id: "", at: at(addDays(today, -2), "11:00"), actor: "provider", type: "provider.document_submitted", ref: "p4", providerId: "p4" });
  events.sort((a, b) => (a.at < b.at ? 1 : -1));
  events.forEach((e, i) => (e.id = "E-" + (events.length - i)));

  return {
    version: 2,
    catalogRevision: CATALOG_REVISION,
    providers: seedProviders(today),
    resources: seedResources,
    orders,
    disputes: [],
    messages: {
      "MW-1041": [
        { from: "provider", text: "تم تأكيد جاهزية المركبة وفق الجدول التجريبي.", at: at(addDays(today, -4), "13:05") },
        { from: "client", text: "ممتاز، موقع التحميل عند البوابة الشمالية.", at: at(addDays(today, -4), "13:22") },
      ],
      "MW-1043": [{ from: "provider", text: "تم قبول الطلب. نحتاج تأكيد وقت الاستلام قبل يوم من الموعد.", at: at(addDays(today, -1), "09:52") }],
    },
    events,
    settings: { feeRate: PLATFORM_FEE, latency: true },
    session: {
      authenticated: false,
      role: "client",
      providerId: "p1",
      name: "",
      email: "",
      company: "",
      phone: "",
      city: "مسقط",
      prefs: { orderUpdates: true, messages: true },
      seen: {},
    },
  };
}
