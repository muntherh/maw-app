"use client";

import { MotionConfig } from "framer-motion";
import type { ReactNode } from "react";
import Toaster, { ConfirmHost } from "@/components/ui/Toaster";

// reducedMotion="user": من فعّل تقليل الحركة في نظامه يرى الشفافية فقط بدون تحريك —
// وبنفس الخصائص على الخادم والعميل فلا يحدث اختلاف إماهة
export default function Providers({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      {children}
      <Toaster />
      <ConfirmHost />
    </MotionConfig>
  );
}
