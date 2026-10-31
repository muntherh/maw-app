/*
  رياضيات نظام الحركة في مَورِد — دوال صغيرة نقية بدون اعتماديات.
  كل شيء يعتمد على الزمن (dt بالثواني) لا على عدد الإطارات، فتبقى السرعة واحدة على 60Hz و120Hz.
*/

export type Vec = { x: number; y: number };

export const TAU = Math.PI * 2;
export const SQRT3 = Math.sqrt(3);

export const clamp = (v: number, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const invLerp = (a: number, b: number, v: number) => clamp((v - a) / (b - a));
export const smoothstep = (a: number, b: number, v: number) => {
  const t = invLerp(a, b, v);
  return t * t * (3 - 2 * t);
};

/* ——— منحنيات التسارع ——— */
export const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;
export const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
export const easeOutExpo = (t: number) => (t >= 1 ? 1 : 1 - 2 ** (-10 * t));
/** ارتداد خفيف عند الوصول: s يتحكم في مقدار التجاوز */
export const easeOutBack = (t: number, s = 1.70158) => 1 + (s + 1) * (t - 1) ** 3 + s * (t - 1) ** 2;
/** نافذة دخول/خروج ناعمة لعمر جسيم أو مسار: 0 ← 1 ← 0 */
export const envelope = (t: number, fadeIn = 0.15, fadeOut = 0.25) => Math.min(smoothstep(0, fadeIn, t), 1 - smoothstep(1 - fadeOut, 1, t));

/**
 * تخميد أُسّي مستقل عن معدل الإطارات: يقترب من الهدف بنفس السرعة مهما كان dt.
 * lambda أكبر = استجابة أسرع.  x ← lerp(x, target, 1 − e^(−λ·dt))
 */
export const damp = (x: number, target: number, lambda: number, dt: number) => lerp(x, target, 1 - Math.exp(-lambda * dt));

/**
 * خطوة نابض مخمَّد (Euler شبه الضمني — ثابت عددياً):
 *   a = −k(x − target) − c·v ،  v += a·dt ،  x += v·dt
 * c < 2√k ⇒ تذبذب خفيف قبل الاستقرار (إحساس عضوي)، c = 2√k ⇒ تخميد حرج بلا تجاوز.
 */
export function spring(p: { x: number; v: number }, target: number, k: number, c: number, dt: number) {
  const a = -k * (p.x - target) - c * p.v;
  p.v += a * dt;
  p.x += p.v * dt;
}

/** نابض ثنائي الأبعاد على متجه موضع وسرعة */
export function spring2(pos: Vec, vel: Vec, target: Vec, k: number, c: number, dt: number) {
  const ax = -k * (pos.x - target.x) - c * vel.x;
  const ay = -k * (pos.y - target.y) - c * vel.y;
  vel.x += ax * dt;
  vel.y += ay * dt;
  pos.x += vel.x * dt;
  pos.y += vel.y * dt;
}

/** dt محدود: بعد تبديل التبويب لا تقفز الحركة قفزة كبيرة */
export const safeDt = (ms: number) => clamp(ms / 1000, 0, 1 / 24);

/* ——— منحنيات بيزييه ——— */

/**
 * بيزييه تكعيبي:
 *   B(t) = (1−t)³P0 + 3(1−t)²t·P1 + 3(1−t)t²·P2 + t³P3
 * يكتب النتيجة في out لتجنب إنشاء كائنات في كل إطار.
 */
export function cubic(p0: Vec, p1: Vec, p2: Vec, p3: Vec, t: number, out: Vec) {
  const u = 1 - t;
  const a = u * u * u;
  const b = 3 * u * u * t;
  const c = 3 * u * t * t;
  const d = t * t * t;
  out.x = a * p0.x + b * p1.x + c * p2.x + d * p3.x;
  out.y = a * p0.y + b * p1.y + c * p2.y + d * p3.y;
  return out;
}

export type Curve = [Vec, Vec, Vec, Vec];

/**
 * منحنى بين نقطتين ينحني جانبياً بنسبة bend من طوله (عمودياً على الاتجاه).
 * نفس إشارة الانحناء لكل المسارات تعطي دوراناً موحداً حول المركز — مثل قطع الشعار المتشابكة.
 */
export function arc(a: Vec, b: Vec, bend: number): Curve {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const nx = -dy * bend;
  const ny = dx * bend;
  return [a, { x: a.x + dx * 0.3 + nx, y: a.y + dy * 0.3 + ny }, { x: a.x + dx * 0.72 + nx * 0.55, y: a.y + dy * 0.72 + ny * 0.55 }, b];
}

/** يرسم المنحنى (أو جزءاً منه [t0,t1]) كخط متعدد الأجزاء */
export function strokeCurve(ctx: CanvasRenderingContext2D, c: Curve, t0 = 0, t1 = 1, steps = 22) {
  const p = { x: 0, y: 0 };
  cubic(c[0], c[1], c[2], c[3], t0, p);
  ctx.moveTo(p.x, p.y);
  const n = Math.max(2, Math.ceil(steps * (t1 - t0)));
  for (let i = 1; i <= n; i++) {
    cubic(c[0], c[1], c[2], c[3], t0 + ((t1 - t0) * i) / n, p);
    ctx.lineTo(p.x, p.y);
  }
}

/* ——— عشوائية مضبوطة ——— */

/** مولد عشوائي ببذرة ثابتة (mulberry32): نفس الشبكة في كل زيارة ونفس الشكل على الخادم والعميل */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ——— هندسة السداسي (رأس للأعلى، مثل الشعار) ——— */

/** إحداثيات محورية (q, r) ← بكسل. size = نصف قطر الخلية، والمسافة بين مركزين متجاورين = size·√3 */
export function axialToPixel(q: number, r: number, size: number): Vec {
  return { x: size * SQRT3 * (q + r / 2), y: size * 1.5 * r };
}

/** المسافة على الشبكة السداسية (عدد الحلقات من المركز) */
export const hexDistance = (q: number, r: number) => (Math.abs(q) + Math.abs(r) + Math.abs(q + r)) / 2;

export const HEX_NEIGHBORS: [number, number][] = [
  [1, 0],
  [1, -1],
  [0, -1],
  [-1, 0],
  [-1, 1],
  [0, 1],
];

/** كل الخلايا حتى نصف قطر N حلقة */
export function hexSpiral(n: number) {
  const out: [number, number][] = [];
  for (let q = -n; q <= n; q++) for (let r = Math.max(-n, -q - n); r <= Math.min(n, -q + n); r++) out.push([q, r]);
  return out;
}

/** رسم سداسي (رأس للأعلى) */
export function hexPath(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number, rotation = 0) {
  for (let i = 0; i < 6; i++) {
    const a = rotation - Math.PI / 2 + (i * Math.PI) / 3;
    const x = cx + radius * Math.cos(a);
    const y = cy + radius * Math.sin(a);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

/** رؤوس السداسي كمتجهات */
export function hexVertices(cx: number, cy: number, radius: number): Vec[] {
  return Array.from({ length: 6 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 3;
    return { x: cx + radius * Math.cos(a), y: cy + radius * Math.sin(a) };
  });
}

/** المسافة من نقطة إلى قطعة مستقيمة */
export function distToSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number) {
  const dx = bx - ax;
  const dy = by - ay;
  const len = dx * dx + dy * dy || 1;
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / len);
  const x = ax + t * dx - px;
  const y = ay + t * dy - py;
  return Math.sqrt(x * x + y * y);
}

/** صورة ضوء دائرية مرسومة مسبقاً — رسمها بـ drawImage أسرع بكثير من إنشاء تدرج في كل إطار */
export function glowSprite(rgb: string, size = 64) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, `rgba(${rgb},1)`);
  grad.addColorStop(0.25, `rgba(${rgb},0.45)`);
  grad.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return c;
}
