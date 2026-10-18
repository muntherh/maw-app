"use client";

import { Bell, CreditCard, FileCheck, KeyRound, Scale, Search, type LucideIcon } from "lucide-react";
import { Notice, PageHeader, Table } from "@/components/ui";
import { useLang } from "@/context/LanguageContext";

// ما يعمل داخل النموذج مقابل ما يلزم للتشغيل الفعلي — نفس جدول النموذج الأولي
const ROWS: { icon: LucideIcon; ar: [string, string, string]; en: [string, string, string] }[] = [
  { icon: KeyRound, ar: ["الدخول والتسجيل وتبديل الأدوار", "واجهات ودخول تجريبي فقط", "نظام حسابات آمن، OTP وصلاحيات"], en: ["Login, signup & switching roles", "Mock screens and roles", "Secure accounts, OTP and permissions"] },
  { icon: Search, ar: ["البحث والأسعار والجدولة", "بيانات وهمية وفلاتر محلية", "قاعدة بيانات ومخزون وتوافر فوري"], en: ["Search, prices & availability", "Sample data and local filters", "Backend catalog and live availability"] },
  { icon: FileCheck, ar: ["توثيق المزود والموارد", "اعتماد يدوي وأسماء ملفات فقط", "تحقق السجل والتراخيص وحفظ الوثائق"], en: ["Provider & resource approvals", "Mock admin approval and file names", "CR/licence checks and secure uploads"] },
  { icon: CreditCard, ar: ["الدفع والعمولة والتسويات", "حساب 10% وتغيير حالة افتراضي", "بوابة دفع وعقود وفواتير وتسويات بنكية"], en: ["Payment, commission & settlements", "10% formula and fake payment state", "Payment gateway, invoices & bank settlements"] },
  { icon: Bell, ar: ["التتبع والمحادثة والتنبيهات", "خط زمني ورسائل داخل الصفحة", "GPS أو TMS، مراسلة وخدمات إشعارات"], en: ["Tracking, chat & notifications", "Timeline and in-page messages", "GPS or TMS, messaging and notifications"] },
  { icon: Scale, ar: ["الإلغاء والشكاوى والاسترداد", "حالات افتراضية قابلة للتجربة", "سياسات قانونية ومعالجة مدفوعات ومراجعة"], en: ["Cancellation, disputes & refunds", "Interactive mock statuses", "Enforceable policies, refund processing and audit"] },
];

export default function PoliciesPage() {
  const { t, isAr } = useLang();
  return (
    <>
      <PageHeader title={t("policy")} sub={t("demoDisclaimer")} />
      <div className="mb-6">
        <Notice tone="warning">{t("termsText")}</Notice>
      </div>
      <Table head={[t("features"), t("demoFeatures"), t("realIntegrations")]}>
        {ROWS.map(({ icon: Icon, ar, en }) => {
          const [a, b, c] = isAr ? ar : en;
          return (
            <tr key={en[0]}>
              <td>
                <span className="flex items-center gap-2.5 font-semibold text-ink">
                  <Icon className="size-4 text-teal-600" />
                  {a}
                </span>
              </td>
              <td className="text-muted">{b}</td>
              <td className="text-ink">{c}</td>
            </tr>
          );
        })}
      </Table>
    </>
  );
}
