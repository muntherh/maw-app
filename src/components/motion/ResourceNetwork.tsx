"use client";

import { useEffect, useRef, type RefObject } from "react";
import { AnimatedMark } from "@/components/brand";
import type { Category } from "@/lib/domain/types";
import { NetworkScene, type NetworkConfig } from "@/lib/motion/networkScene";
import { useScene } from "@/lib/motion/useScene";

/**
 * لوحة «شبكة الموارد». الرمز الحقيقي (SVG) يُوضع فوق مركز الشبكة بنفس النسب المئوية
 * التي يستخدمها المشهد، فيبقى حاداً ومطابقاً للهوية.
 * focus: الخدمة التي يستكشفها المستخدم الآن — تضيء قطاعها وتُوجّه الطلبات إليه.
 */
export default function ResourceNetwork({
  config,
  focus,
  pointerTarget,
  markSize = 64,
  className = "",
  label,
}: {
  config: NetworkConfig;
  focus: Category | null;
  pointerTarget?: RefObject<HTMLElement | null>;
  markSize?: number;
  className?: string;
  label: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const initial = useRef(config);
  const scene = useScene(canvas, () => new NetworkScene(initial.current), pointerTarget);

  useEffect(() => {
    scene.current?.configure(config);
  }, [scene, config]);

  useEffect(() => {
    scene.current?.setFocus(focus);
  }, [scene, focus]);

  return (
    <div className={`relative ${className}`}>
      <canvas ref={canvas} className="absolute inset-0 size-full" role="img" aria-label={label} />
      <div className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${config.hubX * 100}%`, top: `${config.hubY * 100}%` }}>
        <AnimatedMark size={markSize} />
      </div>
    </div>
  );
}
