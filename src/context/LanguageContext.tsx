"use client";

import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";
import { dict, type DictKey } from "@/data/i18n";

export type Lang = "ar" | "en";

export const LANG_KEY = "mawrid-lang";

// يضبط الاتجاه قبل الإماهة لمن اختار الإنجليزية فلا تظهر ومضة عربية (نفس فكرة قِمة)
export const LANG_BOOT_SCRIPT = `try{if(localStorage.getItem("${LANG_KEY}")==="en"){document.documentElement.lang="en";document.documentElement.dir="ltr"}}catch(e){}`;

let lang: Lang = "ar";
let loaded = false;
const listeners = new Set<() => void>();

function subscribe(cb: () => void) {
  if (!loaded) {
    loaded = true;
    try {
      lang = localStorage.getItem(LANG_KEY) === "en" ? "en" : "ar";
    } catch {
      lang = "ar";
    }
  }
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

function setLang(next: Lang) {
  lang = next;
  try {
    localStorage.setItem(LANG_KEY, next);
  } catch {
    /* التخزين محظور — تبقى اللغة للجلسة الحالية */
  }
  listeners.forEach((l) => l());
}

type Named = { ar: string; en: string };
type Located = { city: string; cityEn: string };

export function useLang() {
  const current = useSyncExternalStore(subscribe, () => lang, () => "ar" as Lang);
  const isAr = current === "ar";

  useEffect(() => {
    document.documentElement.lang = current;
    document.documentElement.dir = isAr ? "rtl" : "ltr";
  }, [current, isAr]);

  const t = useCallback((k: DictKey) => dict[current][k] ?? k, [current]);
  const toggle = useCallback(() => setLang(isAr ? "en" : "ar"), [isAr]);

  return useMemo(
    () => ({
      lang: current,
      isAr,
      t,
      toggle,
      // نص بلغتين: يختار العربي أو الإنجليزي حسب اللغة الحالية
      L: (o: Named | undefined) => (o ? (isAr ? o.ar : o.en) : ""),
      pick: (ar: string, en: string) => (isAr ? ar : en),
      city: (o: Located | undefined) => (o ? (isAr ? o.city : o.cityEn) : ""),
      money: (n: number) =>
        (Number(n) || 0).toLocaleString("en-US", { minimumFractionDigits: 3, maximumFractionDigits: 3 }) +
        (isAr ? " ر.ع" : " OMR"),
    }),
    [current, isAr, t, toggle],
  );
}
