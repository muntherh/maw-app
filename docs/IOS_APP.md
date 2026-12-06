# تطبيق iOS — مَورِد

الموقع نفسه يُبنى كملفات ثابتة (`out/`) ويُحزَّم داخل تطبيق iOS أصلي عبر **Capacitor 8**. لا خادم: التطبيق يعمل بالكامل من الملفات المحزَّمة، والبيانات التجريبية في `localStorage` داخل التطبيق.

## ما تغيّر في المشروع

| الملف | الدور |
| --- | --- |
| `next.config.ts` | `output: "export"` — كل الصفحات ملفات ثابتة تُنشر على الويب وتُحزَّم في التطبيق |
| `src/lib/routes.ts` | صفحات التفاصيل تقرأ المعرّف من الاستعلام: `/orders/view?id=`، `/messages/view?id=`، `/resources/view?id=`، `/resources/request?id=` (بدل `[id]` الذي يحتاج خادماً) |
| `src/app/manifest.ts` + `appleWebApp` في `layout.tsx` | تثبيت الموقع كتطبيق ويب (PWA) من المتصفح |
| `capacitor.config.ts` | معرّف التطبيق `om.mawrid.app`، شاشة البداية، شريط الحالة |
| `ios/` | مشروع Xcode (Swift Package Manager — لا يحتاج CocoaPods) |
| `scripts/build-app-icons.cjs` | يولّد الأيقونات وشاشة البداية من الشعار (`npm run app:icons`) |
| `scripts/serve-static.cjs` | خادم محلي لـ `out/`؛ مع `--capacitor` يحاكي توجيه التطبيق |

داخل التطبيق يخدم Capacitor `index.html` لأي مسار بلا امتداد، لذلك التنقل كله يتم داخل الصفحة (`next/link` و`router`) — لا تستخدم `window.location` أو روابط تعيد تحميل الصفحة لمسارات داخلية.

## المتطلبات

- جهاز Mac عليه **Xcode 16** أو أحدث، و**Node 22** أو أحدث.
- حساب **Apple Developer Program** (اشتراك سنوي) للرفع على App Store أو TestFlight.

## البناء والتشغيل

```bash
npm ci
npm run ios:sync   # next build ثم نسخ out/ إلى ios/App/App/public
npm run ios:open   # يفتح المشروع في Xcode
```

في Xcode:
1. اختر الهدف **App** ← **Signing & Capabilities** ← اختر **Team** حسابك.
2. **Bundle Identifier** يجب أن يطابق `appId` في `capacitor.config.ts` (غيّرهما معاً إن لزم، ثم `npx cap sync ios`).
3. اختر محاكي iPhone واضغط ▶ للتجربة.

بعد أي تعديل على الموقع: `npm run ios:sync` ثم أعد التشغيل من Xcode.

## الرفع على App Store

1. في [App Store Connect](https://appstoreconnect.apple.com): **Apps ← +** أنشئ التطبيق بنفس الـ Bundle ID.
2. في Xcode: ارفع **Version** و**Build** ← اختر **Any iOS Device** ← **Product ← Archive** ← **Distribute App ← App Store Connect ← Upload**.
3. جرّبه أولاً عبر **TestFlight**.
4. أكمل صفحة المتجر: لقطات شاشة iPhone (6.9 إنش)، الوصف بالعربية والإنجليزية، رابط سياسة الخصوصية (صفحة `/policies` على الموقع المنشور)، و**App Privacy**: لا تُجمع بيانات (كل شيء محلي، والموقع الجغرافي يُستخدم عند الطلب ولا يُحفظ).
5. في **App Review Information**: اشرح أن الدخول تجريبي بلا كلمة مرور (اختر «عميل» واكتب أي اسم).

`Info.plist` فيه مسبقاً: الاسم «مورد»، العربية كلغة أساسية، نص إذن الموقع (لزر «بالقرب مني»)، و`ITSAppUsesNonExemptEncryption = false` (لا يُسأل عن التشفير عند كل رفع).

## ملاحظات مراجعة Apple — مهم قبل الإرسال

- **4.2 الحد الأدنى من الوظائف:** Apple ترفض التطبيقات التي هي «موقع داخل غلاف» فقط. الحالي في صالحنا: الملفات محزَّمة وتعمل بلا إنترنت، شاشة بداية وشريط حالة أصليان، وإذن الموقع. يُنصح بإضافة ميزات أصلية قبل الإطلاق: إشعارات (`@capacitor/push-notifications`)، اهتزاز اللمس (`@capacitor/haptics`)، والمشاركة (`@capacitor/share`).
- **2.1 / 2.2 التطبيقات التجريبية:** Apple لا تقبل نسخة «Demo» أو «Beta» في المتجر العام. النسخة الحالية (دخول ودفع محاكاة، بيانات افتراضية) مناسبة لـ **TestFlight** للعرض على العملاء والمستثمرين. النشر العام يحتاج الخادم الحقيقي (`docs/DATABASE_ARCHITECTURE.md`).
- **5.1.1(v):** عند وجود حسابات حقيقية يجب توفير حذف الحساب من داخل التطبيق.
- **3.1.1:** الدفع مقابل خدمات لوجستية حقيقية (عمالة، نقل، تخزين) يتم ببوابة دفع عادية، لا بنظام الشراء داخل التطبيق من Apple.
