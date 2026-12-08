"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/brand";
import { useLang } from "@/context/LanguageContext";

// سياسة الخصوصية — صفحة عامة بلا دخول (يشترط App Store رابطاً لها داخل التطبيق وفي صفحة المتجر).
// تصف النسخة الحالية كما هي: لا خادم، كل البيانات على جهاز المستخدم. تُحدَّث عند إضافة الخادم الحقيقي.

type T = { ar: string; en: string };

const SECTIONS: { title: T; body: T[] }[] = [
  {
    title: { ar: "نسخة تجريبية بلا خادم", en: "A demo with no server" },
    body: [
      { ar: "مَورِد حالياً نسخة تجريبية. لا نملك خادماً أو قاعدة بيانات، ولا نستقبل أي بيانات منك.", en: "MAWRID is currently a demo. We run no server or database and receive no data from you." },
      { ar: "الاسم والبريد والهاتف والطلبات والمحادثات والتقييمات التي تدخلها تُحفظ على جهازك فقط (التخزين المحلي للتطبيق أو المتصفح).", en: "The name, email, phone, requests, messages and reviews you enter are stored only on your device (the app's or browser's local storage)." },
    ],
  },
  {
    title: { ar: "الموقع الجغرافي", en: "Location" },
    body: [
      { ar: "يُطلب موقعك فقط عند ضغط «بالقرب مني» لعرض الموارد القريبة، ويُستخدم لحساب المسافة على جهازك ثم يُترك. لا يُحفظ ولا يُرسل.", en: "Your location is requested only when you tap “Near me” to show nearby resources. It is used on your device to compute distances and then discarded — never stored or sent." },
    ],
  },
  {
    title: { ar: "خدمات خارجية", en: "Third-party services" },
    body: [
      { ar: "خريطة موقع المستودع تُعرض من OpenStreetMap، وزر «فتح في الخرائط» يفتح خرائط Google. هذه الخدمات تتلقى الإحداثيات المعروضة فقط وفق سياساتها.", en: "Warehouse maps are shown from OpenStreetMap, and “Open in Maps” opens Google Maps. These services receive only the displayed coordinates, under their own policies." },
      { ar: "لا نستخدم أدوات تتبع أو إعلانات أو تحليلات.", en: "We use no tracking, advertising or analytics tools." },
    ],
  },
  {
    title: { ar: "المساعد الذكي", en: "Smart assistant" },
    body: [
      { ar: "إذا كان المساعد الذكي مفعّلاً بـ Claude، تُرسل الرسائل التي تكتبها أو تمليها داخل المساعد إلى خادمنا ثم إلى Anthropic لفهم طلبك فقط. لا نحفظها على خادمنا، ويخضع ما يصل إلى Anthropic لسياساتها. لا تكتب فيه بيانات حساسة.", en: "When the smart assistant runs on Claude, the messages you type or dictate in it are sent to our server and then to Anthropic solely to understand your request. We don't store them on our server; what reaches Anthropic is subject to its policies. Don't enter sensitive information." },
      { ar: "بدون ذلك يفهم المساعد طلبك على جهازك، والإملاء الصوتي يستخدم خدمة التعرف على الكلام في متصفحك أو جهازك.", en: "Otherwise the assistant understands your request on your device; voice dictation uses your browser's or device's speech recognition." },
    ],
  },
  {
    title: { ar: "حذف بياناتك", en: "Deleting your data" },
    body: [
      { ar: "من «حسابي ← حذف الحساب» يُمسح ملفك وكل بياناتك من الجهاز فوراً. حذف التطبيق يمسحها أيضاً.", en: "“My account → Delete account” erases your profile and all your data from the device immediately. Deleting the app also removes it." },
    ],
  },
  {
    title: { ar: "عند التشغيل الفعلي", en: "When the service goes live" },
    body: [
      { ar: "عند إطلاق الحسابات والدفع الحقيقيين ستُحدَّث هذه السياسة قبل جمع أي بيانات، مع بيان ما يُجمع ولماذا ومدة حفظه.", en: "Before real accounts and payments launch and any data is collected, this policy will be updated to state what is collected, why, and for how long." },
    ],
  },
];

export default function PrivacyPage() {
  const { L, pick, toggle, isAr } = useLang();
  return (
    <div className="min-h-dvh bg-canvas pt-[env(safe-area-inset-top)]">
      <header className="mx-auto flex h-16 max-w-2xl items-center justify-between px-5">
        <Link href="/" aria-label={pick("الصفحة الرئيسية", "Home")}>
          <Logo height={28} />
        </Link>
        <button type="button" onClick={toggle} lang={isAr ? "en" : "ar"} className="rounded-xl px-3 py-2 text-[13px] font-semibold text-navy-700 hover:bg-sunken">
          {isAr ? "English" : "العربية"}
        </button>
      </header>
      <main id="main" className="mx-auto max-w-2xl px-5 pt-6 pb-[calc(3rem+env(safe-area-inset-bottom))]">
        <h1 className="type-title text-3xl text-navy-800">{pick("سياسة الخصوصية", "Privacy policy")}</h1>
        <p className="mt-2 text-sm text-muted">{pick("آخر تحديث: ديسمبر 2026", "Last updated: December 2026")}</p>
        <div className="mt-8 space-y-4">
          {SECTIONS.map((s) => (
            <section key={s.title.en} className="rounded-2xl border border-line bg-surface p-5">
              <h2 className="font-display text-lg font-semibold text-ink">{L(s.title)}</h2>
              {s.body.map((b) => (
                <p key={b.en} className="mt-2 text-[15px] leading-relaxed text-ink-2">
                  {L(b)}
                </p>
              ))}
            </section>
          ))}
        </div>
        <Link href="/account" className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-navy-700 hover:text-teal-700">
          <ArrowLeft className="size-4 rtl:-scale-x-100" aria-hidden />
          {pick("إلى حسابي", "Back to my account")}
        </Link>
      </main>
    </div>
  );
}
