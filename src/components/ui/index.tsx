"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Inbox, X } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { useEffect } from "react";
import { useLang } from "@/context/LanguageContext";
import { statusTone, type Tone } from "@/lib/orders";
import type { DictKey } from "@/data/i18n";

const TONES: Record<Tone, string> = {
  green: "bg-emerald-50 text-emerald-700 ring-emerald-600/15",
  amber: "bg-amber-50 text-amber-700 ring-amber-600/20",
  red: "bg-red-50 text-red-700 ring-red-600/15",
  blue: "bg-navy-800/5 text-navy-700 ring-navy-700/15",
};

export function Badge({ tone = "blue", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ring-1 ring-inset ${TONES[tone]}`}>
      <span className="size-1.5 rounded-full bg-current opacity-70" />
      {children}
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const { t } = useLang();
  return <Badge tone={statusTone(status)}>{t(status as DictKey)}</Badge>;
}

export function Card({ className = "", children, ...rest }: ComponentProps<"div">) {
  return (
    <div className={`rounded-2xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(15,29,51,.04),0_8px_24px_-12px_rgba(15,29,51,.08)] md:p-6 ${className}`} {...rest}>
      {children}
    </div>
  );
}

export function PageHeader({ title, sub, actions }: { title: ReactNode; sub?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 md:mb-8">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold tracking-tight text-ink md:text-[28px]">{title}</h1>
        {sub && <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Stat({ label, value, hint, icon }: { label: ReactNode; value: ReactNode; hint?: ReactNode; icon?: ReactNode }) {
  return (
    <Card className="relative overflow-hidden">
      <div className="flex items-start justify-between gap-3">
        <div className="text-[13px] font-medium text-muted">{label}</div>
        {icon && <div className="grid size-9 place-items-center rounded-xl bg-teal-50 text-teal-600">{icon}</div>}
      </div>
      <div className="mt-3 text-2xl font-bold tracking-tight text-ink tabular-nums md:text-[28px]">{value}</div>
      {hint && <div className="mt-1 text-xs leading-relaxed text-muted">{hint}</div>}
    </Card>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mt-10 mb-4 flex items-center justify-between gap-3">
      <h2 className="text-lg font-bold text-ink">{children}</h2>
      {action}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-4 py-12 text-center text-sm text-muted">
      <div className="grid size-12 place-items-center rounded-2xl bg-canvas text-muted">
        <Inbox className="size-5" />
      </div>
      {children}
    </div>
  );
}

export function Notice({ tone = "info", children }: { tone?: "info" | "warning" | "success"; children: ReactNode }) {
  const c = {
    info: "border-navy-700/10 bg-navy-800/[0.03] text-navy-700",
    warning: "border-amber-200 bg-amber-50/70 text-amber-800",
    success: "border-emerald-200 bg-emerald-50/70 text-emerald-800",
  }[tone];
  return <div className={`rounded-xl border px-4 py-3 text-[13px] leading-relaxed ${c}`}>{children}</div>;
}

export function Field({ label, hint, children }: { label: ReactNode; hint?: ReactNode; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] font-semibold text-ink">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

const inputCls =
  "w-full rounded-xl border border-line bg-white px-3.5 text-sm text-ink placeholder:text-muted/60 transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/15 focus:outline-none disabled:bg-canvas disabled:text-muted";

export const Input = (p: ComponentProps<"input">) => <input {...p} className={`h-11 ${inputCls} ${p.className ?? ""}`} />;
export const Select = (p: ComponentProps<"select">) => <select {...p} className={`h-11 ${inputCls} ${p.className ?? ""}`} />;
export const Textarea = (p: ComponentProps<"textarea">) => <textarea {...p} className={`py-3 ${inputCls} ${p.className ?? ""}`} />;

export function Tabs<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: ReactNode }[]; onChange: (v: T) => void }) {
  return (
    <div className="mb-5 flex gap-1 overflow-x-auto rounded-2xl border border-line bg-white p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={`h-9 shrink-0 rounded-xl px-4 text-[13px] font-semibold transition-colors ${
            value === o.value ? "bg-navy-800 text-white" : "text-muted hover:bg-canvas hover:text-ink"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Table({ head, children }: { head: ReactNode[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-line bg-white">
      <table className="w-full min-w-[640px] text-start text-sm">
        <thead>
          <tr className="border-b border-line bg-canvas/60">
            {head.map((h, i) => (
              <th key={i} className="px-4 py-3 text-start text-xs font-semibold tracking-wide text-muted">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line [&_td]:px-4 [&_td]:py-3.5">{children}</tbody>
      </table>
    </div>
  );
}

export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode }) {
  const reduce = useReducedMotion();
  const { t } = useLang();
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 grid place-items-center bg-navy-950/60 p-4 md:backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={(e) => e.target === e.currentTarget && onClose()}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl md:p-7"
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.2 }}
          >
            <div className="mb-5 flex items-start justify-between gap-4">
              <h2 className="text-lg font-bold text-ink">{title}</h2>
              <button type="button" onClick={onClose} aria-label={t("close")} className="grid size-8 place-items-center rounded-lg text-muted hover:bg-canvas">
                <X className="size-4" />
              </button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Row({ label, children, strong }: { label: ReactNode; children: ReactNode; strong?: boolean }) {
  return (
    <div className={`flex items-center justify-between gap-4 border-b border-line/70 py-3 text-sm last:border-0 ${strong ? "font-bold text-ink" : ""}`}>
      <span className={strong ? "" : "text-muted"}>{label}</span>
      <span className="text-end font-semibold text-ink">{children}</span>
    </div>
  );
}
