@AGENTS.md

# مَورِد (MAWRID)

منصة تجريبية لخدمات لوجستية للغير (3PL) في عُمان: موظفين مؤقتين، شحن، وتخزين. Next.js 16 + React 19 + Tailwind 4 + Framer Motion، بنفس هيكلة مشروع قِمة (`src/app`, `components`, `context`, `data`, `lib`).

- `src/app/page.tsx` الصفحة التعريفية، `src/app/login` الدخول، و`src/app/(platform)` المنصة (العميل، `provider/`، `admin/`) خلف `AppShell`.
- تصدير ثابت (`output: "export"`) يُنشر على الويب ويُحزَّم في تطبيق iOS (`capacitor.config.ts`، `ios/`، دليل `docs/IOS_APP.md`). لا مسارات ديناميكية `[id]`: صفحات التفاصيل تقرأ `?id=` وروابطها من `src/lib/routes.ts`. لا خادم ولا Route Handlers تعتمد على الطلب، والتنقل الداخلي عبر `next/link`/`router` فقط (التطبيق يخدم `index.html` لأي مسار بلا امتداد).
- `src/lib/domain/` منطق المنصة النقي (آلة حالات الطلب، الصلاحيات، التسعير، الترحيل) — يستورد ملفاته بامتداد `.ts` لتعمل اختباراته مباشرة بـ `npm test`. أي قاعدة جديدة تُضاف هنا مع اختبار.
- المساعد الذكي (`/assistant`، دليل `docs/ASSISTANT.md`): منطقه في `src/lib/domain/agent.ts` (فهم محلي + `buildPlan`)، وClaude اختياري عبر `agent-api/` و`NEXT_PUBLIC_AGENT_API`. النموذج يفهم الاحتياج فقط؛ الأسعار والمطابقة دائماً من بيانات المنصة.
- `src/context/StoreContext.tsx` محوّل البيانات التجريبي فقط: `useStore()` للقراءة و`api.*` للعمليات (Promise تعيد Result). يحفظ في localStorage (`mawrid-demo-v2` مع ترحيل v1). لا يوجد خادم أو قاعدة بيانات — التصميم المستقبلي في `docs/DATABASE_ARCHITECTURE.md`.
- أي نص تجريبي (دفع، دخول، إدارة) يبقى معلناً كتجريبي في الواجهة. لا تُعرض محاكاة كأنها تشغيل حقيقي.
- `src/data/i18n.ts` نصوص الواجهة بلغتين — أي مفتاح جديد يُضاف للعربية والإنجليزية معاً. `src/data/landing.ts` نصوص الصفحة التعريفية.
- `src/data/seed.ts` بيانات افتراضية فقط. لا تُضاف أرقام أو عملاء أو شهادات حقيقية إلا بعد تأكيدها من الفريق.
- الهوية: كحلي `#0e2a57` + أخضر مزرق `#4e9e98` (من الشعار السداسي)، ملفات الشعار في `public/brand/`.
- الحركة: transform و opacity فقط في DOM، و`MotionConfig reducedMotion="user"` في الجذر — لا تستخدم `useReducedMotion` لتغيير خصائص العناصر المرسومة على الخادم (يسبب اختلاف إماهة). الرسومات الرياضية في `src/lib/motion/` على canvas عبر `useScene` (يتوقف خارج الشاشة، ويرسم إطاراً ثابتاً عند تقليل الحركة).
- الخطوط: Readex Pro للعناوين (`.type-hero/.type-display/.type-title`) و IBM Plex Sans Arabic للنص. لا تقليص للمسافة بين الحروف العربية.
- التحقق: `npm run typecheck` و `npm run lint` و `npm test` و `npm run build`، ثم `npm run qa` على خادم يعمل للتحقق في المتصفح (`node scripts/serve-static.cjs 3000` يخدم `out/`، و`--capacitor` يحاكي توجيه التطبيق).
