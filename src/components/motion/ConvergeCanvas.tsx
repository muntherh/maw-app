"use client";

import { useRef } from "react";
import { ConvergeScene } from "@/lib/motion/convergeScene";
import { useScene } from "@/lib/motion/useScene";

/** خاتمة الصفحة: الجسيمات تلتقي في السداسي وتتدفق على حوافه */
export default function ConvergeCanvas({ label }: { label: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useScene(canvas, () => new ConvergeScene(0.5));
  return <canvas ref={canvas} className="absolute inset-0 size-full" role="img" aria-label={label} />;
}
