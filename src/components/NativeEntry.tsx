"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useHydrated, useStore } from "@/context/StoreContext";
import { HOME } from "@/data/nav";
import { isNativeApp } from "@/lib/native";

/** داخل تطبيق iOS تفتح المنصة مباشرة (الدخول أو الرئيسية) بدل الصفحة التعريفية التسويقية. على الويب لا يفعل شيئاً. */
export default function NativeEntry() {
  const router = useRouter();
  const hydrated = useHydrated();
  const { session } = useStore();
  useEffect(() => {
    if (!hydrated || !isNativeApp()) return;
    router.replace(session.authenticated ? HOME[session.role] : "/login");
  }, [hydrated, session.authenticated, session.role, router]);
  return null;
}
