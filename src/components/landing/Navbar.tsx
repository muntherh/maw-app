"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Menu, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Logo } from "@/components/brand";
import FullscreenToggle from "@/components/FullscreenToggle";
import { ButtonLink } from "@/components/ui/Button";
import { useLang } from "@/context/LanguageContext";
import { landing } from "@/data/landing";

/*
  شريط تنقل شفاف فوق البطل الكحلي، ويصبح أبيض بعد التمرير.
  مؤشر القسم الحالي ينزلق بين الروابط (IntersectionObserver — بدون استماع مستمر للتمرير).
*/
export default function Navbar() {
  const { L, toggle, isAr, pick } = useLang();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const Arrow = isAr ? ArrowLeft : ArrowRight;

  useEffect(() => {
    const sentinel = document.getElementById("top-sentinel");
    if (!sentinel) return;
    const io = new IntersectionObserver(([e]) => setScrolled(!e.isIntersecting));
    io.observe(sentinel);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const ids = landing.nav.map((n) => n.href.slice(1));
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive("#" + e.target.id);
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const solid = scrolled || open;

  return (
    <>
      <div id="top-sentinel" className="absolute top-0 h-6 w-px" aria-hidden />
      <header className={`fixed inset-x-0 top-0 z-50 pt-[env(safe-area-inset-top)] transition-[background-color,box-shadow,color] duration-300 ${solid ? "bg-white/92 text-ink shadow-[0_1px_0_var(--color-line)] backdrop-blur-xl" : "on-dark bg-transparent text-white"}`}>
        <nav className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-4 px-5 md:px-8" aria-label={pick("التنقل الرئيسي", "Main")}>
          <Link href="/" aria-label="مَورِد — MAWRID" className="rounded-lg">
            <Logo tone={solid ? "dark" : "light"} height={36} />
          </Link>

          <ul className="hidden items-center gap-1 lg:flex">
            {landing.nav.map((n) => (
              <li key={n.href} className="relative">
                <a href={n.href} aria-current={active === n.href ? "true" : undefined} className={`relative block rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${solid ? "text-muted hover:text-ink" : "text-white/70 hover:text-white"} aria-[current]:font-semibold ${solid ? "aria-[current]:text-ink" : "aria-[current]:text-white"}`}>
                  {L(n)}
                  {active === n.href && <motion.span layoutId="nav-active" className="absolute inset-x-3.5 -bottom-0.5 h-0.5 rounded-full bg-teal-500" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
                </a>
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-1.5">
            <FullscreenToggle className={`grid size-9 place-items-center rounded-xl transition-colors ${solid ? "text-navy-700 hover:bg-sunken" : "text-white hover:bg-white/10"}`} />
            <button
              type="button"
              onClick={toggle}
              lang={isAr ? "en" : "ar"}
              className={`h-9 rounded-xl px-3 text-[13px] font-semibold transition-colors ${solid ? "text-navy-700 hover:bg-sunken" : "text-white hover:bg-white/10"}`}
            >
              {isAr ? "English" : "العربية"}
            </button>
            <ButtonLink href="/login" variant={solid ? "ghost" : "light"} size="sm" className="max-md:hidden">
              {pick("دخول", "Sign in")}
            </ButtonLink>
            <ButtonLink href="/login?next=/explore" variant="accent" size="sm" className="max-sm:hidden">
              {L(landing.hero.primary)}
            </ButtonLink>
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? pick("إغلاق القائمة", "Close menu") : pick("فتح القائمة", "Open menu")}
              className={`grid size-10 place-items-center rounded-xl lg:hidden ${solid ? "text-ink hover:bg-sunken" : "text-white hover:bg-white/10"}`}
            >
              {open ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
          </div>
        </nav>

        <AnimatePresence>
          {open && (
            <motion.div
              id="mobile-menu"
              className="h-[calc(100dvh-4.5rem)] overflow-y-auto border-t border-line bg-white px-5 pb-8 lg:hidden"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            >
              <ul className="py-3">
                {landing.nav.map((n, i) => (
                  <motion.li key={n.href} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.04 * i + 0.05 }}>
                    <a href={n.href} onClick={() => setOpen(false)} className="flex items-center justify-between border-b border-line py-4 font-display text-2xl font-semibold text-ink">
                      {L(n)}
                      <Arrow className="size-5 text-subtle" />
                    </a>
                  </motion.li>
                ))}
              </ul>
              <div className="mt-6 grid gap-3">
                <ButtonLink href="/login?next=/explore" variant="accent" size="lg" className="w-full">
                  {L(landing.hero.primary)}
                </ButtonLink>
                <ButtonLink href="/login" variant="secondary" size="lg" className="w-full">
                  {pick("دخول", "Sign in")}
                </ButtonLink>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>
    </>
  );
}
