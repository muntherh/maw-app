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

  return useMemo(() => {
    // أرقام لاتينية في اللغتين (المعتاد في معاملات الأعمال في عُمان) مع أسماء أشهر وأيام بلغة الواجهة
    const locale = isAr ? "ar-OM-u-nu-latn" : "en-GB";
    const toDate = (v: string) => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(v + "T00:00:00") : new Date(v));
    const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
    return {
      lang: current,
      isAr,
      t,
      toggle,
      // نص بلغتين: يختار العربي أو الإنجليزي حسب اللغة الحالية
      L: (o: Named | undefined) => (o ? (isAr ? o.ar : o.en) : ""),
      pick: (ar: string, en: string) => (isAr ? ar : en),
      city: (o: Located | undefined) => (o ? (isAr ? o.city : o.cityEn) : ""),
      money: (n: number) =>
        (Number(n) || 0).toLocaleString("en-US", { minimumFractionDigits: 3, maximumFractionDigits: 3 }) + (isAr ? " ر.ع" : " OMR"),
      /** تاريخ مختصر: 3 نوفمبر 2026 */
      date: (v: string, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) => {
        const d = toDate(v);
        return Number.isNaN(d.getTime()) ? v : d.toLocaleDateString(locale, opts);
      },
      /** وقت قصير 14:05 — الرسائل القديمة (v1) تحفظ الوقت فقط فتعرض كما هي */
      time: (v: string) => {
        const d = new Date(v);
        return Number.isNaN(d.getTime()) ? v : d.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit", hour12: false });
      },
      /** منذ 5 دقائق / قبل يومين */
      ago: (v: string) => {
        const d = new Date(v).getTime();
        if (Number.isNaN(d)) return v;
        const sec = Math.round((d - Date.now()) / 1000);
        const abs = Math.abs(sec);
        if (abs < 45) return isAr ? "الآن" : "just now";
        if (abs < 3600) return rtf.format(Math.round(sec / 60), "minute");
        if (abs < 86400) return rtf.format(Math.round(sec / 3600), "hour");
        if (abs < 86400 * 30) return rtf.format(Math.round(sec / 86400), "day");
        return toDate(v).toLocaleDateString(locale, { day: "numeric", month: "short" });
      },
      /** يوم نسبي للتواريخ YYYY-MM-DD: اليوم، غداً، بعد 3 أيام */
      inDays: (iso: string) => {
        const now = new Date();
        const base = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
        const days = Math.round((toDate(iso).getTime() - base) / 86400000);
        return rtf.format(days, "day");
      },
    };
  }, [current, isAr, t, toggle]);
}
