"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Logo } from "@/components/brand";
import { ButtonLink } from "@/components/ui/Button";
import { useLang } from "@/context/LanguageContext";
import { landing } from "@/data/landing";

export default function Navbar() {
  const { L, toggle, isAr, pick } = useLang();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const solid = scrolled || open;

  return (
    <header className={`fixed inset-x-0 top-0 z-40 transition-colors duration-300 ${solid ? "border-b border-line bg-white md:bg-white/90 md:backdrop-blur-xl" : "bg-transparent"}`}>
      <nav className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-4 px-5 md:px-8">
        <Link href="/" aria-label="مَورِد">
          <Logo tone={solid ? "dark" : "light"} size={40} />
        </Link>

        <div className="hidden items-center gap-1 lg:flex">
          {landing.nav.map((n) => (
            <a
              key={n.href}
              href={n.href}
              className={`rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${solid ? "text-muted hover:text-ink" : "text-white/75 hover:text-white"}`}
            >
              {L(n)}
            </a>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggle}
            className={`h-9 rounded-xl px-3 text-[13px] font-semibold transition-colors ${solid ? "text-navy-700 hover:bg-canvas" : "text-white hover:bg-white/10"}`}
          >
            {isAr ? "EN" : "عربي"}
          </button>
          <ButtonLink href="/login" variant={solid ? "primary" : "light"} size="sm" className="hidden sm:inline-flex">
            {pick("دخول المنصة", "Open platform")}
          </ButtonLink>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label="menu"
            className={`grid size-9 place-items-center rounded-xl lg:hidden ${solid ? "text-ink hover:bg-canvas" : "text-white hover:bg-white/10"}`}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </nav>

      {open && (
        <div className="border-t border-line bg-white px-5 pb-5 lg:hidden">
          {landing.nav.map((n) => (
            <a key={n.href} href={n.href} onClick={() => setOpen(false)} className="block border-b border-line py-3.5 text-[15px] font-medium text-ink">
              {L(n)}
            </a>
          ))}
          <ButtonLink href="/login" className="mt-4 w-full">
            {pick("دخول المنصة", "Open platform")}
          </ButtonLink>
        </div>
      )}
    </header>
  );
}
