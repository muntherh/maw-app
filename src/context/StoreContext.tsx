"use client";

import { useSyncExternalStore } from "react";
import {
  seedMessages,
  seedOrders,
  seedProviders,
  seedResources,
  type Category,
  type Dispute,
  type Message,
  type Order,
  type Provider,
  type Resource,
} from "@/data/seed";
import { isVisible, today } from "@/lib/orders";

/*
  مخزن المنصة: نفس منطق النموذج الأولي (الطلبات، الاعتمادات، النزاعات، المحادثات)
  لكن البيانات تُحفظ في localStorage فلا تضيع عند تحديث الصفحة.
  الخادم يرسم دائماً البيانات الأولية بدون جلسة، والعميل يقرأ المحفوظ بعد الإماهة
  (نفس نمط مخزن السلة في قِمة) فلا يحدث اختلاف إماهة.
*/

export type Role = "client" | "requester" | "provider" | "admin";

export type Session = {
  authenticated: boolean;
  role: Role;
  providerId: string;
  name: string;
};

export type StoreState = {
  providers: Provider[];
  resources: Resource[];
  orders: Order[];
  disputes: Dispute[];
  messages: Record<string, Message[]>;
  session: Session;
};

const KEY = "mawrid-demo-v1";

const initial = (): StoreState => ({
  providers: seedProviders,
  resources: seedResources,
  orders: seedOrders,
  disputes: [],
  messages: seedMessages,
  session: { authenticated: false, role: "client", providerId: "p1", name: "" },
});

const SERVER_STATE = initial();
let state: StoreState = SERVER_STATE;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) state = { ...initial(), ...JSON.parse(raw) };
  } catch {
    /* بيانات تالفة أو تخزين محظور — نبدأ من البيانات الأولية */
  }
}

function subscribe(cb: () => void) {
  if (!loaded) {
    loaded = true;
    load();
  }
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

function set(next: StoreState | ((s: StoreState) => StoreState)) {
  state = typeof next === "function" ? next(state) : next;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* التخزين محظور — تبقى البيانات للجلسة الحالية */
  }
  listeners.forEach((l) => l());
}

const mapOrder = (id: string, fn: (o: Order) => Order) =>
  set((s) => ({ ...s, orders: s.orders.map((o) => (o.id === id ? fn(o) : o)) }));

const mapProvider = (id: string, fn: (p: Provider) => Provider) =>
  set((s) => ({ ...s, providers: s.providers.map((p) => (p.id === id ? fn(p) : p)) }));

const mapResource = (id: string, fn: (r: Resource) => Resource) =>
  set((s) => ({ ...s, resources: s.resources.map((r) => (r.id === id ? fn(r) : r)) }));

