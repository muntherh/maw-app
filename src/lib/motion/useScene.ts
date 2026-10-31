"use client";

import { useEffect, useRef, type RefObject } from "react";
import { safeDt } from "./math";

/*
  محرك المشاهد: يربط «مشهداً» رياضياً (كائن TypeScript عادي، بلا React) بعنصر canvas.
  - requestAnimationFrame يعمل فقط والعنصر ظاهر في الشاشة والتبويب نشط.
  - كثافة البكسل محدودة (2 على الكمبيوتر، 1.5 على الجوال) لتخفيف الحمل على المعالج الرسومي.
  - تقليل الحركة: إطار ثابت واحد مدروس بدل الحلقة، ويعاد رسمه عند تغيير الحجم.
  - لا تحديث لحالة React في أي إطار — الحركة كلها داخل المشهد، فلا إعادة رسم للمكونات.
*/

export interface Scene {
  resize(w: number, h: number, lite: boolean): void;
  update(dt: number, t: number): void;
  draw(ctx: CanvasRenderingContext2D, w: number, h: number): void;
  /** ينقل المشهد لحالة نهائية هادئة (لمن يفضل تقليل الحركة) */
  settle(): void;
  pointer?(x: number, y: number, inside: boolean): void;
  /** نقرة/لمسة — تعيد true إذا تفاعل المشهد معها */
  tap?(x: number, y: number): boolean;
  /** هل يوجد عنصر قابل للنقر تحت المؤشر (لتغيير شكل المؤشر) */
  hoverable?(x: number, y: number): boolean;
  dispose?(): void;
}

export function useScene<S extends Scene>(canvasRef: RefObject<HTMLCanvasElement | null>, create: () => S, pointerTarget?: RefObject<HTMLElement | null>) {
  const sceneRef = useRef<S | null>(null);
  const createRef = useRef(create);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const scene = createRef.current();
    sceneRef.current = scene;

    const mqLite = window.matchMedia("(max-width: 767px), (pointer: coarse)");
    const mqReduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let w = 0;
    let h = 0;
    let dpr = 1;
    let raf = 0;
    let last = 0;
    let t = 0;
    let running = false;
    let visible = false;

    const paint = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      scene.draw(ctx, w, h);
    };

    const loop = (now: number) => {
      const dt = safeDt(now - last);
      last = now;
      t += dt;
      scene.update(dt, t);
      paint();
      raf = requestAnimationFrame(loop);
    };

    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };

    const start = () => {
      if (running || mqReduce.matches || !visible || document.hidden || !w) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(loop);
    };

    const still = () => {
      scene.settle();
      paint();
    };

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return;
      w = r.width;
      h = r.height;
      dpr = Math.min(window.devicePixelRatio || 1, mqLite.matches ? 1.5 : 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      scene.resize(w, h, mqLite.matches);
      if (mqReduce.matches) still();
      else if (!running) paint();
      start();
    };

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const io = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        if (visible) start();
        else stop();
      },
      { rootMargin: "120px" },
    );
    io.observe(canvas);

    const onVisibility = () => (document.hidden ? stop() : start());
    document.addEventListener("visibilitychange", onVisibility);

    const onReduce = () => {
      if (mqReduce.matches) {
        stop();
        still();
      } else start();
    };
    mqReduce.addEventListener("change", onReduce);
    mqLite.addEventListener("change", resize);

    // المؤشر: إحداثيات محلية بالنسبة للـ canvas حتى لو كان الهدف قسماً أكبر
    const target = pointerTarget?.current ?? canvas;
    const local = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const p = local(e);
      scene.pointer?.(p.x, p.y, true);
      if (scene.hoverable) canvas.style.cursor = scene.hoverable(p.x, p.y) ? "pointer" : "";
    };
    const onLeave = () => scene.pointer?.(0, 0, false);
    const onClick = (e: MouseEvent) => {
      const r = canvas.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      if (x < 0 || y < 0 || x > r.width || y > r.height) return;
      if (scene.tap?.(x, y) && mqReduce.matches) still();
    };
    target.addEventListener("pointermove", onMove, { passive: true });
    target.addEventListener("pointerleave", onLeave);
    canvas.addEventListener("click", onClick);

    return () => {
      stop();
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      mqReduce.removeEventListener("change", onReduce);
      mqLite.removeEventListener("change", resize);
      target.removeEventListener("pointermove", onMove);
      target.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("click", onClick);
      scene.dispose?.();
      sceneRef.current = null;
    };
  }, [canvasRef, pointerTarget]);

  return sceneRef;
}
