"use client";

import { Bell, CircleCheck, CircleDashed, CreditCard, FileCheck, KeyRound, Scale, Search, ShieldCheck, type LucideIcon } from "lucide-react";
import { Card, Notice, PageHeader } from "@/components/ui";
import { useLang } from "@/context/LanguageContext";

type T3 = [string, string, string];

// ما يعمل داخل النموذج مقابل ما يلزم للتشغيل الفعلي — بدون مبالغة في أي اتجاه
const ROWS: { icon: LucideIcon; ar: T3; en: T3 }[] = [
  { icon: KeyRound, ar: ["الدخول والأدوار", "دخول محاكى وتبديل مساحات العمل يدوياً", "مصادقة على الخادم (OTP/كلمة مرور)، وصلاحيات أدوار تُفرض في قاعدة البيانات"], en: ["Sign-in & roles", "Simulated sign-in and manual workspace switching", "Server-side auth (OTP/password) and role permissions enforced in the database"] },
  { icon: Search, ar: ["الاكتشاف والأسعار", "بحث وفلاتر حقيقية على بيانات افتراضية", "كتالوج على الخادم وتوفر فعلي من المزودين"], en: ["Discovery & pricing", "Real search and filters over sample data", "Server catalog and live provider availability"] },
  { icon: FileCheck, ar: ["توثيق المزودين والموارد", "اعتماد ورفض وتعليق كامل — الملف لا يُرفع (اسمه فقط)", "تخزين آمن للوثائق، وتحقق من السجل التجاري والتراخيص"], en: ["Provider & resource verification", "Full approve/reject/suspend flow — files are not uploaded (name only)", "Secure document storage and CR/licence checks"] },
  { icon: CreditCard, ar: ["الدفع والعمولة والتسويات", "حساب العمولة لقطة لكل طلب، والدفع تغيير حالة فقط", "بوابة دفع مرخصة، فواتير، وتسويات بنكية مع مطابقة"], en: ["Payments, fees & settlements", "Per-order fee snapshot; payment is a status change only", "Licensed gateway, invoices and reconciled bank settlements"] },
  { icon: Bell, ar: ["التتبع والمحادثة والإشعارات", "خط زمني من سجل الحالات، رسائل وإشعارات داخل المنصة", "إشعارات بريد/SMS/push، وتكامل تتبع (GPS/TMS) عند الحاجة"], en: ["Tracking, chat & notifications", "History-based timeline, in-app messages and notifications", "Email/SMS/push delivery and GPS/TMS tracking where needed"] },
  { icon: Scale, ar: ["الإلغاء والشكاوى والاسترداد", "مسار كامل مع أسباب وسجل تدقيق", "سياسات معتمدة قانونياً ومعالجة استرداد فعلية"], en: ["Cancellations, disputes & refunds", "Complete flow with reasons and an audit trail", "Legally reviewed policies and real refund processing"] },
];

export default function PoliciesPage() {
  const { pick, isAr, t } = useLang();
  return (
    <>
      <PageHeader title={pick("نطاق النسخة التجريبية", "Demo scope")} sub={pick("ما الذي يعمل فعلاً في هذا النموذج، وما الذي يحتاج خادماً وتكاملات قبل التشغيل.", "What genuinely works in this prototype, and what needs a backend and integrations before launch.")} />
      <Notice tone="warning" className="mb-6">
        {t("termsText")}
      </Notice>
      <div className="space-y-3">
        {ROWS.map(({ icon: Icon, ar, en }) => {
          const [a, b, c] = isAr ? ar : en;
          return (
            <Card key={en[0]} className="grid gap-4 md:grid-cols-[240px_minmax(0,1fr)_minmax(0,1fr)] md:items-start">
              <div className="flex items-center gap-3 font-bold text-ink">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-navy-50 text-navy-700">
                  <Icon className="size-[18px]" aria-hidden />
                </span>
                {a}
              </div>
              <div className="flex gap-2.5 text-sm leading-relaxed text-ink-2">
                <CircleCheck className="mt-0.5 size-4 shrink-0 text-success-600" aria-label={pick("يعمل في العرض", "Works in demo")} />
                {b}
              </div>
              <div className="flex gap-2.5 text-sm leading-relaxed text-muted">
                <CircleDashed className="mt-0.5 size-4 shrink-0 text-subtle" aria-label={pick("يحتاج تكاملاً", "Needs integration")} />
                {c}
              </div>
            </Card>
          );
        })}
      </div>
      <div className="mt-6 flex items-start gap-3 text-sm text-muted">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-teal-600" aria-hidden />
        <p>{pick("مخطط قاعدة البيانات والصلاحيات المقترح للمرحلة القادمة موثّق في docs/DATABASE_ARCHITECTURE.md داخل المستودع.", "The proposed database and permission design for the next phase is documented in docs/DATABASE_ARCHITECTURE.md in the repository.")}</p>
      </div>
    </>
  );
}
