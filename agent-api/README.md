# agent-api — فهم الاحتياج بـ Claude لمساعد مورد الذكي

خادم صغير منفصل عن الموقع (الموقع تصدير ثابت بلا خادم، ومفتاح Claude لا يوضع أبداً داخل الموقع أو تطبيق iOS).

## النشر على Vercel (مشروع ثانٍ من نفس الريبو)
1. Vercel ← **Add New Project** ← نفس الريبو ← **Root Directory**: `agent-api` ← Framework: **Other**.
2. **Environment Variables**:
   - `ANTHROPIC_API_KEY` — من [Claude Console](https://platform.claude.com) ← API Keys.
   - `ALLOWED_ORIGINS` (مستحسن) — روابط الموقع المسموح لها، مثل: `https://mawrid-xi.vercel.app,capacitor://localhost`
3. بعد النشر يصبح الرابط: `https://<project>.vercel.app/api/understand`

## ربط الموقع
في مشروع الموقع على Vercel أضف المتغير:
`NEXT_PUBLIC_AGENT_API=https://<project>.vercel.app/api/understand` ثم أعد النشر.
بدون هذا المتغير، أو عند أي خطأ أو انقطاع، يعمل المساعد بالفهم المحلي تلقائياً.

## ماذا يفعل Claude هنا؟
يفهم المحادثة فقط (الخدمات، الكمية، المدينة، التاريخ، المدة، الميزانية) ويكتب جملة تعاطف قصيرة.
المطابقة والأسعار والتوفر يحسبها الموقع من بياناته — النموذج لا يخترع مزوداً أو سعراً.
النموذج `claude-opus-5-5` بجهد `low` لسرعة الرد.
