"use client";

import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useEffect, useId, useRef, useSyncExternalStore, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { useLang } from "@/context/LanguageContext";

/*
  النوافذ والأدراج: بوابة إلى body (حتى لا يكسرها transform انتقال الصفحات)، تركيز أولي،
  حبس Tab داخلها، إعادة التركيز لما قبلها عند الإغلاق، Escape للأعلى فقط، وقفل تمرير الخلفية.
*/

const stack: string[] = [];
const FOCUSABLE = 'a[href],button:not([disabled]),textarea:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),[tabindex]:not([tabindex="-1"])';

const noop = () => () => {};
const useMounted = () => useSyncExternalStore(noop, () => true, () => false);

export function useMediaQuery(q: string) {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(q);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia(q).matches,
    () => false,
  );
}

export function useOverlay(open: boolean, panel: RefObject<HTMLDivElement | null>, onClose: () => void) {
  const id = useId();
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    stack.push(id);
    const raf = requestAnimationFrame(() => {
      const node = panel.current;
      if (!node || node.contains(document.activeElement)) return;
      const target = node.querySelector<HTMLElement>("[data-autofocus]") ?? node.querySelector<HTMLElement>(FOCUSABLE) ?? node;
      target.focus({ preventScroll: true });
    });
    const onKey = (e: KeyboardEvent) => {
      if (stack[stack.length - 1] !== id) return;
      if (e.key === "Escape") {
        e.preventDefault();
        close.current();
      }
      if (e.key === "Tab" && panel.current) {
        const items = Array.from(panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.getClientRects().length > 0);
        if (!items.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    const html = document.documentElement;
    const prevOverflow = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("keydown", onKey);
      stack.splice(stack.indexOf(id), 1);
      if (!stack.length) html.style.overflow = prevOverflow;
      if (prev && document.contains(prev)) prev.focus({ preventScroll: true });
    };
  }, [open, id, panel]);
}

export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = "md",
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  size?: "sm" | "md" | "lg";
}) {
  const { t } = useLang();
  const panel = useRef<HTMLDivElement>(null);
  const ids = useId();
  const mounted = useMounted();
  useOverlay(open, panel, onClose);
  if (!mounted) return null;
  const w = size === "sm" ? "max-w-md" : size === "lg" ? "max-w-2xl" : "max-w-lg";

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[70] flex items-end justify-center p-0 sm:items-center sm:p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
          <div className="absolute inset-0 bg-navy-950/55" onMouseDown={onClose} aria-hidden />
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-labelledby={`${ids}-t`}
            aria-describedby={description ? `${ids}-d` : undefined}
            tabIndex={-1}
            className={`relative flex max-h-[92dvh] w-full ${w} flex-col overflow-hidden rounded-t-3xl bg-surface shadow-overlay focus:outline-none sm:rounded-3xl`}
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 420, damping: 36 }}
          >
            <div className="flex items-start justify-between gap-4 px-6 pt-6 pb-2">
              <div className="min-w-0">
                <h2 id={`${ids}-t`} className="font-display text-lg font-semibold text-ink">
                  {title}
                </h2>
                {description && (
                  <p id={`${ids}-d`} className="mt-1 text-sm leading-relaxed text-muted">
                    {description}
                  </p>
                )}
              </div>
              <button type="button" onClick={onClose} aria-label={t("close")} className="-me-2 grid size-9 shrink-0 place-items-center rounded-xl text-muted transition-colors hover:bg-sunken hover:text-ink">
                <X className="size-4" />
              </button>
            </div>
            <div className="scroll-quiet min-h-0 flex-1 overflow-y-auto px-6 py-4">{children}</div>
            {footer && <div className="pb-safe flex flex-wrap justify-end gap-2 border-t border-line bg-canvas/60 px-6 pt-4 sm:pb-4">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

/** درج جانبي من جهة النهاية (يتبع الاتجاه)، وورقة سفلية على الجوال */
export function Drawer({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const { t, isAr } = useLang();
  const panel = useRef<HTMLDivElement>(null);
  const ids = useId();
  const mounted = useMounted();
  const wide = useMediaQuery("(min-width: 640px)");
  useOverlay(open, panel, onClose);
  if (!mounted) return null;
  const off = wide ? { x: isAr ? "-100%" : "100%", y: 0 } : { x: 0, y: "100%" };

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[65]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
          <div className="absolute inset-0 bg-navy-950/45" onMouseDown={onClose} aria-hidden />
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-labelledby={`${ids}-t`}
            tabIndex={-1}
            className="absolute inset-x-0 bottom-0 flex max-h-[92dvh] flex-col overflow-hidden rounded-t-3xl bg-surface shadow-overlay focus:outline-none sm:inset-y-0 sm:end-0 sm:start-auto sm:max-h-none sm:w-[min(520px,92vw)] sm:rounded-none sm:rounded-s-3xl"
            initial={off}
            animate={{ x: 0, y: 0 }}
            exit={off}
            transition={{ type: "spring", stiffness: 380, damping: 40 }}
          >
            <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-line-strong sm:hidden" aria-hidden />
            <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-5">
              <div className="min-w-0">
                <h2 id={`${ids}-t`} className="font-display text-lg font-semibold text-ink">
                  {title}
                </h2>
                {subtitle && <div className="mt-1 text-sm text-muted">{subtitle}</div>}
              </div>
              <button type="button" onClick={onClose} aria-label={t("close")} className="-me-2 grid size-9 shrink-0 place-items-center rounded-xl text-muted transition-colors hover:bg-sunken hover:text-ink">
                <X className="size-4" />
              </button>
            </div>
            <div className="scroll-quiet min-h-0 flex-1 overflow-y-auto px-6 py-5">{children}</div>
            {footer && <div className="pb-safe flex flex-wrap justify-end gap-2 border-t border-line bg-canvas/60 px-6 pt-4 sm:pb-4">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
