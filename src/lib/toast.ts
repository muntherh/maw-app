"use client";

import { useSyncExternalStore } from "react";

// إشعار سفلي واحد في كل مرة — يختفي بعد 3.2 ثانية مثل النموذج الأولي
let message: string | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

export function notify(msg: string) {
  message = msg;
  clearTimeout(timer);
  timer = setTimeout(() => {
    message = null;
    emit();
  }, 3200);
  emit();
}

export function useToast() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => {
        listeners.delete(cb);
      };
    },
    () => message,
    () => null,
  );
}
