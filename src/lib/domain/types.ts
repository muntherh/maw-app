/*
  أنواع النطاق (Domain) — مصدر واحد لشكل البيانات في العرض التجريبي.
  كل نوع هنا يقابل جدولاً مقترحاً في docs/DATABASE_ARCHITECTURE.md، فاستبدال
  التخزين المحلي بواجهة برمجية لاحقاً لا يغيّر الشاشات.
  ملاحظة: ملفات src/lib/domain تستورد بعضها بامتداد .ts حتى تعمل اختباراتها
  مباشرة على Node (node --test) بدون أدوات بناء.
*/

export type Category = "employees" | "shipping" | "storage";

/** مساحة العمل الحالية. في العرض التجريبي يبدّلها المستخدم بنفسه — في الإنتاج تأتي من صلاحيات الخادم. */
export type Role = "client" | "provider" | "admin";

export type ProviderStatus = "pending" | "approved" | "rejected" | "suspended";
export type DocStatus = "not_submitted" | "submitted" | "approved" | "rejected";
export type ResourceStatus = "pending" | "approved" | "rejected" | "suspended";

export type Provider = {
  id: string;
  ar: string;
  en: string;
  status: ProviderStatus;
  doc: DocStatus;
  city: string;
  cityEn: string;
  type: Category;
  createdAt: string;
  profile?: { phone: string; city: string; documentName: string };
  /** سبب الرفض أو التعليق من الإدارة */
  note?: string;
  /** أيام أغلقها المزود في تقويمه (YYYY-MM-DD) */
  blocked: string[];
};

export type Warehouse = { totalArea: number; availableArea: number; areaPerUnit: number };
export type Coordinates = { lat: number; lng: number };
export type ResourcePhoto = { url: string; kind: "real" | "ai" };

export type Resource = {
  warehouse?: Warehouse;
  coordinates?: Coordinates;
  photos?: ResourcePhoto[];
  id: string;
  providerId: string;
  type: Category;
  ar: string;
  en: string;
  city: string;
  cityEn: string;
  /** السعر بالريال العُماني لكل وحدة في اليوم */
  price: number;
  unitAr: string;
  unitEn: string;
  status: ResourceStatus;
  /** يستطيع المزود إيقاف العرض مؤقتاً دون انتظار الإدارة */
  active: boolean;
  descAr: string;
  descEn: string;
  note?: string;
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

export type OrderEvent = { status: OrderStatus; at: string; by: Role; note?: string };

export type Order = {
  requestedArea?: number;
  warehouseTotalArea?: number;
  id: string;
  resourceId: string;
  providerId: string;
  qty: number;
  days: number;
  /** تاريخ البدء YYYY-MM-DD */
  date: string;
  location: string;
  notes: string;
  status: OrderStatus;
  paid: boolean;
  review: number;
  reviewText?: string;
  reviewedAt?: string;
  /** تاريخ الإنشاء YYYY-MM-DD */
  created: string;
  /** لقطة من السعر ونسبة العمولة وقت الطلب — تعديل السعر لاحقاً لا يغيّر الطلبات السابقة */
  unitPrice: number;
  feeRate: number;
  history: OrderEvent[];
};

export type DisputeStatus = "pending" | "refunded" | "resolved" | "declined";

export type Dispute = {
  id: string;
  orderId: string;
  type: "refund" | "complaint";
  reason: string;
  status: DisputeStatus;
  createdAt: string;
  resolution?: string;
};

export type Message = { from: Role; text: string; at: string };

export type ActivityType =
  | "order.created"
  | "order.accepted"
  | "order.rejected"
  | "order.paid"
  | "order.completed"
  | "order.cancelled"
  | "order.refund_requested"
  | "order.refunded"
  | "order.reviewed"
  | "message.sent"
  | "dispute.opened"
  | "dispute.resolved"
  | "dispute.declined"
  | "provider.registered"
  | "provider.document_submitted"
  | "provider.approved"
  | "provider.rejected"
  | "provider.suspended"
  | "resource.created"
  | "resource.updated"
  | "resource.approved"
  | "resource.rejected"
  | "resource.suspended"
  | "resource.paused"
  | "resource.resumed"
  | "availability.updated"
  | "settings.updated";

/** سجل نشاط موحّد: يغذي الإشعارات وسجل التدقيق في الإدارة (audit_logs لاحقاً) */
export type Activity = {
  id: string;
  at: string;
  actor: Role;
  type: ActivityType;
  /** معرف الكيان: طلب أو مزود أو مورد */
  ref: string;
  /** المزود المعني — لتحديد من يرى الإشعار */
  providerId?: string;
  note?: string;
};

export type Settings = {
  /** نسبة عمولة المنصة للطلبات الجديدة فقط */
  feeRate: number;
  /** محاكاة زمن استجابة الخادم لإظهار حالات التحميل */
  latency: boolean;
};

export type Session = {
  authenticated: boolean;
  role: Role;
  providerId: string;
  name: string;
  email: string;
  company: string;
  phone: string;
  city: string;
  prefs: { orderUpdates: boolean; messages: boolean };
  /** آخر وقت فتح فيه المستخدم الإشعارات لكل مساحة عمل */
  seen: Partial<Record<Role, string>>;
};

export type StoreState = {
  version: 2;
  catalogRevision?: number;
  providers: Provider[];
  resources: Resource[];
  orders: Order[];
  disputes: Dispute[];
  messages: Record<string, Message[]>;
  events: Activity[];
  settings: Settings;
  session: Session;
};

export type ErrorCode =
  | "not_found"
  | "not_allowed"
  | "invalid_transition"
  | "not_visible"
  | "docs_not_approved"
  | "provider_not_approved"
  | "dates_blocked"
  | "validation";

export type Result<T = undefined> = { ok: true; state: StoreState; value: T } | { ok: false; error: ErrorCode; field?: string };
