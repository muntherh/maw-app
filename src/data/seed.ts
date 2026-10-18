// البيانات التجريبية للمنصة — نفس مزودي وموارد وطلبات النموذج الأولي.
// كلها افتراضية لأغراض العرض فقط، ولا تمثل جهات أو أسعاراً حقيقية.

export type Category = "employees" | "shipping" | "storage";

export type ProviderStatus = "approved" | "pending";
export type DocStatus = "approved" | "submitted" | "not_submitted";

export type Provider = {
  id: string;
  ar: string;
  en: string;
  status: ProviderStatus;
  doc: DocStatus;
  city: string;
  cityEn: string;
  type: Category;
  rating: number;
  profile?: { phone: string; city: string; documentName: string };
};

export type Resource = {
  id: string;
  providerId: string;
  type: Category;
  ar: string;
  en: string;
  city: string;
  cityEn: string;
  price: number;
  unitAr: string;
  unitEn: string;
  status: "approved" | "pending";
  descAr: string;
  descEn: string;
};

export type OrderStatus =
  | "pending_provider"
  | "awaiting_payment"
  | "in_progress"
  | "completed"
  | "cancelled"
  | "rejected"
  | "refund_pending"
  | "refunded";

export type Order = {
  id: string;
  resourceId: string;
  providerId: string;
  qty: number;
  days: number;
  date: string;
  location: string;
  notes: string;
  status: OrderStatus;
  paid: boolean;
  review: number;
  created: string;
};

export type Dispute = {
  id: string;
  orderId: string;
  type: "refund" | "complaint";
  reason: string;
  status: "pending" | "refunded" | "completed";
};

export type Message = { from: "client" | "requester" | "provider" | "admin"; text: string; at: string };

export const PLATFORM_FEE = 0.1;

export const seedProviders: Provider[] = [
  { id: "p1", ar: "رفد للقوى العاملة", en: "Rafd Workforce", status: "approved", doc: "approved", city: "مسقط", cityEn: "Muscat", type: "employees", rating: 4.8 },
  { id: "p2", ar: "جسور النقل", en: "Jusoor Transport", status: "approved", doc: "approved", city: "صحار", cityEn: "Sohar", type: "shipping", rating: 4.7 },
  { id: "p3", ar: "مدار للتخزين", en: "Madar Storage", status: "approved", doc: "approved", city: "مسقط", cityEn: "Muscat", type: "storage", rating: 4.9 },
  { id: "p4", ar: "سند للموارد", en: "Sanad Resources", status: "pending", doc: "submitted", city: "نزوى", cityEn: "Nizwa", type: "employees", rating: 0 },
];

export const seedResources: Resource[] = [
  {
    id: "r1", providerId: "p1", type: "employees", ar: "عمال تحميل وتفريغ", en: "Loading & unloading crew",
    city: "مسقط", cityEn: "Muscat", price: 16, unitAr: "عامل / يوم", unitEn: "worker / day", status: "approved",
    descAr: "فريق عمالة مؤقتة لدعم عمليات التحميل والتفريغ في المواقع التجارية والمخازن.",
    descEn: "Temporary crew for loading and unloading at storage and business locations.",
  },
  {
    id: "r2", providerId: "p1", type: "employees", ar: "مشغل رافعة شوكية", en: "Forklift operator",
    city: "مسقط", cityEn: "Muscat", price: 26, unitAr: "عامل / يوم", unitEn: "worker / day", status: "approved",
    descAr: "مشغل رافعة شوكية للمناولة في المستودعات ضمن فترة متفق عليها.",
    descEn: "Forklift operator for warehouse handling during an agreed period.",
  },
  {
    id: "r3", providerId: "p2", type: "shipping", ar: "شاحنة نقل 3 أطنان", en: "3-ton cargo truck",
    city: "صحار", cityEn: "Sohar", price: 42, unitAr: "شحنة / يوم", unitEn: "shipment / day", status: "approved",
    descAr: "خدمة شحن بضائع خفيفة ومتوسطة بجدولة مرنة حسب الطلب.",
    descEn: "Flexible cargo vehicle for light and medium shipments.",
  },
  {
    id: "r4", providerId: "p2", type: "shipping", ar: "شاحنة مبردة", en: "Refrigerated truck",
    city: "مسقط", cityEn: "Muscat", price: 58, unitAr: "شحنة / يوم", unitEn: "shipment / day", status: "approved",
    descAr: "خدمة شحن للمنتجات التي تتطلب درجة حرارة مناسبة.",
    descEn: "Vehicle for shipments requiring temperature-controlled handling.",
  },
  {
    id: "r5", providerId: "p3", type: "storage", ar: "مساحة تخزين مرنة", en: "Flexible storage space",
    city: "مسقط", cityEn: "Muscat", price: 12, unitAr: "وحدة / يوم", unitEn: "unit / day", status: "approved",
    descAr: "مساحة تخزين قصيرة الأجل للمخزون والبضائع التجارية.",
    descEn: "Short-term storage space for goods and inventory.",
  },
  {
    id: "r6", providerId: "p3", type: "storage", ar: "مستودع تخزين مغلق", en: "Secure indoor warehouse",
    city: "صلالة", cityEn: "Salalah", price: 20, unitAr: "وحدة / يوم", unitEn: "unit / day", status: "approved",
    descAr: "مساحة تخزين داخلية مغلقة مع إمكانية جدولة مدة الحجز.",
    descEn: "Enclosed indoor storage with flexible booking duration.",
  },
  {
    id: "r7", providerId: "p1", type: "employees", ar: "طاقم فرز وتجهيز", en: "Picking & packing crew",
    city: "بركاء", cityEn: "Barka", price: 19, unitAr: "عامل / يوم", unitEn: "worker / day", status: "approved",
    descAr: "عمالة مؤقتة لتجهيز وفرز الطلبات في المخازن.",
    descEn: "Temporary staff to pick, sort and pack warehouse orders.",
  },
  {
    id: "r8", providerId: "p2", type: "shipping", ar: "شاحنة مسطحة", en: "Flatbed truck",
    city: "نزوى", cityEn: "Nizwa", price: 49, unitAr: "شحنة / يوم", unitEn: "shipment / day", status: "approved",
    descAr: "مركبة بسطح تحميل مفتوح لنقل المعدات والبضائع المناسبة.",
    descEn: "Open-platform cargo truck for compatible equipment and goods.",
  },
  {
    id: "r9", providerId: "p4", type: "employees", ar: "فريق مساندة لوجستية", en: "Logistics support crew",
    city: "نزوى", cityEn: "Nizwa", price: 18, unitAr: "عامل / يوم", unitEn: "worker / day", status: "pending",
    descAr: "طاقم مساعد للأعمال اللوجستية القصيرة.",
    descEn: "Short-term logistics support team.",
  },
];

export const seedOrders: Order[] = [
  { id: "MW-1041", resourceId: "r3", providerId: "p2", qty: 1, days: 2, date: "2026-10-20", location: "صحار", notes: "", status: "in_progress", paid: true, review: 0, created: "2026-10-16" },
  { id: "MW-1042", resourceId: "r1", providerId: "p1", qty: 3, days: 2, date: "2026-10-22", location: "مسقط", notes: "", status: "pending_provider", paid: false, review: 0, created: "2026-10-16" },
];

export const seedMessages: Record<string, Message[]> = {
  "MW-1041": [{ from: "provider", text: "تم تأكيد جاهزية المركبة وفق الجدول التجريبي.", at: "10:30" }],
};
