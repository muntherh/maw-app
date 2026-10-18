"use client";

import { motion } from "framer-motion";
import type { ReactNode } from "react";

// ظهور تدريجي عند التمرير — transform و opacity فقط. تقليل الحركة يتولاه MotionConfig في الجذر
export default function Reveal({ children, delay = 0, className = "" }: { children: ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

export function Kicker({ children, light }: { children: ReactNode; light?: boolean }) {
  return (
    <div className={`inline-flex items-center gap-2 text-[13px] font-semibold ${light ? "text-teal-400" : "text-teal-600"}`}>
      <span className="h-px w-6 bg-current" />
      {children}
    </div>
  );
}
