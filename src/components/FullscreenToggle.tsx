"use client";

import { Maximize, Minimize } from "lucide-react";
import { useSyncExternalStore } from "react";
import { useLang } from "@/context/LanguageContext";

/*
  زر ملء الشاشة — للعرض في المعارض والبوثات: يخفي شريط المتصفح وتبقى الصفحة وحدها.
  يعتمد على Fullscreen API للعنصر الجذر، فيبقى ملء الشاشة أثناء التنقل بين الصفحات (التطبيق صفحة واحدة).
  - لا يظهر حيث لا يدعم المتصفح ذلك (مثل Safari على iPhone)، ولا يُرسم على الخادم فلا يحدث اختلاف إماهة.
  - Esc يخرج كالمعتاد، والزر يتبع الحالة الفعلية عبر حدث fullscreenchange.
*/

function subscribe(cb: () => void) {
  document.addEventListener("fullscreenchange", cb);
  return () => document.removeEventListener("fullscreenchange", cb);
}

const isFull = () => !!document.fullscreenElement;
const supported = () => !!document.fullscreenEnabled;

export function toggleFullscreen() {
  if (document.fullscreenElement) return document.exitFullscreen().catch(() => {});
  return document.documentElement.requestFullscreen({ navigationUI: "hide" }).catch(() => {});
}

export default function FullscreenToggle({ className = "", withLabel = false }: { className?: string; withLabel?: boolean }) {
  const { pick } = useLang();
  const full = useSyncExternalStore(subscribe, isFull, () => false);
  const canUse = useSyncExternalStore(subscribe, supported, () => false);
  if (!canUse) return null;

  const label = full ? pick("الخروج من ملء الشاشة", "Exit full screen") : pick("ملء الشاشة", "Full screen");
  const Icon = full ? Minimize : Maximize;
  return (
    <button type="button" onClick={toggleFullscreen} aria-pressed={full} aria-label={withLabel ? undefined : label} title={label} className={className}>
      <Icon className="size-[18px] shrink-0" aria-hidden />
      {withLabel && <span>{label}</span>}
    </button>
  );
}
