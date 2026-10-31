"use client";

import { motion } from "framer-motion";
import { ChevronDown, Info, Minus, Plus, TriangleAlert, CircleCheck, type LucideIcon } from "lucide-react";
import { createContext, useContext, useId, type ComponentProps, type ReactNode } from "react";
import { useLang } from "@/context/LanguageContext";
import type { DictKey } from "@/data/i18n";
import { statusTone, type Tone } from "@/lib/domain/rules";

export { Button, ButtonLink, Spinner, buttonClass } from "./Button";

/* ———————————————— الشارات ———————————————— */

const TONES: Record<Tone, string> = {
  action: "bg-teal-50 text-teal-700 ring-teal-600/25",
  waiting: "bg-warning-50 text-warning-700 ring-warning-500/30",
  progress: "bg-navy-50 text-navy-700 ring-navy-600/20",
  success: "bg-success-50 text-success-700 ring-success-600/20",
  neutral: "bg-sunken text-muted ring-line-strong/70",
  danger: "bg-danger-50 text-danger-700 ring-danger-600/20",
};

export function Badge({ tone = "neutral", children, dot = true, className = "" }: { tone?: Tone; children: ReactNode; dot?: boolean; className?: string }) {
  return (
    <span className={`inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold whitespace-nowrap ring-1 ring-inset ${TONES[tone]} ${className}`}>
      {dot && (
        <span className="relative flex size-1.5">
          {tone === "action" && <span className="absolute inset-0 animate-ping-soft rounded-full bg-current" />}
          <span className="relative size-1.5 rounded-full bg-current" />
        </span>
      )}
      {children}
    </span>
  );
}

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const { t } = useLang();
  return (
    <Badge tone={statusTone(status)} className={className}>
      {t(status as DictKey)}
    </Badge>
  );
}

/* ———————————————— الأسطح والعناوين ———————————————— */

export function Card({ className = "", children, ...rest }: ComponentProps<"div">) {
  return (
    <div className={`rounded-2xl border border-line bg-surface p-5 shadow-card md:p-6 ${className}`} {...rest}>
      {children}
    </div>
  );
}

