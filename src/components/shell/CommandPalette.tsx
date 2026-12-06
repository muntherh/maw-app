"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeftRight, ClipboardList, CornerDownLeft, Languages, RotateCcw, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { CATEGORY_ICON } from "@/components/brand";
import { useOverlay } from "@/components/ui/Overlay";
import { useLang } from "@/context/LanguageContext";
import { api, useStore } from "@/context/StoreContext";
import { allItems, HOME } from "@/data/nav";
import { confirmAction } from "@/lib/confirm";
import { isVisible } from "@/lib/domain/rules";
import { visibleOrders } from "@/lib/domain/selectors";
import type { Role } from "@/lib/domain/types";
import { notify } from "@/lib/toast";
import { orderHref, resourceHref } from "@/lib/routes";

type Item = { id: string; group: string; label: string; hint?: string; icon: ReactNode; run: () => void; keywords?: string };

/*
  لوحة الأوامر (⌘K / Ctrl+K): انتقال فوري لأي صفحة أو طلب أو مورد، وتبديل مساحة العمل واللغة.
  أقل عدد من النقرات لأي مهمة — والأسهم + Enter تكفي بدون فأرة.
*/
export default function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const s = useStore();
  const router = useRouter();
  const { L, pick, toggle, t } = useLang();
  const [q, setQ] = useState("");
  const [idx, setIdx] = useState(0);
  const panel = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  useOverlay(open, panel, onClose);

  const [prevOpen, setPrevOpen] = useState(open);
  if (prevOpen !== open) {
    setPrevOpen(open);
    if (open) {
      setQ("");
      setIdx(0);
    }
  }

  const items = useMemo<Item[]>(() => {
    const go = (href: string) => () => {
      onClose();
      router.push(href);
    };
    const role = s.session.role;
    const out: Item[] = allItems(role).map((n) => {
      const Icon = n.icon;
      return { id: n.href, group: pick("الصفحات", "Pages"), label: L(n.label), icon: <Icon className="size-4" />, run: go(n.href) };
    });
    for (const o of visibleOrders(s).slice(0, 30)) {
      const r = s.resources.find((x) => x.id === o.resourceId);
      out.push({ id: o.id, group: pick("الطلبات", "Requests"), label: `${o.id} · ${L(r)}`, hint: t(o.status), icon: <ClipboardList className="size-4" />, run: go(orderHref(o.id)), keywords: o.id });
    }
    if (role === "client")
      for (const r of s.resources.filter((x) => isVisible(x, s.providers.find((p) => p.id === x.providerId)))) {
        const Icon = CATEGORY_ICON[r.type];
        out.push({ id: r.id, group: pick("الموارد", "Resources"), label: L(r), hint: t(r.type), icon: <Icon className="size-4" />, run: go(resourceHref(r.id)), keywords: `${r.ar} ${r.en} ${r.city} ${r.cityEn}` });
      }
    const roles: Role[] = ["client", "provider", "admin"];
    for (const r of roles.filter((x) => x !== role))
      out.push({
        id: "ws-" + r,
        group: pick("مساحة العمل (تجريبي)", "Workspace (demo)"),
        label: pick(`الانتقال إلى ${t(r)}`, `Switch to ${t(r)}`),
        icon: <ArrowLeftRight className="size-4" />,
        run: () => {
          onClose();
          api.switchWorkspace(r);
          router.push(HOME[r]);
        },
      });
    out.push({ id: "lang", group: pick("إجراءات", "Actions"), label: pick("English", "العربية"), icon: <Languages className="size-4" />, run: () => (onClose(), toggle()) });
    out.push({
      id: "reset",
      group: pick("إجراءات", "Actions"),
      label: pick("إعادة ضبط البيانات التجريبية", "Reset demo data"),
      icon: <RotateCcw className="size-4" />,
      run: async () => {
        onClose();
        const r = await confirmAction({
          title: pick("إعادة ضبط البيانات التجريبية؟", "Reset demo data?"),
          body: pick("تُحذف كل الطلبات والتعديلات التي أجريتها في هذا المتصفح وتعود البيانات الافتراضية.", "All requests and changes you made in this browser are removed and the sample data is restored."),
          confirmLabel: pick("إعادة الضبط", "Reset"),
          tone: "danger",
        });
        if (r.ok) {
          api.reset();
          notify(pick("أُعيدت البيانات التجريبية", "Demo data restored"));
        }
      },
    });
    return out;
  }, [s, L, pick, t, toggle, onClose, router]);

  const term = q.trim().toLowerCase();
  // بدون بحث: الصفحات + أحدث خمسة طلبات + الإجراءات. مع البحث: كل شيء بما فيه الموارد
  const shown = useMemo(() => {
    if (term) return items.filter((i) => `${i.label} ${i.hint ?? ""} ${i.keywords ?? ""}`.toLowerCase().includes(term));
    const orders = items.filter((i) => i.group === pick("الطلبات", "Requests")).slice(0, 5);
    return items.filter((i) => i.group !== pick("الطلبات", "Requests") && i.group !== pick("الموارد", "Resources")).flatMap((i, k, arr) => (k > 0 && arr[k - 1].group === pick("الصفحات", "Pages") && i.group !== pick("الصفحات", "Pages") ? [...orders, i] : [i]));
  }, [items, term, pick]);
  const active = Math.min(idx, Math.max(0, shown.length - 1));

  useEffect(() => {
    list.current?.querySelector<HTMLElement>(`[data-i="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  if (typeof document === "undefined") return null;

  // عنوان المجموعة يظهر عند أول عنصر منها فقط
  const rows = shown.map((it, i) => ({ it, header: i === 0 || shown[i - 1].group !== it.group ? it.group : null }));
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[75] flex items-start justify-center px-4 pt-[12vh]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
          <div className="absolute inset-0 bg-navy-950/50" onMouseDown={onClose} aria-hidden />
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-label={pick("بحث وانتقال سريع", "Search and jump")}
            className="relative w-full max-w-xl overflow-hidden rounded-3xl bg-surface shadow-overlay"
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 500, damping: 38 }}
          >
            <div className="flex items-center gap-3 border-b border-line px-5">
              <Search className="size-5 shrink-0 text-muted" aria-hidden />
              <input
                data-autofocus
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setIdx(0);
                }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    setIdx((i) => Math.min(shown.length - 1, i + 1));
                  } else if (e.key === "ArrowUp") {
                    e.preventDefault();
                    setIdx((i) => Math.max(0, i - 1));
                  } else if (e.key === "Enter") {
                    e.preventDefault();
                    shown[active]?.run();
                  }
                }}
                role="combobox"
                aria-expanded="true"
                aria-controls="cmd-list"
                aria-activedescendant={shown[active] ? `cmd-${shown[active].id}` : undefined}
                placeholder={pick("ابحث عن صفحة أو طلب أو مورد…", "Search pages, requests, resources…")}
                className="h-14 w-full bg-transparent text-[15px] text-ink placeholder:text-subtle focus:outline-none"
              />
            </div>
            <ul ref={list} id="cmd-list" role="listbox" className="scroll-quiet max-h-[min(60vh,440px)] overflow-y-auto p-2">
              {shown.length === 0 && <li className="px-4 py-10 text-center text-sm text-muted">{pick("لا توجد نتائج", "No results")}</li>}
              {rows.map(({ it, header }, i) => {
                return (
                  <li key={it.id} role="presentation">
                    {header && <div className="px-3 pt-3 pb-1.5 text-[11px] font-semibold text-subtle">{header}</div>}
                    <div
                      id={`cmd-${it.id}`}
                      data-i={i}
                      role="option"
                      aria-selected={i === active}
                      onMouseMove={() => setIdx(i)}
                      onClick={it.run}
                      className={`flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm ${i === active ? "bg-navy-50 text-ink" : "text-ink-2"}`}
                    >
                      <span className={`grid size-8 shrink-0 place-items-center rounded-lg ${i === active ? "bg-navy-800 text-white" : "bg-sunken text-muted"}`}>{it.icon}</span>
                      <span className="min-w-0 flex-1 truncate font-medium">{it.label}</span>
                      {it.hint && <span className="shrink-0 text-xs text-muted">{it.hint}</span>}
                      {i === active && <CornerDownLeft className="size-3.5 shrink-0 text-subtle rtl:-scale-x-100" aria-hidden />}
                    </div>
                  </li>
                );
              })}
            </ul>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