export const actions = {
  signIn(role: Role, name: string, providerId?: string) {
    set((s) => ({
      ...s,
      session: { authenticated: true, role, name, providerId: providerId ?? s.session.providerId },
    }));
  },
  registerProvider(input: { name: string; city: string; phone: string; type: Category; documentName: string }) {
    const id = "p" + (state.providers.length + 1);
    set((s) => ({
      ...s,
      providers: [
        ...s.providers,
        {
          id,
          ar: input.name,
          en: input.name,
          status: "pending",
          doc: input.documentName ? "submitted" : "not_submitted",
          city: input.city,
          cityEn: input.city,
          type: input.type,
          rating: 0,
          profile: { phone: input.phone, city: input.city, documentName: input.documentName },
        },
      ],
      session: { authenticated: true, role: "provider", name: input.name, providerId: id },
    }));
    return id;
  },
  signOut() {
    set((s) => ({ ...s, session: { ...s.session, authenticated: false, role: "client", name: "" } }));
  },
  switchRole(role: Role) {
    set((s) => ({ ...s, session: { ...s.session, role } }));
  },
  selectProvider(providerId: string) {
    set((s) => ({ ...s, session: { ...s.session, providerId } }));
  },
  reset() {
    const session = state.session;
    set({ ...initial(), session });
  },

  // ——— الطلبات ———
  createOrder(resourceId: string, d: { qty: number; days: number; date: string; location: string; notes: string }) {
    const r = state.resources.find((x) => x.id === resourceId);
    const p = state.providers.find((x) => x.id === r?.providerId);
    if (!r || !isVisible(r, p)) return null;
    const nums = state.orders.map((o) => Number(o.id.replace("MW-", ""))).filter(Number.isFinite);
    const id = "MW-" + (Math.max(1042, ...nums) + 1);
    set((s) => ({
      ...s,
      orders: [
        { id, resourceId, providerId: r.providerId, ...d, status: "pending_provider", paid: false, review: 0, created: today() },
        ...s.orders,
      ],
    }));
    return id;
  },
  accept: (id: string) => mapOrder(id, (o) => (o.status === "pending_provider" ? { ...o, status: "awaiting_payment" } : o)),
  reject: (id: string) => mapOrder(id, (o) => (o.status === "pending_provider" ? { ...o, status: "rejected" } : o)),
  pay: (id: string) => mapOrder(id, (o) => (o.status === "awaiting_payment" ? { ...o, paid: true, status: "in_progress" } : o)),
  complete: (id: string) => mapOrder(id, (o) => (o.status === "in_progress" ? { ...o, status: "completed" } : o)),
  rate: (id: string, stars: number) => mapOrder(id, (o) => ({ ...o, review: stars })),
  cancel(id: string, reason: string) {
    const o = state.orders.find((x) => x.id === id);
    if (!o) return;
    set((s) => ({
      ...s,
      orders: s.orders.map((x) => (x.id === id ? { ...x, status: x.paid ? "refund_pending" : "cancelled" } : x)),
      disputes: o.paid
        ? [{ id: "D-" + Date.now(), orderId: id, type: "refund", reason, status: "pending" }, ...s.disputes]
        : s.disputes,
    }));
  },
  complain(id: string, reason: string) {
    set((s) => ({
      ...s,
      disputes: [{ id: "D-" + Date.now(), orderId: id, type: "complaint", reason, status: "pending" }, ...s.disputes],
    }));
  },
  sendMessage(orderId: string, from: Message["from"], text: string) {
    const at = new Date().toTimeString().slice(0, 5);
    set((s) => ({ ...s, messages: { ...s.messages, [orderId]: [...(s.messages[orderId] ?? []), { from, text, at }] } }));
  },

  // ——— المزود ———
  uploadDocument(providerId: string, documentName: string) {
    mapProvider(providerId, (p) => ({
      ...p,
      doc: p.doc === "approved" ? "approved" : "submitted",
      status: p.status === "approved" ? "approved" : "pending",
      profile: { phone: p.profile?.phone ?? "", city: p.profile?.city ?? p.city, documentName },
    }));
  },
  saveResource(input: { id?: string; ar: string; en: string; price: number; city: string }) {
    const p = state.providers.find((x) => x.id === state.session.providerId);
    if (!p) return;
    if (input.id) {
      mapResource(input.id, (r) => ({ ...r, ar: input.ar, en: input.en, price: input.price, city: input.city, cityEn: input.city, status: "pending" }));
      return;
    }
    set((s) => ({
      ...s,
      resources: [
        ...s.resources,
        {
          id: "r" + (s.resources.length + 1),
          providerId: p.id,
          type: p.type,
          ar: input.ar,
          en: input.en,
          city: input.city,
          cityEn: input.city,
          price: input.price,
          unitAr: "وحدة / يوم",
          unitEn: "unit / day",
          status: "pending",
          descAr: "مورد أُضيف في العرض التجريبي، ويحتاج موافقة الإدارة.",
          descEn: "Demo resource awaiting admin approval.",
        },
      ],
    }));
  },

  // ——— الإدارة ———
  approveProvider(id: string) {
    const p = state.providers.find((x) => x.id === id);
    if (!p || (p.doc !== "submitted" && p.doc !== "approved")) return false;
    mapProvider(id, (x) => ({ ...x, status: "approved", doc: "approved" }));
    return true;
  },
  suspendProvider: (id: string) => mapProvider(id, (p) => ({ ...p, status: "pending" })),
  approveResource(id: string) {
    const r = state.resources.find((x) => x.id === id);
    const p = state.providers.find((x) => x.id === r?.providerId);
    if (!r || p?.status !== "approved" || p.doc !== "approved") return false;
    mapResource(id, (x) => ({ ...x, status: "approved" }));
    return true;
  },
  suspendResource: (id: string) => mapResource(id, (r) => ({ ...r, status: "pending" })),
  resolveDispute(id: string) {
    const d = state.disputes.find((x) => x.id === id);
    if (!d) return;
    set((s) => ({
      ...s,
      disputes: s.disputes.map((x) => (x.id === id ? { ...x, status: x.type === "refund" ? "refunded" : "completed" } : x)),
      orders: d.type === "refund" ? s.orders.map((o) => (o.id === d.orderId ? { ...o, status: "refunded" } : o)) : s.orders,
    }));
  },
};

export function useStore(): StoreState {
  return useSyncExternalStore(subscribe, () => state, () => SERVER_STATE);
}

// هل قرأ العميل البيانات المحفوظة؟ قبلها لا نعرف حالة الجلسة، فلا نعيد التوجيه.
export function useHydrated() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}

export function useLookups() {
  const s = useStore();
  return {
    provider: (id: string | undefined) => s.providers.find((p) => p.id === id),
    resource: (id: string | undefined) => s.resources.find((r) => r.id === id),
    order: (id: string | undefined) => s.orders.find((o) => o.id === id),
  };
}
