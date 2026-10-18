"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Languages, LogOut, Menu, RotateCcw, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Logo } from "@/components/brand";
import { actions, useHydrated, useStore, type Role } from "@/context/StoreContext";
import { useLang } from "@/context/LanguageContext";
import { HOME, NAV } from "@/data/nav";

const ROLES: Role[] = ["client", "provider", "admin"];

function isActive(path: string, href: string) {
  if (href === "/provider" || href === "/admin" || href === "/dashboard") return path === href;
  return path === href || path.startsWith(href + "/");
}

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { session } = useStore();
  const { t } = useLang();
  const path = usePathname();
  return (
    <div className="flex h-full flex-col bg-navy-900 text-white">
      <div className="hex-grid pointer-events-none absolute inset-0 opacity-50" />
      <div className="relative px-5 pt-6 pb-8">
        <Link href="/" onClick={onNavigate}>
          <Logo tone="light" size={40} />
        </Link>
      </div>
      <nav className="relative flex-1 space-y-1 overflow-y-auto px-3">
        <div className="mb-2 px-3 text-[11px] font-semibold tracking-wider text-white/40">{t("nav")}</div>
        {NAV[session.role].map(({ href, label, icon: Icon }) => {
          const on = isActive(path, href);
          return (
            <Link
              key={href}
              href={href}
              onClick={onNavigate}
              className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                on ? "bg-white/10 text-white" : "text-white/60 hover:bg-white/5 hover:text-white"
              }`}
            >
              <Icon className={`size-[18px] ${on ? "text-teal-400" : "text-white/45 group-hover:text-white/80"}`} />
              {t(label)}
              {on && <span className="ms-auto size-1.5 rounded-full bg-teal-400" />}
            </Link>
          );
        })}
      </nav>
      <div className="relative m-3 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-teal-400">
          <span className="size-1.5 rounded-full bg-teal-400" />
          {t("demo")}
        </div>
        <p className="mt-1.5 text-[11.5px] leading-relaxed text-white/50">{t("demoDisclaimer")}</p>
      </div>
    </div>
  );
}

export default function AppShell({ children }: { children: ReactNode }) {
  const { session, providers } = useStore();
  const hydrated = useHydrated();
  const { t, toggle, isAr, pick } = useLang();
  const router = useRouter();
  const path = usePathname();
  const [open, setOpen] = useState(false);

  // الصفحات خلف الدخول: بعد قراءة الجلسة المحفوظة، من لم يسجل يُعاد لصفحة الدخول
  useEffect(() => {
    if (hydrated && !session.authenticated) router.replace("/login");
  }, [hydrated, session.authenticated, router]);

  // رابط مباشر لصفحات المزود أو الإدارة يبدّل الدور تلقائياً حتى تطابق القائمة الصفحة
  useEffect(() => {
    if (!hydrated || !session.authenticated) return;
    const want: Role | null = path.startsWith("/admin") ? "admin" : path.startsWith("/provider") ? "provider" : null;
    if (want && session.role !== want) actions.switchRole(want);
  }, [hydrated, session.authenticated, session.role, path]);

  if (!hydrated || !session.authenticated) {
    return (
      <div className="grid min-h-dvh place-items-center bg-canvas">
        <div className="size-8 animate-spin rounded-full border-2 border-navy-800/15 border-t-teal-500" />
      </div>
    );
  }

  const current = NAV[session.role].find((n) => isActive(path, n.href.replace("/explore", path.startsWith("/resources") ? "/resources" : "/explore")));
  const providerName = providers.find((p) => p.id === session.providerId);

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[272px_1fr]">
      <div className="hidden bg-navy-900 lg:block">
        <aside className="sticky top-0 h-dvh overflow-hidden">
          <Sidebar />
        </aside>
      </div>

      <AnimatePresence>
        {open && (
          <>
            <motion.div className="fixed inset-0 z-40 bg-navy-950/50 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
            <motion.aside
              className="fixed inset-y-0 start-0 z-50 w-[280px] overflow-hidden lg:hidden"
              initial={{ x: isAr ? 300 : -300 }}
              animate={{ x: 0 }}
              exit={{ x: isAr ? 300 : -300 }}
              transition={{ type: "tween", duration: 0.25 }}
            >
              <Sidebar onNavigate={() => setOpen(false)} />
              <button type="button" onClick={() => setOpen(false)} className="absolute top-6 end-4 grid size-8 place-items-center rounded-lg text-white/70 hover:bg-white/10" aria-label={t("close")}>
                <X className="size-4" />
              </button>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <div className="min-w-0">
        <header className="sticky top-0 z-30 border-b border-line bg-white md:bg-white/85 md:backdrop-blur-xl">
          <div className="flex h-16 items-center justify-between gap-3 px-4 md:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button type="button" onClick={() => setOpen(true)} className="grid size-9 place-items-center rounded-xl text-ink hover:bg-canvas lg:hidden" aria-label="menu">
                <Menu className="size-5" />
              </button>
              <div className="min-w-0">
                <div className="truncate text-[11px] font-medium text-muted">
                  {t("market")} / {t(session.role)}
                  {session.role === "provider" && providerName ? ` · ${isAr ? providerName.ar : providerName.en}` : ""}
                </div>
                <div className="truncate text-[15px] font-bold text-ink">{current ? t(current.label) : path.startsWith("/orders") ? t("allRequests") : t("market")}</div>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              {/* تبديل الدور للعرض التجريبي — نفس فكرة «الانتقال إلى دور المزود/الإدارة» في النموذج الأولي */}
              <div className="hidden items-center rounded-xl border border-line bg-canvas p-0.5 md:flex">
                {ROLES.map((r) => {
                  const on = session.role === r || (r === "client" && session.role === "requester");
                  return (
                    <button
                      key={r}
                      type="button"
                      onClick={() => {
                        actions.switchRole(r);
                        router.push(HOME[r]);
                      }}
                      className={`h-8 rounded-[10px] px-3 text-xs font-semibold transition-colors ${on ? "bg-white text-navy-800 shadow-sm" : "text-muted hover:text-ink"}`}
                    >
                      {t(r)}
                    </button>
                  );
                })}
              </div>
              <button type="button" onClick={toggle} className="flex h-9 items-center gap-1.5 rounded-xl px-2.5 text-[13px] font-semibold text-navy-700 hover:bg-canvas">
                <Languages className="size-4" />
                {isAr ? "EN" : "عربي"}
              </button>
              <button
                type="button"
                onClick={() => {
                  actions.signOut();
                  router.push("/login");
                }}
                className="grid size-9 place-items-center rounded-xl text-muted hover:bg-canvas hover:text-ink"
                title={t("signOut")}
                aria-label={t("signOut")}
              >
                <LogOut className="size-4" />
              </button>
            </div>
          </div>
          {/* تبديل الدور على الجوال */}
          <div className="flex gap-1 overflow-x-auto border-t border-line px-4 py-2 md:hidden">
            {ROLES.map((r) => {
              const on = session.role === r || (r === "client" && session.role === "requester");
              return (
                <button
                  key={r}
                  type="button"
                  onClick={() => {
                    actions.switchRole(r);
                    router.push(HOME[r]);
                  }}
                  className={`h-8 shrink-0 rounded-lg px-3 text-xs font-semibold ${on ? "bg-navy-800 text-white" : "bg-canvas text-muted"}`}
                >
                  {t(r)}
                </button>
              );
            })}
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl px-4 py-6 md:px-8 md:py-10">
          {children}
          <footer className="mt-16 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-6 text-xs leading-relaxed text-muted">
            <span>© MAWRID · {t("demoDisclaimer")}</span>
            <button
              type="button"
              onClick={() => {
                actions.reset();
                router.push(HOME[session.role]);
              }}
              className="inline-flex items-center gap-1.5 font-semibold text-navy-700 hover:text-teal-600"
            >
              <RotateCcw className="size-3.5" />
              {pick("إعادة ضبط البيانات التجريبية", "Reset demo data")}
            </button>
          </footer>
        </main>
      </div>
    </div>
  );
}
