"use client";

import { motion } from "framer-motion";
import Image from "next/image";
import { useLiteMotion } from "@/hooks/useLiteMotion";

/*
  شعار مَورِد متحرك من الشعار الحقيقي نفسه: الرمز مقسوم إلى قطعه الخمس كما هي
  (public/brand/anim — تُركَّب فوق بعض فتطابق الشعار الأصلي بكسلاً بكسل).
  القطع تدخل من خارج المركز وتتشابك لتكوّن السداسي، ثم يظهر الاسم.
  بعدها على الكمبيوتر فقط: «تنفّس» هادئ متتابع للقطع. transform و opacity فقط.
*/

// مواقع الطبقات داخل الشعار الأفقي (1215×475) — من حدود كل طبقة في الملف الأصلي
const CANVAS = { w: 1215, h: 475 };
const MARK = { x: 745, y: 3, w: 467, h: 470 };
const WORD = { x: 4, y: 36, w: 712, h: 420 };

// مركز كل قطعة نسبةً لصندوق الرمز — يحدد اتجاه دخولها (من المركز للخارج)
const PIECES = [
  { src: "/brand/anim/piece-2.png", cx: 0.314, cy: 0.349 },
  { src: "/brand/anim/piece-3.png", cx: 0.146, cy: 0.649 },
  { src: "/brand/anim/piece-5.png", cx: 0.499, cy: 0.799 },
  { src: "/brand/anim/piece-4.png", cx: 0.851, cy: 0.677 },
  { src: "/brand/anim/piece-1.png", cx: 0.692, cy: 0.259 }, // الأخضر المزرق آخراً
];

const pct = (v: number, of: number) => `${(v / of) * 100}%`;
const EASE = [0.22, 1, 0.36, 1] as const;

export default function AnimatedLogo({ className = "" }: { className?: string }) {
  const lite = useLiteMotion();
  return (
    <div className={`relative w-full ${className}`} style={{ aspectRatio: `${CANVAS.w} / ${CANVAS.h}` }} role="img" aria-label="مَورِد — MAWRID 3PL Solutions">
      <div className="absolute" style={{ left: pct(MARK.x, CANVAS.w), top: pct(MARK.y, CANVAS.h), width: pct(MARK.w, CANVAS.w), height: pct(MARK.h, CANVAS.h) }}>
        {PIECES.map((p, i) => {
          const dx = (p.cx - 0.5) * 2; // -1..1
          const dy = (p.cy - 0.5) * 2;
          return (
            <motion.div
              key={p.src}
              className="absolute inset-0"
              initial={{ opacity: 0, x: `${dx * 55}%`, y: `${dy * 55}%`, rotate: -28, scale: 0.85 }}
              animate={{ opacity: 1, x: "0%", y: "0%", rotate: 0, scale: 1 }}
              transition={{ duration: 1.1, delay: 0.25 + i * 0.16, ease: EASE }}
            >
              <motion.div
                className="absolute inset-0"
                animate={lite ? { x: 0, y: 0 } : { x: [0, dx * 5, 0], y: [0, dy * 5, 0] }}
                transition={lite ? { duration: 0 } : { duration: 3.2, delay: 2.4 + i * 0.35, repeat: Infinity, repeatDelay: 1.4, ease: "easeInOut" }}
              >
                <Image src={p.src} alt="" fill sizes="(max-width: 768px) 40vw, 180px" className="object-contain" priority />
              </motion.div>
            </motion.div>
          );
        })}
      </div>
      <motion.div
        className="absolute"
        style={{ left: pct(WORD.x, CANVAS.w), top: pct(WORD.y, CANVAS.h), width: pct(WORD.w, CANVAS.w), height: pct(WORD.h, CANVAS.h) }}
        initial={{ opacity: 0, x: 24 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.9, delay: 1.25, ease: EASE }}
      >
        <Image src="/brand/anim/wordmark.png" alt="" fill sizes="(max-width: 768px) 55vw, 260px" className="object-contain" priority />
      </motion.div>
    </div>
  );
}
