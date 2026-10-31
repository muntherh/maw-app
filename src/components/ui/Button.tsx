import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

type Variant = "primary" | "accent" | "secondary" | "outline" | "ghost" | "danger" | "dangerSoft" | "light" | "white";
type Size = "xs" | "sm" | "md" | "lg" | "icon" | "iconSm";

/*
  الأزرار: لون واحد أساسي لكل شاشة (كحلي أو أخضر مزرق)، والباقي ثانوي.
  ضغطة الزر: تصغير بسيط (transform) يعطي إحساساً مادياً دون تحريك التخطيط.
*/
const VARIANTS: Record<Variant, string> = {
  primary: "bg-navy-800 text-white shadow-[0_1px_0_rgb(255_255_255/0.08)_inset,0_1px_2px_rgb(6_20_48/0.3)] hover:bg-navy-700",
  accent: "bg-teal-600 text-white shadow-[0_1px_0_rgb(255_255_255/0.12)_inset,0_1px_2px_rgb(27_77_73/0.35)] hover:bg-teal-700",
  secondary: "border border-line bg-surface text-ink shadow-[0_1px_2px_rgb(16_24_39/0.04)] hover:border-line-strong hover:bg-sunken",
  outline: "border border-line bg-surface text-ink hover:border-line-strong hover:bg-sunken",
  ghost: "text-navy-700 hover:bg-navy-50",
  danger: "bg-danger-600 text-white hover:bg-danger-700",
  dangerSoft: "border border-danger-600/20 bg-danger-50 text-danger-700 hover:bg-danger-600/10",
  light: "border border-white/20 bg-white/[0.08] text-white hover:bg-white/[0.14]",
  white: "bg-white text-navy-800 shadow-[0_1px_2px_rgb(6_20_48/0.2)] hover:bg-teal-50",
};

const SIZES: Record<Size, string> = {
  xs: "h-8 px-2.5 text-xs gap-1.5 rounded-lg",
  sm: "h-9 px-3.5 text-[13px] gap-1.5 rounded-xl",
  md: "h-11 px-5 text-sm gap-2 rounded-xl",
  lg: "h-13 px-6 text-[15px] gap-2.5 rounded-2xl",
  icon: "size-11 rounded-xl",
  iconSm: "size-9 rounded-xl",
};

export function buttonClass(variant: Variant = "primary", size: Size = "md", extra = "") {
  return `relative inline-flex shrink-0 select-none items-center justify-center font-semibold whitespace-nowrap transition-[background-color,border-color,color,box-shadow,transform] duration-150 ease-out active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 ${VARIANTS[variant]} ${SIZES[size]} ${extra}`;
}

type Common = { variant?: Variant; size?: Size; className?: string; children: ReactNode };

export function Spinner({ className = "size-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`animate-spin ${className}`} aria-hidden fill="none">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity=".25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function Button({ variant, size, className = "", children, loading, disabled, ...rest }: Common & ComponentProps<"button"> & { loading?: boolean }) {
  return (
    <button type="button" className={buttonClass(variant, size, className)} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {loading ? (
        <>
          <span className="invisible inline-flex items-center gap-[inherit]">{children}</span>
          <span className="absolute inset-0 grid place-items-center">
            <Spinner />
          </span>
        </>
      ) : (
        children
      )}
    </button>
  );
}

export function ButtonLink({ variant, size, className = "", children, ...rest }: Common & ComponentProps<typeof Link>) {
  return (
    <Link className={buttonClass(variant, size, className)} {...rest}>
      {children}
    </Link>
  );
}
