"use client";

import { useEffect, useRef } from "react";
import { Mark } from "@/components/brand";
import { useLang } from "@/context/LanguageContext";
import { TangleScene } from "@/lib/motion/tangleScene";
import { useScene } from "@/lib/motion/useScene";

/** رسم «n×m ← n+m». connected يحرّك التحول بنابض داخل المشهد (بدون إعادة رسم React في كل إطار). */
export default function TangleCanvas({ connected, label }: { connected: boolean; label: string }) {
  const { isAr } = useLang();
  const canvas = useRef<HTMLCanvasElement>(null);
  const hub = useRef<HTMLDivElement>(null);
  const scene = useScene(canvas, () => new TangleScene(5, 6));

  useEffect(() => {
    scene.current?.attachHub(hub.current);
    scene.current?.setDirection(isAr);
  }, [scene, isAr]);

  useEffect(() => {
    scene.current?.setConnected(connected);
  }, [scene, connected]);

  return (
    <div className="relative size-full">
      <canvas ref={canvas} className="absolute inset-0 size-full" role="img" aria-label={label} />
      <div ref={hub} className="pointer-events-none absolute top-1/2 left-1/2 opacity-0" style={{ transform: "translate(-50%,-50%) scale(.6)" }}>
        <Mark size={44} />
      </div>
    </div>
  );
}
