"use client";

import { motion } from "framer-motion";
import { FlaskConical, Languages, LogOut, Menu, RotateCcw, Search, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Logo, Mark } from "@/components/brand";
import CommandPalette from "@/components/shell/CommandPalette";
import FullscreenToggle from "@/components/FullscreenToggle";
import Notifications from "@/components/shell/Notifications";
import { HexAvatar, Kbd, Select, Skeleton } from "@/components/ui";
import { Drawer } from "@/components/ui/Overlay";
import { useLang } from "@/context/LanguageContext";
import { api, useHydrated, useStore } from "@/context/StoreContext";
import { allItems, currentItem, HOME, isActive, MOBILE_TABS, NAV, workspaceFor } from "@/data/nav";
import { confirmAction } from "@/lib/confirm";
import type { Role } from "@/lib/domain/types";
import { notify } from "@/lib/toast";

const ROLES: Role[] = ["client", "provider", "admin"];

/** مبدّل مساحة العمل — ميزة عرض تجريبي فقط، ومعلنة كذلك */
function WorkspaceSwitch({ onDone }: { onDone?: () => void }) {
  const { session, providers } = useStore();
  const { pick, L } = useLang();
  const router = useRouter();
  return (
    <div className="rounded-2xl border border-dashed border-line-strong bg-canvas p-2.5">
      <div className="mb-2 flex items-center gap-1.5 px-1 text-[11px] font-semibold text-muted">
        <FlaskConical className="size-3.5 text-teal-600" aria-hidden />
        {pick("مساحة العمل · تبديل تجريبي", "Workspace · demo switch")}
      </div>
      <div className="grid grid-cols-3 gap-1" role="group" aria-label={pick("مساحة العمل", "Workspace")}>
        {ROLES.map((r) => {
          const on = session.role === r;
          return (
            <button
              key={r}
              type="button"
              aria-pressed={on}
              onClick={() => {
                api.switchWorkspace(r);
                router.push(HOME[r]);
                onDone?.();
              }}
              className={`h-8 rounded-lg text-xs font-semibold transition-colors ${on ? "bg-navy-800 text-white shadow-sm" : "text-muted hover:bg-surface hover:text-ink"}`}
            >
              {{ client: pick("عميل", "Customer"), provider: pick("مزود", "Provider"), admin: pick("إدارة", "Admin") }[r]}
            </button>
          );
        })}
      </div>
      {session.role === "provider" && (
        <label className="mt-2 block px-1">
          <span className="sr-only">{pick("حساب المزود التجريبي", "Demo provider account")}</span>
          <Select value={session.providerId} onChange={(e) => api.selectProvider(e.target.value)} className="h-9! text-xs!">
            {providers.map((p) => (
              <option key={p.id} value={p.id}>
                {L(p)}
              </option>
            ))}
          </Select>
        </label>
      )}
    </div>
  );
}

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const s = useStore();
  const { L } = useLang();
  const path = usePathname();
  return (
    <nav className="space-y-6" aria-label="Platform">
      {NAV[s.session.role].map((g) => (
        <div key={g.label.en}>
          <div className="mb-1.5 px-3 text-[11px] font-semibold text-subtle">{L(g.label)}</div>
          <ul className="space-y-0.5">
            {g.items.map((item) => {
              const on = isActive(path, item);
              const Icon = item.icon;
              const n = item.badge?.(s) ?? 0;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={on ? "page" : undefined}
                    className={`group relative flex h-10 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors ${on ? "text-navy-800" : "text-muted hover:bg-sunken hover:text-ink"}`}
                  >
                    {on && <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-xl bg-navy-50 ring-1 ring-navy-600/10 ring-inset" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
                    <Icon className={`relative size-[18px] shrink-0 ${on ? "text-teal-600" : "text-subtle group-hover:text-muted"}`} aria-hidden />
                    <span className="relative flex-1 truncate">{L(item.label)}</span>
                    {n > 0 && <span className="num relative grid h-5 min-w-5 place-items-center rounded-full bg-teal-600 px-1.5 text-[11px] font-bold text-white">{n}</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function UserCard() {
  const { session, providers } = useStore();
  const { t, pick, L } = useLang();
  const router = useRouter();
  const p = providers.find((x) => x.id === session.providerId);
  const name = session.role === "provider" ? L(p) : session.role === "admin" ? pick("مشرف تجريبي", "Demo admin") : session.name || pick("عميل تجريبي", "Demo customer");
  return (
    <div className="flex items-center gap-3 rounded-2xl p-2">
      <HexAvatar name={name} size={36} tone={session.role === "admin" ? "teal" : "navy"} />
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-semibold text-ink">{name}</div>
        <div className="truncate text-xs text-muted">{t(session.role)}</div>
      </div>
      <button
        type="button"
        onClick={() => {
          api.signOut();
          router.push("/login");
        }}
        className="grid size-9 place-items-center rounded-xl text-muted transition-colors hover:bg-sunken hover:text-ink"
        aria-label={t("signOut")}
        title={t("signOut")}
      >
        <LogOut className="size-4 rtl:-scale-x-100" />
      </button>
    </div>
  );
}

async function resetDemo(pick: (a: string, b: string) => string, after: () => void) {
  const r = await confirmAction({
    title: pick("إعادة ضبط البيانات التجريبية؟", "Reset demo data?"),
    body: pick("تُحذف كل الطلبات والتعديلات التي أجريتها في هذا المتصفح وتعود البيانات الافتراضية. تبقى مسجلاً بنفس الحساب.", "All requests and changes you made in this browser are removed and the sample data is restored. You stay signed in."),
    confirmLabel: pick("إعادة الضبط", "Reset"),
    tone: "danger",
  });
  if (!r.ok) return;
  api.reset();
  notify(pick("أُعيدت البيانات التجريبية", "Demo data restored"));
  after();
}

function ShellLoading() {
  return (
    <div className="min-h-dvh bg-canvas lg:grid lg:grid-cols-[264px_minmax(0,1fr)]" aria-busy="true">
      <div className="hidden border-e border-line bg-surface p-5 lg:block">
        <Skeleton className="h-8 w-32" />
        <div className="mt-8 space-y-2">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-9" />
          ))}
        </div>
      </div>
      <div className="p-6 md:p-10">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="mt-3 h-4 w-80 max-w-full" />
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
      </div>
    </div>
  );
}

export default function AppShell({ children }: { children: ReactNode }) {
  const s = useStore();
  const { session } = s;
  const hydrated = useHydrated();
  const { t, toggle, isAr, pick, L } = useLang();
  const router = useRouter();
  const path = usePathname();
  const [more, setMore] = useState(false);
  const [palette, setPalette] = useState(false);
  const closePalette = useCallback(() => setPalette(false), []);

  // الصفحات خلف الدخول: بعد قراءة الجلسة المحفوظة، من لم يسجل يُعاد لصفحة الدخول ثم يعود لنفس الصفحة
  useEffect(() => {
    if (hydrated && !session.authenticated) router.replace(`/login?next=${encodeURIComponent(path)}`);
  }, [hydrated, session.authenticated, router, path]);

  // رابط مباشر لصفحة مزود أو إدارة أو عميل يبدّل مساحة العمل (العرض التجريبي فقط)
  useEffect(() => {
    if (!hydrated || !session.authenticated) return;
    const want = workspaceFor(path);
    if (want && session.role !== want) api.switchWorkspace(want);
  }, [hydrated, session.authenticated, session.role, path]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPalette((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (!hydrated || !session.authenticated) return <ShellLoading />;

  const role = session.role;
  const current = currentItem(role, path);
  const tabs = MOBILE_TABS[role].map((h) => allItems(role).find((i) => i.href === h)!).filter(Boolean);

  return (
    <div className="min-h-dvh bg-canvas lg:grid lg:grid-cols-[264px_minmax(0,1fr)]">
      {/* الشريط الجانبي — سطح المكتب */}
      <aside className="sticky top-0 hidden h-dvh flex-col border-e border-line bg-surface lg:flex">
        <div className="flex h-16 items-center px-5">
          <Link href="/" aria-label={pick("الصفحة التعريفية", "Landing page")} className="rounded-lg">
            <Logo height={30} />
          </Link>
        </div>
        <div className="px-4">
          <WorkspaceSwitch />
          <button
            type="button"
            onClick={() => setPalette(true)}
            className="mt-3 flex h-10 w-full items-center gap-2.5 rounded-xl border border-line bg-surface px-3 text-sm text-muted transition-colors hover:border-line-strong hover:text-ink"
          >
            <Search className="size-4" aria-hidden />
            <span className="flex-1 text-start">{pick("بحث وانتقال سريع", "Search or jump to…")}</span>
            <span className="flex gap-0.5" dir="ltr">
              <Kbd>⌘</Kbd>
              <Kbd>K</Kbd>
            </span>
          </button>
        </div>
        <div className="scroll-quiet mt-5 min-h-0 flex-1 overflow-y-auto px-3 pb-4">
          <NavList />
        </div>
        <div className="border-t border-line p-3">
          <UserCard />
        </div>
      </aside>

      <div className="flex min-h-dvh min-w-0 flex-col">
        {/* شريط العرض التجريبي — دائم وواضح */}
        <div className={`flex items-center justify-center gap-2 px-4 py-1.5 text-center text-[12px] font-medium ${role === "admin" ? "bg-warning-50 text-warning-700" : "bg-navy-800 text-white/85"}`}>
          {role === "admin" ? <ShieldAlert className="size-3.5 shrink-0" aria-hidden /> : <FlaskConical className="size-3.5 shrink-0 text-teal-300" aria-hidden />}
          <span className="max-sm:hidden">
            {role === "admin"
              ? pick("لوحة إدارة تجريبية بدون مصادقة. في الإنتاج يتطلب الوصول تسجيل دخول من الخادم وصلاحيات مشرف.", "Demo admin console without authentication. In production, access requires server-side sign-in and admin permissions.")
              : pick("نسخة تجريبية — لا دفع أو تحقق حقيقي، والبيانات محفوظة في هذا المتصفح فقط.", "Demo version — no real payments or verification; data is stored in this browser only.")}
          </span>
          <Link href="/policies" className="sm:hidden">
            {role === "admin" ? pick("إدارة تجريبية — بدون مصادقة", "Demo admin — no authentication") : pick("نسخة تجريبية — البيانات في متصفحك فقط", "Demo — data stays in this browser")}
          </Link>
          <Link href="/policies" className="shrink-0 underline decoration-current/40 underline-offset-2 hover:decoration-current max-sm:hidden">
            {pick("ما الذي يعمل؟", "What works?")}
          </Link>
        </div>

        <header className="sticky top-0 z-30 border-b pt-[env(safe-area-inset-top)] border-line bg-surface/90 backdrop-blur-xl">
          <div className="flex h-16 items-center gap-3 px-4 md:px-8">
            <Link href={HOME[role]} className="lg:hidden" aria-label={pick("الرئيسية", "Home")}>
              <Mark size={30} />
            </Link>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[11px] font-medium text-muted">{t(role)}</div>
              <div className="truncate text-[15px] font-bold text-ink">{current ? L(current.label) : pick("مَورِد", "MAWRID")}</div>
            </div>
            <button type="button" onClick={() => setPalette(true)} className="grid size-10 place-items-center rounded-xl text-ink-2 transition-colors hover:bg-sunken lg:hidden" aria-label={pick("بحث", "Search")}>
              <Search className="size-[18px]" />
            </button>
            <FullscreenToggle className="grid size-10 place-items-center rounded-xl text-ink-2 transition-colors hover:bg-sunken" />
            <Notifications />
            <button type="button" onClick={toggle} lang={isAr ? "en" : "ar"} className="flex h-10 items-center gap-1.5 rounded-xl px-3 text-[13px] font-semibold text-navy-700 transition-colors hover:bg-sunken max-sm:hidden">
              <Languages className="size-4" aria-hidden />
              {isAr ? "English" : "العربية"}
            </button>
          </div>
        </header>

        <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-32 md:px-8 md:pt-9 lg:pb-12">
          {children}
        </main>

        <footer className="mx-auto hidden w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-8 pb-8 text-xs text-muted lg:flex">
          <span>© MAWRID · {t("demoDisclaimer")}</span>
          <button type="button" onClick={() => resetDemo(pick, () => router.push(HOME[role]))} className="inline-flex items-center gap-1.5 font-semibold text-navy-700 hover:text-teal-700">
            <RotateCcw className="size-3.5" />
            {pick("إعادة ضبط البيانات التجريبية", "Reset demo data")}
          </button>
        </footer>
      </div>

      {/* شريط التنقل السفلي — الجوال: أهم أربعة أقسام + «المزيد» في متناول الإبهام */}
      <nav className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 pt-1.5 backdrop-blur-xl lg:hidden" aria-label={pick("التنقل", "Navigation")}>
        <ul className="mx-auto grid max-w-md grid-cols-5">
          {tabs.map((item) => {
            const on = isActive(path, item);
            const Icon = item.icon;
            const n = item.badge?.(s) ?? 0;
            return (
              <li key={item.href}>
                <Link href={item.href} aria-current={on ? "page" : undefined} className={`relative flex flex-col items-center gap-1 py-1.5 text-[10.5px] font-semibold ${on ? "text-navy-800" : "text-muted"}`}>
                  <span className={`relative grid h-7 w-12 place-items-center rounded-full transition-colors ${on ? "bg-navy-50" : ""}`}>
                    <Icon className={`size-[19px] ${on ? "text-teal-600" : ""}`} aria-hidden />
                    {n > 0 && <span className="num absolute -top-0.5 end-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-teal-600 px-1 text-[9.5px] font-bold text-white ring-2 ring-surface">{n}</span>}
                  </span>
                  <span className="max-w-full truncate px-1">{L(item.label)}</span>
                </Link>
              </li>
            );
          })}
          <li>
            <button type="button" onClick={() => setMore(true)} className="flex w-full flex-col items-center gap-1 py-1.5 text-[10.5px] font-semibold text-muted" aria-haspopup="dialog">
              <span className="grid h-7 w-12 place-items-center">
                <Menu className="size-[19px]" aria-hidden />
              </span>
              {pick("المزيد", "More")}
            </button>
          </li>
        </ul>
      </nav>

      <Drawer open={more} onClose={() => setMore(false)} title={pick("القائمة", "Menu")}>
        <div className="space-y-5">
          <WorkspaceSwitch onDone={() => setMore(false)} />
          <NavList onNavigate={() => setMore(false)} />
          <div className="space-y-1 border-t border-line pt-4">
            <button type="button" onClick={toggle} className="flex h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-medium text-ink hover:bg-sunken">
              <Languages className="size-[18px] text-subtle" />
              {isAr ? "English" : "العربية"}
            </button>
            <button type="button" onClick={() => resetDemo(pick, () => (setMore(false), router.push(HOME[role])))} className="flex h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-medium text-ink hover:bg-sunken">
              <RotateCcw className="size-[18px] text-subtle" />
              {pick("إعادة ضبط البيانات التجريبية", "Reset demo data")}
            </button>
          </div>
          <div className="border-t border-line pt-3">
            <UserCard />
          </div>
        </div>
      </Drawer>

      <CommandPalette open={palette} onClose={closePalette} />
    </div>
  );
}
