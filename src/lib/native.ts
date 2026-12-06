// جسر بسيط لميزات iOS الأصلية عبر Capacitor. على الويب تعمل كل دالة بهدوء (بديل أو لا شيء)،
// فلا تحتاج الشاشات أن تعرف أين تعمل. الإضافات تُحمَّل عند أول استخدام فقط.
import { Capacitor } from "@capacitor/core";

/** الرابط العام للموقع — للمشاركة من داخل التطبيق (حيث العنوان المحلي capacitor://localhost). */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://mawrid-xi.vercel.app").replace(/\/$/, "");

export const isNativeApp = () => typeof window !== "undefined" && Capacitor.isNativePlatform();

/** اهتزاز لمس خفيف عند التنقل أو تأكيد إجراء — داخل التطبيق فقط. */
export async function haptic(kind: "tap" | "success" | "warning" = "tap") {
  if (!isNativeApp()) return;
  try {
    const { Haptics, ImpactStyle, NotificationType } = await import("@capacitor/haptics");
    if (kind === "tap") await Haptics.impact({ style: ImpactStyle.Light });
    else await Haptics.notification({ type: kind === "success" ? NotificationType.Success : NotificationType.Warning });
  } catch {
    /* الاهتزاز تحسين فقط */
  }
}

export type ShareResult = "shared" | "copied" | "cancelled";

/** مشاركة رابط: ورقة المشاركة الأصلية في التطبيق، Web Share في المتصفح، وإلا نسخ الرابط. */
export async function shareLink(input: { title: string; text?: string; path: string }): Promise<ShareResult> {
  const url = SITE_URL + input.path;
  try {
    if (isNativeApp()) {
      const { Share } = await import("@capacitor/share");
      await Share.share({ title: input.title, text: input.text, url, dialogTitle: input.title });
      return "shared";
    }
    if (typeof navigator.share === "function") {
      await navigator.share({ title: input.title, text: input.text, url });
      return "shared";
    }
    await navigator.clipboard.writeText(url);
    return "copied";
  } catch {
    return "cancelled";
  }
}
