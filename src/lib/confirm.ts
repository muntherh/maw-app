"use client";

import { useSyncExternalStore } from "react";

/*
  تأكيد الإجراءات الحساسة (رفض، تعليق، إلغاء، استرداد) من أي مكان بسطر واحد:
    const r = await confirmAction({ title, body, tone: "danger", reason: "required" });
    if (r.ok) api.reject(id, r.reason);
  نافذة واحدة في الجذر (ConfirmHost) تعرضها وتعيد النتيجة.
*/
export type ConfirmRequest = {
  title: string;
  body?: string;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: "danger" | "primary";
  /** حقل سبب: اختياري أو إلزامي */
  reason?: "optional" | "required";
  reasonLabel?: string;
};

type Pending = ConfirmRequest & { resolve: (r: { ok: boolean; reason: string }) => void };

let current: Pending | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function confirmAction(req: ConfirmRequest): Promise<{ ok: boolean; reason: string }> {
  current?.resolve({ ok: false, reason: "" });
  return new Promise((resolve) => {
    current = { ...req, resolve };
    emit();
  });
}

export function settleConfirm(ok: boolean, reason = "") {
  const c = current;
  current = null;
  emit();
  c?.resolve({ ok, reason });
}

export function useConfirmRequest() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => {
        listeners.delete(cb);
      };
    },
    () => current,
    () => null,
  );
}