export function PageHeader({ title, sub, actions, eyebrow }: { title: ReactNode; sub?: ReactNode; actions?: ReactNode; eyebrow?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-4 md:mb-8">
      <div className="min-w-0">
        {eyebrow && <div className="type-eyebrow mb-2 text-teal-700">{eyebrow}</div>}
        <h1 className="type-title text-ink">{title}</h1>
        {sub && <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-muted">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function SectionHeader({ title, action, sub, className = "" }: { title: ReactNode; action?: ReactNode; sub?: ReactNode; className?: string }) {
  return (
    <div className={`mb-4 flex items-end justify-between gap-3 ${className}`}>
      <div className="min-w-0">
        <h2 className="text-base font-bold text-ink">{title}</h2>
        {sub && <p className="mt-0.5 text-[13px] text-muted">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

/** رقم مؤشر بسيط: قيمة كبيرة + وصف — بدون أيقونات زخرفية */
export function Metric({ label, value, hint, tone = "ink" }: { label: ReactNode; value: ReactNode; hint?: ReactNode; tone?: "ink" | "teal" | "warning" }) {
  const c = tone === "teal" ? "text-teal-700" : tone === "warning" ? "text-warning-700" : "text-ink";
  return (
    <div className="min-w-0">
      <div className="text-[13px] font-medium text-muted">{label}</div>
      <div className={`mt-1.5 text-2xl font-semibold md:text-[28px] ${c}`}>{value}</div>
      {hint && <div className="mt-1 text-xs leading-relaxed text-subtle">{hint}</div>}
    </div>
  );
}

const NOTICE = {
  info: { c: "border-navy-600/15 bg-navy-50/70 text-navy-700", icon: Info },
  warning: { c: "border-warning-500/30 bg-warning-50 text-warning-700", icon: TriangleAlert },
  success: { c: "border-success-600/20 bg-success-50 text-success-700", icon: CircleCheck },
  danger: { c: "border-danger-600/20 bg-danger-50 text-danger-700", icon: TriangleAlert },
} as const;

export function Notice({ tone = "info", children, action, className = "" }: { tone?: keyof typeof NOTICE; children: ReactNode; action?: ReactNode; className?: string }) {
  const { c, icon: Icon } = NOTICE[tone];
  return (
    <div className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-[13px] leading-relaxed ${c} ${className}`} role={tone === "danger" ? "alert" : undefined}>
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      <div className="min-w-0 flex-1">{children}</div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

/** صف «عنوان: قيمة» للملخصات */
export function Row({ label, children, strong }: { label: ReactNode; children: ReactNode; strong?: boolean }) {
  return (
    <div className={`flex items-baseline justify-between gap-4 border-b border-line/70 py-3 text-sm last:border-0 ${strong ? "text-ink" : ""}`}>
      <dt className={strong ? "font-bold" : "text-muted"}>{label}</dt>
      <dd className={`text-end ${strong ? "font-bold" : "font-medium text-ink"}`}>{children}</dd>
    </div>
  );
}

export function DL({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <dl className={className}>{children}</dl>;
}

/* ———————————————— الحالات الفارغة والتحميل ———————————————— */

/** حالة فارغة بسداسي مرسوم — لغة الشعار نفسها بدل أيقونة صندوق عامة */
export function EmptyState({ icon: Icon, title, body, action, compact }: { icon?: LucideIcon; title: ReactNode; body?: ReactNode; action?: ReactNode; compact?: boolean }) {
  return (
    <div className={`flex flex-col items-center justify-center text-center ${compact ? "px-4 py-8" : "px-6 py-14"}`}>
      <div className="relative grid size-16 place-items-center text-teal-600">
        <svg viewBox="0 0 64 64" className="absolute inset-0 size-full" aria-hidden>
          <path d="M32 3l25 14.5v29L32 61 7 46.5v-29z" fill="var(--color-teal-50)" stroke="var(--color-teal-200)" strokeWidth="1.5" />
          <path d="M32 12l17 9.8v19.6L32 51 15 41.4V21.8z" fill="none" stroke="var(--color-teal-200)" strokeDasharray="2 4" />
        </svg>
        {Icon && <Icon className="relative size-6" strokeWidth={1.75} aria-hidden />}
      </div>
      <div className="mt-4 text-[15px] font-bold text-ink">{title}</div>
      {body && <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-muted">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div className={`relative overflow-hidden rounded-lg bg-sunken ${className}`} aria-hidden>
      <div className="absolute inset-0 animate-shimmer bg-gradient-to-r from-transparent via-white/70 to-transparent" />
    </div>
  );
}

/* ———————————————— النماذج ———————————————— */

type FieldCtx = { id: string; describedBy?: string; invalid: boolean };
const FieldContext = createContext<FieldCtx | null>(null);

/** حقل: عنوان + عنصر إدخال + تلميح أو خطأ. الربط (id و aria-*) تلقائي عبر السياق. */
export function Field({ label, hint, error, children, optional, className = "" }: { label: ReactNode; hint?: ReactNode; error?: ReactNode; children: ReactNode; optional?: boolean; className?: string }) {
  const { pick } = useLang();
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errId = error ? `${id}-err` : undefined;
  return (
    <FieldContext.Provider value={{ id, describedBy: [errId, hintId].filter(Boolean).join(" ") || undefined, invalid: Boolean(error) }}>
      <div className={className}>
        <label htmlFor={id} className="mb-1.5 flex items-baseline justify-between gap-2 text-[13px] font-semibold text-ink">
          <span>{label}</span>
          {optional && <span className="text-xs font-normal text-subtle">{pick("اختياري", "Optional")}</span>}
        </label>
        {children}
        {error ? (
          <p id={errId} className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-danger-700">
            <TriangleAlert className="size-3.5 shrink-0" aria-hidden />
            {error}
          </p>
        ) : (
          hint && (
            <p id={hintId} className="mt-1.5 text-xs leading-relaxed text-muted">
              {hint}
            </p>
          )
        )}
      </div>
    </FieldContext.Provider>
  );
}

function useFieldProps() {
  const f = useContext(FieldContext);
  return f ? { id: f.id, "aria-describedby": f.describedBy, "aria-invalid": f.invalid || undefined } : {};
}

const inputCls =
  "w-full rounded-xl border border-line bg-surface px-3.5 text-[15px] text-ink shadow-[0_1px_2px_rgb(16_24_39/0.03)] placeholder:text-subtle transition-[border-color,box-shadow] duration-150 hover:border-line-strong focus:border-teal-500 focus:ring-4 focus:ring-teal-500/15 focus:outline-none disabled:bg-sunken disabled:text-muted aria-invalid:border-danger-600/60 aria-invalid:focus:ring-danger-600/15 md:text-sm";

export function Input({ className = "", ...p }: ComponentProps<"input">) {
  return <input {...useFieldProps()} {...p} className={`h-11 ${inputCls} ${className}`} />;
}

export function Textarea({ className = "", ...p }: ComponentProps<"textarea">) {
  return <textarea {...useFieldProps()} {...p} className={`py-3 leading-relaxed ${inputCls} ${className}`} />;
}

export function Select({ className = "", children, ...p }: ComponentProps<"select">) {
  return (
    <div className="relative">
      <select {...useFieldProps()} {...p} className={`h-11 cursor-pointer appearance-none pe-10 ${inputCls} ${className}`}>
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute top-1/2 end-3.5 size-4 -translate-y-1/2 text-muted" aria-hidden />
    </div>
  );
}

/** عدّاد بزرّي − و + كبيرين (مناسبين للمس) مع إمكانية الكتابة */
export function NumberStepper({ value, onChange, min = 1, max = 99, label }: { value: number; onChange: (n: number) => void; min?: number; max?: number; label: string }) {
  const field = useFieldProps();
  const { pick } = useLang();
  const clamp = (n: number) => Math.min(max, Math.max(min, n));
  return (
    <div className="flex h-11 items-stretch overflow-hidden rounded-xl border border-line bg-surface shadow-[0_1px_2px_rgb(16_24_39/0.03)] focus-within:border-teal-500 focus-within:ring-4 focus-within:ring-teal-500/15">
      <button type="button" onClick={() => onChange(clamp(value - 1))} disabled={value <= min} aria-label={pick(`إنقاص ${label}`, `Decrease ${label}`)} className="grid w-11 shrink-0 place-items-center text-navy-700 transition-colors hover:bg-sunken active:bg-navy-50 disabled:text-subtle">
        <Minus className="size-4" />
      </button>
      <input
        {...field}
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        value={Number.isFinite(value) ? value : ""}
        onChange={(e) => onChange(e.target.value === "" ? NaN : Math.floor(Number(e.target.value)))}
        onBlur={() => onChange(clamp(Number.isFinite(value) ? value : min))}
        className="num w-full min-w-0 border-x border-line bg-transparent text-center text-[15px] font-semibold text-ink focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
      />
      <button type="button" onClick={() => onChange(clamp((Number.isFinite(value) ? value : 0) + 1))} disabled={value >= max} aria-label={pick(`زيادة ${label}`, `Increase ${label}`)} className="grid w-11 shrink-0 place-items-center text-navy-700 transition-colors hover:bg-sunken active:bg-navy-50 disabled:text-subtle">
        <Plus className="size-4" />
      </button>
    </div>
  );
}

export function Switch({ checked, onChange, label, description, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: ReactNode; description?: ReactNode; disabled?: boolean }) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <div className="min-w-0">
        <div id={`${id}-l`} className="text-sm font-semibold text-ink">
          {label}
        </div>
        {description && (
          <div id={`${id}-d`} className="mt-0.5 text-xs leading-relaxed text-muted">
            {description}
          </div>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={`${id}-l`}
        aria-describedby={description ? `${id}-d` : undefined}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative h-7 w-12 shrink-0 rounded-full transition-colors duration-200 disabled:opacity-50 ${checked ? "bg-teal-600" : "bg-line-strong"}`}
      >
        <span
          className={`absolute top-1 size-5 rounded-full bg-white shadow-sm transition-transform duration-200 ease-out-expo start-1 ${checked ? "translate-x-5 rtl:-translate-x-5" : ""}`}
        />
      </button>
    </div>
  );
}

/** مجموعة فلاتر (أزرار تبديل) بمؤشر متحرك واحد — عدد العناصر بجانب كل خيار */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
  size = "md",
  className = "",
}: {
  value: T;
  options: { value: T; label: ReactNode; count?: number; icon?: LucideIcon }[];
  onChange: (v: T) => void;
  label: string;
  size?: "sm" | "md";
  className?: string;
}) {
  const layout = useId();
  return (
    <div role="group" aria-label={label} className={`no-scrollbar flex max-w-full gap-1 overflow-x-auto rounded-2xl border border-line bg-surface p-1 shadow-[0_1px_2px_rgb(16_24_39/0.03)] ${className}`}>
      {options.map((o) => {
        const on = o.value === value;
        const Icon = o.icon;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(o.value)}
            className={`relative flex shrink-0 items-center gap-2 rounded-xl font-semibold transition-colors ${size === "sm" ? "h-8 px-3 text-xs" : "h-9 px-3.5 text-[13px]"} ${on ? "text-white" : "text-muted hover:text-ink"}`}
          >
            {on && <motion.span layoutId={layout} className="absolute inset-0 rounded-xl bg-navy-800" transition={{ type: "spring", stiffness: 520, damping: 40 }} />}
            {Icon && <Icon className="relative size-4" aria-hidden />}
            <span className="relative">{o.label}</span>
            {o.count !== undefined && (
              <span className={`num relative min-w-5 rounded-full px-1.5 text-[11px] leading-5 ${on ? "bg-white/15 text-white" : "bg-sunken text-muted"}`}>{o.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/* ———————————————— الهوية الصغيرة ———————————————— */

/** صورة رمزية سداسية بالأحرف الأولى — من لغة الشعار */
export function HexAvatar({ name, size = 40, tone = "navy" }: { name: string; size?: number; tone?: "navy" | "teal" | "light" }) {
  const initials =
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0])
      .join("") || "·";
  const fill = tone === "teal" ? "var(--color-teal-600)" : tone === "light" ? "var(--color-navy-50)" : "var(--color-navy-800)";
  const ink = tone === "light" ? "var(--color-navy-800)" : "#fff";
  return (
    <span className="relative inline-grid shrink-0 place-items-center" style={{ width: size, height: size }} aria-hidden>
      <svg viewBox="0 0 40 40" className="absolute inset-0 size-full">
        <path d="M20 1.5l16.5 9.5v19L20 39.5 3.5 30V11z" fill={fill} />
      </svg>
      <span className="relative font-display font-semibold" style={{ color: ink, fontSize: size * 0.34 }}>
        {initials}
      </span>
    </span>
  );
}

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="inline-grid h-5 min-w-5 place-items-center rounded-md border border-line bg-surface px-1 font-sans text-[11px] font-semibold text-muted shadow-[0_1px_0_var(--color-line)]">{children}</kbd>;
}

/** شريط تقدم أفقي (transform: scaleX) */
export function Meter({ value, tone = "teal", label }: { value: number; tone?: "teal" | "navy" | "warning"; label?: string }) {
  const c = tone === "navy" ? "bg-navy-700" : tone === "warning" ? "bg-warning-500" : "bg-teal-500";
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-sunken" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value * 100)} aria-label={label}>
      <div className={`h-full w-full origin-left rounded-full rtl:origin-right ${c} transition-transform duration-500 ease-out-expo`} style={{ transform: `scaleX(${Math.max(0, Math.min(1, value))})` }} />
    </div>
  );
}

export { Dialog, Drawer } from "./Overlay";
export { DataTable, type Column } from "./Table";
