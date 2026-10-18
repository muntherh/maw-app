"use client";

import { motion } from "framer-motion";
import { LOCKUP, MARK_BOX, MARK_PIECES, WORDMARK, WORD_BOX } from "@/components/logoPaths";
import { useLiteMotion } from "@/hooks/useLiteMotion";

/*
  شعار مَورِد متحرك — SVG بالكود من مسارات الشعار الحقيقي (logoPaths.ts).
  ١) القطع الخمس تدخل من خارج المركز وتلتف وتتشابك لتكوّن السداسي، والأخضر المزرق آخراً.
  ٢) الاسم ينكشف بمسحة من اليمين لليسار (اتجاه الكتابة العربية).
  ٣) على الكمبيوتر فقط: «تنفّس» خفيف متتابع للقطع. transform و opacity فقط.
*/

const EASE = [0.22, 1, 0.36, 1] as const;

export default function AnimatedLogo({ className = "", tone = "light" }: { className?: string; tone?: "light" | "dark" }) {
  const lite = useLiteMotion();
  const ink = tone === "light" ? "#FFFFFF" : "#0E2A57";
  return (
    <svg viewBox={`0 0 ${LOCKUP.w} ${LOCKUP.h}`} className={`block w-full ${className}`} role="img" aria-label="مَورِد — MAWRID 3PL Solutions">
      <defs>
        <clipPath id="mawrid-word-wipe">
          <motion.rect
            y={0}
            height={LOCKUP.h}
            initial={{ x: WORD_BOX.x + WORD_BOX.w, width: WORD_BOX.w + 40 }}
            animate={{ x: WORD_BOX.x - 20 }}
            transition={{ duration: 1.1, delay: 1.3, ease: EASE }}
          />
        </clipPath>
      </defs>

      <g transform={`translate(${MARK_BOX.x} ${MARK_BOX.y})`}>
        {MARK_PIECES.map((p, i) => {
          const dx = (p.cx - 0.5) * 2;
          const dy = (p.cy - 0.5) * 2;
          return (
            <motion.g
              key={i}
              style={{ transformBox: "fill-box", transformOrigin: "center" }}
              initial={{ opacity: 0, x: dx * 260, y: dy * 260, rotate: -30, scale: 0.8 }}
              animate={{ opacity: 1, x: 0, y: 0, rotate: 0, scale: 1 }}
              transition={{ duration: 1.1, delay: 0.2 + i * 0.15, ease: EASE }}
            >
              <motion.path
                d={p.d}
                fill={p.teal ? "#4E9E98" : ink}
                animate={lite ? { x: 0, y: 0 } : { x: [0, dx * 9, 0], y: [0, dy * 9, 0] }}
                transition={lite ? { duration: 0 } : { duration: 3.2, delay: 2.6 + i * 0.35, repeat: Infinity, repeatDelay: 1.6, ease: "easeInOut" }}
              />
            </motion.g>
          );
        })}
      </g>

      <g clipPath="url(#mawrid-word-wipe)">
        <path transform={`translate(${WORD_BOX.x} ${WORD_BOX.y})`} fill={ink} d={WORDMARK} />
      </g>
    </svg>
  );
}
