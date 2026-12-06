"use client";

import { motion } from "framer-motion";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

const EASE = [0.16, 1, 0.3, 1] as const;

// انتقال الصفحات داخل المنصة (transform/opacity فقط) — الغلاف والأشرطة تبقى ثابتة:
// صفحات التفاصيل (/view و/request) تظهر كشاشة تُدفع فوق القائمة، والتبويبات بتلاشٍ سريع خفيف.
export default function Template({ children }: { children: ReactNode }) {
  const path = usePathname();
  const detail = path.endsWith("/view") || path.endsWith("/request");
  return (
    <motion.div
      initial={detail ? { opacity: 0, scale: 0.985, y: 14 } : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: detail ? 0.34 : 0.22, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}
