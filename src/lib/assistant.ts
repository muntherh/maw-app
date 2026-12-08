"use client";

import { useSyncExternalStore } from "react";
import { emptyBrief, mergeBrief, missingField, parseMessage, sanitizeBrief, type Brief, type Field, type PlanKey } from "@/lib/domain/agent";

/*
  حالة المساعد الذكي في الواجهة: المحادثة، الاحتياج المفهوم، والمرحلة (محادثة ← بحث ← تقرير).
  تُحفظ في sessionStorage حتى يعود المستخدم لتقريره بعد فتح صفحة مورد ثم الرجوع.

  الفهم بطريقتين:
  - Claude عبر خادم صغير (agent-api/) إذا ضُبط NEXT_PUBLIC_AGENT_API — مفتاح Claude يبقى على الخادم فقط.
  - وإلا (أو عند أي خطأ أو انقطاع) المحلل المحلي في src/lib/domain/agent.ts — العرض لا يتوقف.
  في الحالتين الأسعار والمطابقة من منطق المنصة (buildPlan)، لا من النموذج.
*/

export type Turn = { from: "user" | "agent"; text: string; at: number; kind?: "question" | "ack" | "done" | "error"; field?: Field };
export type Phase = "chat" | "working" | "report";
export type AssistantState = { turns: Turn[]; brief: Brief; phase: Phase; pending?: { field: Field; index?: number }; selected?: PlanKey; source?: "claude" | "local" };

const KEY = "mawrid-assistant-v1";
const INITIAL: AssistantState = { turns: [], brief: emptyBrief(), phase: "chat" };

let state: AssistantState = INITIAL;
let loaded = false;
const listeners = new Set<() => void>();

function subscribe(cb: () => void) {
  if (!loaded) {
    loaded = true;
    try {
      const raw = sessionStorage.getItem(KEY);
      if (raw) {
        const s = JSON.parse(raw) as AssistantState;
        // البحث لا يُستأنف بعد إعادة التحميل — نعرض التقرير مباشرة إن كان الاحتياج مكتملاً
        state = { ...INITIAL, ...s, brief: sanitizeBrief(s.brief), phase: s.phase === "working" ? "report" : s.phase };
      }
    } catch {
      /* تخزين محظور أو بيانات تالفة */
    }
  }
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function setAssistant(patch: Partial<AssistantState> | ((s: AssistantState) => Partial<AssistantState>)) {
  state = { ...state, ...(typeof patch === "function" ? patch(state) : patch) };
  try {
    sessionStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* تبقى للجلسة الحالية */
  }
  listeners.forEach((l) => l());
}

export const resetAssistant = () => setAssistant({ ...INITIAL, turns: [] });

export function useAssistant() {
  return useSyncExternalStore(subscribe, () => state, () => INITIAL);
}

/* ———————————————— الفهم ———————————————— */

export const AGENT_API = (process.env.NEXT_PUBLIC_AGENT_API || "").replace(/\/$/, "");

export type Understanding = { brief: Brief; pending: { field: Field; index?: number } | null; ack?: string; source: "claude" | "local" };

/** يفهم آخر رسالة في سياق المحادثة. Claude أولاً إن كان متاحاً، والمحلي احتياطاً. */
export async function understand(turns: Turn[], prev: Brief, pending: AssistantState["pending"], today: string, lang: "ar" | "en"): Promise<Understanding> {
  const last = turns[turns.length - 1]?.text ?? "";
  if (AGENT_API) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 15000);
      const res = await fetch(AGENT_API, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ turns: turns.slice(-12).map((t) => ({ from: t.from, text: t.text })), brief: prev, today, lang }),
        signal: ctrl.signal,
      });
      clearTimeout(timer);
      if (res.ok) {
        const data = (await res.json()) as { brief?: unknown; ack?: unknown };
        // ما قاله Claude يُضبط بحدود المنصة، ثم نكمل منه ما فهمه المحلل المحلي (مثل جواب رقم مختصر)
        const fromModel = sanitizeBrief(data.brief, today);
        const local = parseMessage(last, today);
        const brief = mergeBrief(fromModel, { ...local, needs: fromModel.needs.length ? [] : local.needs }, pending);
        return { brief, pending: missingField(brief), ack: typeof data.ack === "string" ? data.ack.slice(0, 280) : undefined, source: "claude" };
      }
    } catch {
      /* انقطاع أو مهلة — نكمل محلياً */
    }
  }
  const brief = mergeBrief(prev, parseMessage(last, today), pending);
  return { brief, pending: missingField(brief), source: "local" };
}
