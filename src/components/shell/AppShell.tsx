"use client";

import { motion } from "framer-motion";
import { ChevronLeft, Ellipsis, FlaskConical, Languages, LogOut, RotateCcw, Search, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Logo } from "@/components/brand";
import CommandPalette from "@/components/shell/CommandPalette";
import FullscreenToggle from "@/components/FullscreenToggle";
import Notifications from "@/components/shell/Notifications";
import { HexAvatar, Kbd, Select, Skeleton } from "@/components/ui";
import { Drawer } from "@/components/ui/Overlay";
import { useLang } from "@/context/LanguageContext";
import { api, useHydrated, useStore } from "@/context/StoreContext";
import { allItems, currentItem, HOME, isActive, MOBILE_TABS, NAV, workspaceFor } from "@/data/nav";
import { confirmAction } from "@/lib/confirm";
import { haptic } from "@/lib/native";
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

function useDisplayName() {
  const { session, providers } = useStore();
  const { pick, L } = useLang();
  const p = providers.find((x) => x.id === session.providerId);
  return session.role === "provider" ? L(p) : session.role === "admin" ? pick("مشرف تجريبي", "Demo admin") : session.name || pick("عميل تجريبي", "Demo customer");
}

function UserCard() {
  const { session } = useStore();
  const { t } = useLang();
  const router = useRouter();
  const name = useDisplayName();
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
  const displayName = useDisplayName();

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
  const accountTab = allItems(role).find((i) => i.href === "/account");
  const bottomTabs = accountTab ? [...tabs, accountTab] : tabs;
  // صفحات المستوى الأول (التبويبات) تُظهر صورة الحساب؛ ما دونها يُظهر زر رجوع
  const isTop = path === HOME[role] || bottomTabs.some((i) => i.href === path);
  const goBack = () => {
    haptic();
    if (window.history.length > 1) router.back();
    else router.push(current && current.href !== path ? current.href : HOME[role]);
  };
  const demoLabel = role === "admin" ? pick("إدارة تجريبية · بدون مصادقة", "Demo admin · no auth") : `${t(role)} · ${pick("نسخة تجريبية", "Demo")}`;
  const circle =
    "relative grid size-11 shrink-0 place-items-center rounded-full bg-surface/85 text-ink-2 shadow-[0_1px_3px_rgb(16_24_39/0.08)] ring-1 ring-line backdrop-blur-xl transition-transform active:scale-95";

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
        <div className={`flex items-center justify-center gap-2 px-4 py-1.5 text-center text-[12px] font-medium max-lg:hidden ${role === "admin" ? "bg-warning-50 text-warning-700" : "bg-navy-800 text-white/85"}`}>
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

        {/* الجوال: شريط علوي بنمط التطبيقات — رجوع أو صورة الحساب، العنوان في كبسولة، وأزرار دائرية */}
        <header className="app-chrome sticky top-0 z-30 bg-gradient-to-b from-canvas via-canvas/85 to-canvas/0 pt-[env(safe-area-inset-top)] lg:hidden">
          <div className="flex h-[4.25rem] items-center gap-2 px-3">
            {isTop ? (
              <Link href="/account" onClick={() => haptic()} aria-label={pick("حسابي", "My account")} className={circle}>
                <HexAvatar name={displayName} size={30} tone={role === "admin" ? "teal" : "navy"} />
              </Link>
            ) : (
              <button type="button" onClick={goBack} aria-label={pick("رجوع", "Back")} className={circle}>
                <ChevronLeft className="size-5 rtl:-scale-x-100" aria-hidden />
              </button>
            )}
            <Link
              href="/policies"
              onClick={() => haptic()}
              className="mx-auto flex min-w-0 max-w-[60%] flex-col items-center rounded-full bg-surface/85 px-5 py-1.5 text-center shadow-[0_1px_3px_rgb(16_24_39/0.08)] ring-1 ring-line backdrop-blur-xl transition-transform active:scale-[0.98]"
            >
              <span className="w-full truncate text-[14px] leading-5 font-bold text-ink">{current ? L(current.label) : pick("مَورِد", "MAWRID")}</span>
              <span className="flex w-full items-center justify-center gap-1 truncate text-[11px] leading-4 text-muted">
                {role === "admin" ? <ShieldAlert className="size-3 shrink-0 text-warning-700" aria-hidden /> : <FlaskConical className="size-3 shrink-0 text-teal-600" aria-hidden />}
                <span className="truncate">{demoLabel}</span>
              </span>
            </Link>
            <Notifications className={circle} />
            <button
              type="button"
              onClick={() => {
                haptic();
                setMore(true);
              }}
              aria-label={pick("القائمة", "Menu")}
              aria-haspopup="dialog"
              className={circle}
            >
              <Ellipsis className="size-5" aria-hidden />
            </button>
          </div>
        </header>

        <header className="sticky top-0 z-30 border-b border-line bg-surface/90 backdrop-blur-xl max-lg:hidden">
          <div className="flex h-16 items-center gap-3 px-4 md:px-8">
            <div className="min-w-0 flex-1">
              <div className="truncate text-[11px] font-medium text-muted">{t(role)}</div>
              <div className="truncate text-[15px] font-bold text-ink">{current ? L(current.label) : pick("مَورِد", "MAWRID")}</div>
            </div>
            <FullscreenToggle className="grid size-10 place-items-center rounded-xl text-ink-2 transition-colors hover:bg-sunken" />
            <Notifications />
            <button type="button" onClick={toggle} lang={isAr ? "en" : "ar"} className="flex h-10 items-center gap-1.5 rounded-xl px-3 text-[13px] font-semibold text-navy-700 transition-colors hover:bg-sunken max-sm:hidden">
              <Languages className="size-4" aria-hidden />
              {isAr ? "English" : "العربية"}
            </button>
          </div>
        </header>

        <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 pt-3 pb-[calc(7rem+env(safe-area-inset-bottom))] md:px-8 lg:pt-9 lg:pb-12">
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

      {/* شريط التبويبات السفلي — الجوال: كبسولة عائمة بنمط التطبيقات، والتبويب النشط بخلفية تنزلق بينها */}
      <nav className="app-chrome fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 lg:hidden" aria-label={pick("التنقل", "Navigation")}>
        <ul className="mx-auto flex max-w-md items-stretch gap-1 rounded-[30px] bg-surface/90 p-1.5 shadow-[0_10px_30px_rgb(14_42_87/0.16)] ring-1 ring-line backdrop-blur-xl">
          {bottomTabs.map((item) => {
            const on = isActive(path, item);
            const Icon = item.icon;
            const n = item.badge?.(s) ?? 0;
            return (
              <li key={item.href} className="min-w-0 flex-1">
                <Link
                  href={item.href}
                  onClick={() => haptic()}
                  aria-current={on ? "page" : undefined}
                  className={`relative flex h-14 flex-col items-center justify-center gap-1 rounded-[24px] text-[10.5px] font-semibold transition-colors active:scale-95 ${on ? "text-navy-800" : "text-muted"}`}
                >
                  {on && <motion.span layoutId="tab-pill" className="absolute inset-0 rounded-[24px] bg-navy-50 ring-1 ring-navy-600/10 ring-inset" transition={{ type: "spring", stiffness: 520, damping: 40 }} />}
                  <span className="relative">
                    <Icon className={`size-[21px] ${on ? "text-teal-600" : ""}`} aria-hidden />
                    {n > 0 && <span className="num absolute -top-1.5 -end-2.5 grid h-4 min-w-4 place-items-center rounded-full bg-teal-600 px-1 text-[9.5px] font-bold text-white ring-2 ring-surface">{n}</span>}
                  </span>
                  <span className="relative max-w-full truncate px-1">{L(item.short ?? item.label)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <Drawer open={more} onClose={() => setMore(false)} title={pick("القائمة", "Menu")}>
        <div className="space-y-5">
          <button
            type="button"
            onClick={() => {
              setMore(false);
              setPalette(true);
            }}
            className="flex h-11 w-full items-center gap-2.5 rounded-xl border border-line bg-surface px-3 text-sm text-muted"
          >
            <Search className="size-4" aria-hidden />
            {pick("بحث وانتقال سريع", "Search or jump to…")}
          </button>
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
