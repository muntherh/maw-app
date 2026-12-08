import { CATALOG_REVISION, seedState } from "../../data/seed.ts";
import type { Dispute, Message, Order, OrderEvent, OrderStatus, Provider, Resource, Role, StoreState } from "./types.ts";

/*
  ترحيل البيانات المحفوظة في المتصفح من الإصدار الأول (mawrid-demo-v1) إلى الثاني.
  نفس الفكرة ستُستخدم لاحقاً لترحيل بيانات العرض إلى قاعدة البيانات (انظر «استراتيجية الترحيل»).
  أي حقل مفقود يُستكمل بقيمة آمنة بدل رمي البيانات كلها.
*/

type Loose = Record<string, unknown>;

const asRole = (r: unknown): Role => (r === "provider" || r === "admin" ? r : "client");

const V1_PATH: OrderStatus[] = ["pending_provider", "awaiting_payment", "in_progress", "completed"];

function synthHistory(o: Loose, status: OrderStatus): OrderEvent[] {
  const created = String(o.created ?? "");
  const stamp = created ? new Date(`${created}T09:00:00`).toISOString() : new Date().toISOString();
  const idx = V1_PATH.indexOf(status);
  if (idx >= 0) return V1_PATH.slice(0, idx + 1).map((s) => ({ status: s, at: stamp, by: s === "awaiting_payment" || s === "completed" ? "provider" : "client" }));
  return [{ status: "pending_provider", at: stamp, by: "client" }, { status, at: stamp, by: status === "rejected" ? "provider" : status === "refunded" ? "admin" : "client" }];
}

export function migrate(raw: unknown, today: string): StoreState {
  const base = seedState(today);
  if (!raw || typeof raw !== "object") return base;
  const s = raw as Loose;
  if (s.version === 2) {
    const saved = s as unknown as StoreState;
    const resources = Array.isArray(saved.resources) ? saved.resources : base.resources;
    const providers = Array.isArray(saved.providers) ? saved.providers : base.providers;
    // بيانات محفوظة من كتالوج أقدم: نضيف المزودين والموارد الافتراضية الجديدة دون لمس ما عدّله المستخدم
    const stale = (saved.catalogRevision ?? 0) < CATALOG_REVISION;
    return { ...base, ...(s as unknown as StoreState), settings: { ...base.settings, ...((s.settings as object) ?? {}) }, session: { ...base.session, ...((s.session as object) ?? {}) },
      providers: stale ? [...providers, ...base.providers.filter((p) => !providers.some((x) => x.id === p.id))] : providers,
      resources: stale ? [...resources, ...base.resources.filter((r) => !resources.some((x) => x.id === r.id))] : resources,
      catalogRevision: CATALOG_REVISION };
  }

  const resources: Resource[] = Array.isArray(s.resources)
    ? (s.resources as Loose[]).map((r) => ({ ...(r as unknown as Resource), active: r.active === false ? false : true }))
    : base.resources;

  const providers: Provider[] = Array.isArray(s.providers)
    ? (s.providers as Loose[]).map((p) => {
        const { rating: _rating, ...rest } = p;
        void _rating;
        return { ...(rest as unknown as Provider), createdAt: String(p.createdAt ?? today), blocked: Array.isArray(p.blocked) ? (p.blocked as string[]) : [] };
      })
    : base.providers;

  const orders: Order[] = Array.isArray(s.orders)
    ? (s.orders as Loose[]).map((o) => {
        const status = o.status as OrderStatus;
        const res = resources.find((r) => r.id === o.resourceId);
        return {
          ...(o as unknown as Order),
          unitPrice: typeof o.unitPrice === "number" ? o.unitPrice : (res?.price ?? 0),
          feeRate: typeof o.feeRate === "number" ? o.feeRate : 0.1,
          history: Array.isArray(o.history) ? (o.history as OrderEvent[]) : synthHistory(o, status),
        };
      })
    : base.orders;

  const disputes: Dispute[] = Array.isArray(s.disputes)
    ? (s.disputes as Loose[]).map((d) => ({
        ...(d as unknown as Dispute),
        status: d.status === "completed" ? "resolved" : (d.status as Dispute["status"]),
        createdAt: String(d.createdAt ?? new Date(`${today}T09:00:00`).toISOString()),
      }))
    : [];

  // بدون مفتاح الرسائل/الطلبات في البيانات القديمة نبقي محادثات وأحداث البيانات الأولية
  const messages: Record<string, Message[]> = s.messages && typeof s.messages === "object" ? {} : base.messages;
  if (s.messages && typeof s.messages === "object")
    for (const [k, list] of Object.entries(s.messages as Record<string, Loose[]>))
      messages[k] = (Array.isArray(list) ? list : []).map((m) => ({ from: asRole(m.from), text: String(m.text ?? ""), at: String(m.at ?? "") }));

  const session = (s.session ?? {}) as Loose;
  return {
    ...base,
    providers,
    resources,
    orders,
    disputes,
    messages,
    events: Array.isArray(s.orders) ? [] : base.events,
    session: {
      ...base.session,
      authenticated: Boolean(session.authenticated),
      role: asRole(session.role),
      providerId: String(session.providerId ?? base.session.providerId),
      name: String(session.name ?? ""),
    },
  };
}
