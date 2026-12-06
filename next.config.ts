import type { NextConfig } from "next";

// تصدير ثابت (مجلد out/): نفس الملفات تُنشر على الويب وتُحزَّم داخل تطبيق iOS عبر Capacitor.
// لا خادم: كل الصفحات Client Components والبيانات في localStorage. صفحات التفاصيل تقرأ ?id= (src/lib/routes.ts).
const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
};

export default nextConfig;
