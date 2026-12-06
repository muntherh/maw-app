"use client";

import { useMemo, useSyncExternalStore } from "react";
import { seedState } from "@/data/seed";
import * as cmd from "@/lib/domain/commands";
import { migrate } from "@/lib/domain/migrate";
import { todayISO, type Draft } from "@/lib/domain/rules";
import type { Category, Result, Role, Session, Settings, StoreState } from "@/lib/domain/types";

export type { Role, StoreState } from "@/lib/domain/types";

/*
  محوّل البيانات التجريبي (Demo adapter).

  الشاشات لا تعرف شيئاً عن localStorage: تقرأ الحالة عبر useStore() وتنفذ العمليات عبر api.*،
  وكل عملية غير متزامنة (Promise) وتعيد Result { ok | error } — نفس شكل استدعاء واجهة برمجية حقيقية.
  للانتقال إلى خادم: استبدل جسم الدوال في api بـ fetch إلى نقاط النهاية المقابلة
  (مذكورة في docs/DATABASE_ARCHITECTURE.md) وأبقِ الشاشات كما هي.

  الخادم يرسم دائماً البيانات الأولية بدون جلسة، والعميل يقرأ المحفوظ بعد الإماهة، فلا يحدث اختلاف إماهة.
*/

const KEY = "mawrid-demo-v2";
const LEGACY_KEY = "mawrid-demo-v1";

const SERVER_STATE: StoreState = seedState(todayISO());
let state: StoreState = SERVER_STATE;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  try {
    const raw = localStorage.getItem(KEY) ?? localStorage.getItem(LEGACY_KEY);
    if (raw) {
      state = migrate(JSON.parse(raw), todayISO());
      if (!localStorage.getItem(KEY)) {
        localStorage.setItem(KEY, JSON.stringify(state));
        localStorage.removeItem(LEGACY_KEY);
      }
    }
  } catch {
    /* بيانات تالفة أو تخزين محظور — نبدأ من البيانات الأولية */
  }
}

function subscribe(cb: () => void) {
  if (!loaded) {
    loaded = true;
    load();
    // مزامنة بين التبويبات: تجربة العميل في تبويب والمزود في آخر — مستمع واحد للمخزن كله
    window.addEventListener("storage", (e) => {
      if (e.key !== KEY || !e.newValue) return;
      try {
        state = migrate(JSON.parse(e.newValue), todayISO());
        listeners.forEach((l) => l());
      } catch {
        /* تجاهل البيانات التالفة */
      }
    });
  }
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

function set(next: StoreState) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* التخزين محظور — تبقى البيانات للجلسة الحالية */
  }
  listeners.forEach((l) => l());
}

const ctx = (): cmd.Ctx => ({ now: new Date().toISOString(), today: todayISO() });

/** زمن استجابة محاكى (قابل للإيقاف من إعدادات الإدارة) حتى تظهر حالات التحميل كما ستكون مع خادم */
const latency = () => (state.settings.latency ? new Promise<void>((r) => setTimeout(r, 260 + Math.random() * 240)) : Promise.resolve());

async function exec<T>(run: (s: StoreState, c: cmd.Ctx) => Result<T>): Promise<Result<T>> {
  await latency();
  const r = run(state, ctx());
  if (r.ok) set(r.state);
  return r;
}

const patchSession = (p: Partial<Session>) => set({ ...state, session: { ...state.session, ...p } });

export const api = {
  // ——— الجلسة (محاكاة — لا مصادقة حقيقية) ———
  signIn: (input: { role: Role; name: string; email: string; providerId?: string }) => exec((s) => cmd.signIn(s, input)),
  registerProvider: (input: { name: string; email: string; city: string; phone: string; type: Category; documentName: string }) =>
    exec((s, c) => cmd.registerProvider(s, input, c)),
  updateProfile: (input: Parameters<typeof cmd.updateProfile>[1]) => exec((s) => cmd.updateProfile(s, input)),
  signOut: () => patchSession({ authenticated: false, role: "client" }),
  /** تبديل مساحة العمل — ميزة عرض تجريبي فقط؛ في الإنتاج تحدد الصلاحيات من الخادم */
  switchWorkspace: (role: Role) => patchSession({ role }),
  selectProvider: (providerId: string) => patchSession({ providerId }),
  markSeen: (role: Role) => patchSession({ seen: { ...state.session.seen, [role]: new Date().toISOString() } }),
  reset: () => set({ ...seedState(todayISO()), session: { ...seedState(todayISO()).session, ...state.session, seen: {} } }),
  exportJSON: () => JSON.stringify(state, null, 2),
  /** حذف الحساب: يمسح الملف الشخصي وكل البيانات من هذا الجهاز ويعود للبيانات الافتراضية بلا جلسة (متطلب Apple 5.1.1(v)). */
  deleteAccount: () => set(seedState(todayISO())),

  // ——— الطلبات ———
  createOrder: (resourceId: string, d: Draft) => exec((s, c) => cmd.createOrder(s, resourceId, d, c)),
  accept: (id: string) => exec((s, c) => cmd.transition(s, id, "accept", c)),
  reject: (id: string, reason: string) => exec((s, c) => cmd.transition(s, id, "reject", c, reason.trim() || undefined)),
  pay: (id: string) => exec((s, c) => cmd.transition(s, id, "pay", c)),
  complete: (id: string) => exec((s, c) => cmd.transition(s, id, "complete", c)),
  cancel: (id: string, reason: string) => exec((s, c) => cmd.cancelOrder(s, id, reason, c)),
  rate: (id: string, stars: number, text: string) => exec((s, c) => cmd.rateOrder(s, id, stars, text, c)),
  complain: (id: string, reason: string) => exec((s, c) => cmd.openComplaint(s, id, reason, c)),
  sendMessage: (id: string, text: string) => exec((s, c) => cmd.sendMessage(s, id, text, c)),

  // ——— المزود ———
  submitDocument: (fileName: string) => exec((s, c) => cmd.submitDocument(s, fileName, c)),
  saveResource: (input: cmd.ResourceInput) => exec((s, c) => cmd.saveResource(s, input, c)),
  setResourceActive: (id: string, active: boolean) => exec((s, c) => cmd.setResourceActive(s, id, active, c)),
  toggleBlocked: (date: string) => exec((s, c) => cmd.toggleBlocked(s, date, c)),

  // ——— الإدارة ———
  reviewProvider: (id: string, decision: "approve" | "reject" | "suspend", reason = "") => exec((s, c) => cmd.reviewProvider(s, id, decision, reason, c)),
  reviewResource: (id: string, decision: "approve" | "reject" | "suspend", reason = "") => exec((s, c) => cmd.reviewResource(s, id, decision, reason, c)),
  settleDispute: (id: string, decision: "resolve" | "decline", note = "") => exec((s, c) => cmd.settleDispute(s, id, decision, note, c)),
  updateSettings: (input: Partial<Settings>) => exec((s, c) => cmd.updateSettings(s, input, c)),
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
  return useMemo(() => {
    const providers = new Map(s.providers.map((p) => [p.id, p]));
    const resources = new Map(s.resources.map((r) => [r.id, r]));
    const orders = new Map(s.orders.map((o) => [o.id, o]));
    return {
      provider: (id: string | undefined) => (id ? providers.get(id) : undefined),
      resource: (id: string | undefined) => (id ? resources.get(id) : undefined),
      order: (id: string | undefined) => (id ? orders.get(id) : undefined),
    };
  }, [s.providers, s.resources, s.orders]);
}
