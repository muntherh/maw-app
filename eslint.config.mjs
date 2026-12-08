import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // سكربت اختبار المتصفح CommonJS يعمل مباشرة بـ node
  { files: ["scripts/**/*.cjs"], rules: { "@typescript-eslint/no-require-imports": "off" } },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // مشروع iOS المولَّد بـ Capacitor (ونسخة الموقع المبنية داخله)
    "ios/**",
    // خادم Claude المنفصل (مشروع Vercel مستقل بتبعياته)
    "agent-api/**",
  ]),
]);

export default eslintConfig;
