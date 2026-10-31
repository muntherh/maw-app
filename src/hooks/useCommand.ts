"use client";

import { useCallback, useState } from "react";
import { useLang } from "@/context/LanguageContext";
import type { DictKey } from "@/data/i18n";
import type { Result } from "@/lib/domain/types";
import { notify } from "@/lib/toast";

/*
  تنفيذ عملية من api.* مع حالة تحميل لكل زر، وإشعار نجاح، ورسالة خطأ مفهومة حسب رمز الخطأ.
    const { run, busy } = useCommand();
    <Button loading={busy("accept:" + id)} onClick={() => run("accept:" + id, () => api.accept(id), "تم القبول")} />
*/
export function useCommand() {
  const { t } = useLang();
  const [pending, setPending] = useState<ReadonlySet<string>>(new Set());

  const run = useCallback(
    async <T>(key: string, fn: () => Promise<Result<T>>, success?: string | ((v: T) => string)): Promise<Result<T>> => {
      setPending((p) => new Set(p).add(key));
      try {
        const r = await fn();
        if (r.ok) {
          const msg = typeof success === "function" ? success(r.value) : success;
          if (msg) notify(msg, "success");
        } else {
          notify(t(`err_${r.error}` as DictKey), "error");
        }
        return r;
      } finally {
        setPending((p) => {
          const n = new Set(p);
          n.delete(key);
          return n;
        });
      }
    },
    [t],
  );

  const busy = useCallback((key: string) => pending.has(key), [pending]);
  return { run, busy, anyBusy: pending.size > 0 };
}
