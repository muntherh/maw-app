import Link from "next/link";

// صفحة 404 بلغة الهوية: سداسي ناقص قطعة — بلغتين معاً لأنها تُرسم على الخادم قبل معرفة لغة المستخدم
export default function NotFound() {
  return (
    <main id="main" className="grid min-h-dvh place-items-center bg-navy-900 px-6 text-center text-white">
      <div>
        <svg viewBox="0 0 120 120" className="mx-auto size-28" aria-hidden>
          <path d="M60 8l45 26v52l-45 26-45-26V34z" fill="none" stroke="rgba(255,255,255,.18)" strokeWidth="2" />
          <path d="M60 8l45 26v52" fill="none" stroke="#4e9e98" strokeWidth="3" strokeLinecap="round" />
          <circle cx="60" cy="60" r="5" fill="#9dd0cb" />
        </svg>
        <p className="num mt-6 font-display text-sm font-semibold tracking-widest text-teal-300">404</p>
        <h1 className="type-title mt-3">
          هذه الصفحة غير موجودة
          <span className="mt-1 block text-lg font-medium text-white/60" lang="en" dir="ltr">
            This page doesn&apos;t exist
          </span>
        </h1>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/" className="inline-flex h-11 items-center rounded-xl bg-teal-600 px-5 text-sm font-semibold text-white hover:bg-teal-700">
            الصفحة الرئيسية · Home
          </Link>
          <Link href="/dashboard" className="inline-flex h-11 items-center rounded-xl border border-white/20 px-5 text-sm font-semibold text-white hover:bg-white/10">
            المنصة · Platform
          </Link>
        </div>
      </div>
    </main>
  );
}
