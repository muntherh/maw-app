@AGENTS.md

# مَورِد (MAWRID)

منصة تجريبية لخدمات لوجستية للغير (3PL) في عُمان: موظفين مؤقتين، شحن، وتخزين. Next.js 16 + React 19 + Tailwind 4 + Framer Motion، بنفس هيكلة مشروع قِمة (`src/app`, `components`, `context`, `data`, `lib`).

- `src/app/page.tsx` الصفحة التعريفية، `src/app/login` الدخول، و`src/app/(platform)` المنصة (العميل، `provider/`، `admin/`) خلف `AppShell`.
- `src/context/StoreContext.tsx` كل منطق المنصة (الطلبات، الاعتمادات، النزاعات، المحادثات) ويحفظ في localStorage. لا يوجد خادم أو قاعدة بيانات.
- `src/data/i18n.ts` نصوص الواجهة بلغتين — أي مفتاح جديد يُضاف للعربية والإنجليزية معاً. `src/data/landing.ts` نصوص الصفحة التعريفية.
- `src/data/seed.ts` بيانات افتراضية فقط. لا تُضاف أرقام أو عملاء أو شهادات حقيقية إلا بعد تأكيدها من الفريق.
- الهوية: كحلي `#0e2a57` + أخضر مزرق `#4e9e98` (من الشعار السداسي)، ملفات الشعار في `public/brand/`.
- الحركة: transform و opacity فقط، و`MotionConfig reducedMotion="user"` في الجذر — لا تستخدم `useReducedMotion` لتغيير خصائص العناصر المرسومة على الخادم (يسبب اختلاف إماهة).
- التحقق: `npx tsc --noEmit -p .` و `npx eslint src` و `npm run build`.
