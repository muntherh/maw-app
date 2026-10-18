"use client";

import { useSyncExternalStore } from "react";

/*
  نفس hook قِمة: يبسّط الحركات المستمرة على الجوال والأجهزة اللمسية أو حين يطلب
  المستخدم تقليل الحركة. يبدأ بـ true على الخادم وقبل الإماهة فلا يحدث اختلاف إماهة.
*/
const QUERY = "(max-width: 767px), (pointer: coarse), (prefers-reduced-motion: reduce)";

function subscribe(cb: () => void) {
  if (typeof window === "undefined") return () => {};
  const mql = window.matchMedia(QUERY);
  mql.addEventListener("change", cb);
  return () => mql.removeEventListener("change", cb);
}

export function useLiteMotion() {
  return useSyncExternalStore(subscribe, () => window.matchMedia(QUERY).matches, () => true);
}
