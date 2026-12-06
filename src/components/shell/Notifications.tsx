"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Bell, BellOff } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useLang } from "@/context/LanguageContext";
import { api, useStore } from "@/context/StoreContext";
import { activityHref, describe } from "@/data/activity";
import { notificationsFor, unreadCount } from "@/lib/domain/selectors";

/*
  الإشعارات: أحداث قام بها طرف آخر وتهم مساحة العمل الحالية (من سجل النشاط نفسه).
  فتح القائمة يعلّمها كمقروءة، مع إبقاء علامة «جديد» ظاهرة حتى تُغلق.
*/
export default function Notifications({ className }: { className?: string }) {
  const s = useStore();
  const { L, ago, pick } = useLang();
  const [open, setOpen] = useState(false);
  const [seenAt, setSeenAt] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const role = s.session.role;
  const list = notificationsFor(s, role).slice(0, 12);
  const unread = unreadCount(s, role);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function toggle() {
    if (!open) {
      setSeenAt(Date.parse(s.session.seen[role] ?? "") || 0);
      api.markSeen(role);
    }
    setOpen((v) => !v);
  }

  return (
    <div ref={box} className="relative">
      <button
        ref={button}
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-haspopup="true"
        aria-label={unread ? pick(`الإشعارات، ${unread} جديدة`, `Notifications, ${unread} new`) : pick("الإشعارات", "Notifications")}
        className={className ?? "relative grid size-10 place-items-center rounded-xl text-ink-2 transition-colors hover:bg-sunken"}
      >
        <Bell className="size-[18px]" />
        {unread > 0 && (
          <span className="num absolute top-1.5 end-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-teal-600 px-1 text-[10px] font-bold text-white ring-2 ring-surface">{unread > 9 ? "9+" : unread}</span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-x-3 top-[4.25rem] z-50 origin-top overflow-hidden rounded-2xl border border-line bg-surface shadow-overlay sm:absolute sm:inset-x-auto sm:end-0 sm:top-full sm:mt-2 sm:w-[380px] sm:origin-top-right rtl:sm:origin-top-left"
          >
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <span className="text-sm font-bold text-ink">{pick("الإشعارات", "Notifications")}</span>
              <span className="text-xs text-muted">{pick("تجريبية — داخل المنصة فقط", "Demo — in-app only")}</span>
            </div>
            {list.length ? (
              <ul className="scroll-quiet max-h-[60vh] overflow-y-auto py-1">
                {list.map((e) => {
                  const fresh = Date.parse(e.at) > seenAt;
                  return (
                    <li key={e.id}>
                      <Link href={activityHref(e, role)} onClick={() => setOpen(false)} className="flex items-start gap-3 px-4 py-3 transition-colors hover:bg-canvas">
                        <span className={`mt-1.5 size-2 shrink-0 rounded-full ${fresh ? "bg-teal-500" : "bg-transparent"}`} aria-hidden />
                        <span className="min-w-0 flex-1">
                          <span className={`block text-[13.5px] leading-snug ${fresh ? "font-semibold text-ink" : "text-ink-2"}`}>{L(describe(e))}</span>
                          <span className="mt-1 block text-xs text-muted">{ago(e.at)}</span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="flex flex-col items-center gap-2 px-6 py-10 text-center text-sm text-muted">
                <BellOff className="size-5" />
                {pick("لا توجد إشعارات بعد", "No notifications yet")}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
