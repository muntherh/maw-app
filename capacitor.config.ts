import type { CapacitorConfig } from "@capacitor/cli";

// تطبيق iOS: غلاف أصلي (Capacitor) يحمل ملفات الموقع الثابتة من out/ داخل التطبيق نفسه — يعمل بلا خادم.
// appId يجب أن يطابق Bundle ID المسجل في حساب Apple Developer قبل الرفع (غيّره هنا ثم `npx cap sync ios`).
const config: CapacitorConfig = {
  appId: "om.mawrid.app",
  appName: "Mawrid",
  webDir: "out",
  ios: {
    scheme: "Mawrid",
    backgroundColor: "#f8fafc",
    // الصفحات تعالج حواف الشاشة بنفسها عبر env(safe-area-inset-*) مع viewport-fit=cover
    contentInset: "never",
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 900,
      launchAutoHide: true,
      backgroundColor: "#ffffff",
      showSpinner: false,
    },
    StatusBar: {
      style: "LIGHT", // نص داكن على خلفية فاتحة
      overlaysWebView: true,
    },
  },
};

export default config;
