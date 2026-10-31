"use client";

import { useSyncExternalStore } from "react";

/*
  إشعارات عابرة (Toast): طابور صغير بحد أقصى 3، لكل إشعار نوع (نجاح/خطأ/معلومة).
  الأخطاء تبقى أطول قليلاً لأنها تحتاج قراءة. منطقة aria-live في Toaster تعلنها لقارئ الشاشة.
*/
export type ToastTone = "success" | "error" | "info";
export type Toast = { id: number; tone: ToastTone; text: string };

let toasts: Toast[] = [];
let seq = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function dismiss(id: number) {
  toasts = toasts.filter((t) => t.id !== id);
  emit();
}

export function notify(text: string, tone: ToastTone = "success") {
  const id = ++seq;
  toasts = [...toasts.filter((t) => t.text !== text), { id, tone, text }].slice(-3);
  emit();
  setTimeout(() => dismiss(id), tone === "error" ? 5200 : 3400);
}

const EMPTY: Toast[] = [];

export function useToasts() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => {
        listeners.delete(cb);
      };
    },
    () => toasts,
    () => EMPTY,
  );
}
