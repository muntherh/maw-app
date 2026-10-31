import { SQRT3, clamp, damp, easeOutCubic, glowSprite, hexPath, hexVertices, lerp, rng, smoothstep, spring2, type Vec } from "./math";
import type { Scene } from "./useScene";

/*
  «التقاء» — الخاتمة البصرية للصفحة.
  نفس عقد الشبكة في البداية مبعثرة، ثم تتجمع على شكل سداسي بداخله ثلاثة أضلاع (مكعب متساوي القياس:
  الصندوق/الشحنة، ونفس هندسة الشعار). كل جسيم يملك موضعاً على المسار s ∈ [0, L]؛
  يرسم الشكل نفسه بالترتيب (تأخير يتناسب مع s)، ثم تتدفق الجسيمات على حوافه باستمرار.
  المؤشر يدفع الجسيمات بعيداً، والنابض يعيدها.  خارج الشكل: ستة موارد تغذي الرؤوس بنبضات.
*/

type Seg = { a: Vec; b: Vec; len: number; start: number; loop: boolean };
type Particle = { s: number; scatter: Vec; pos: Vec; vel: Vec; target: Vec; delay: number; size: number };

export class ConvergeScene implements Scene {
  private w = 0;
  private h = 0;
  private lite = false;
  private segs: Seg[] = [];
  private total = 0;
  private outline = 0;
  private parts: Particle[] = [];
  private center: Vec = { x: 0, y: 0 };
  private R = 100;
  private progress = 0;
  private t = 0;
  private raw: Vec = { x: -999, y: -999 };
  private inside = 0;
  private hovering = false;
  private sprite: HTMLCanvasElement | null = null;
  private sats: Vec[] = [];

  constructor(private readonly centerX = 0.5) {}

  resize(w: number, h: number, lite: boolean) {
    const firstTime = !this.w;
    this.w = w;
    this.h = h;
    this.lite = lite;
    this.sprite ??= glowSprite("111,184,178");
    this.center = { x: w * this.centerX, y: h / 2 };
    this.R = Math.min(w * 0.36, h * 0.36, 210);
    const V = hexVertices(this.center.x, this.center.y, this.R);
    // الإطار الخارجي (حلقة) + ثلاثة أضلاع داخلية من المركز إلى الرؤوس 1 و3 و5
    const raw: [Vec, Vec, boolean][] = [];
    for (let i = 0; i < 6; i++) raw.push([V[i], V[(i + 1) % 6], true]);
    for (const i of [1, 3, 5]) raw.push([this.center, V[i], false]);
    let acc = 0;
    this.segs = raw.map(([a, b, loop]) => {
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      const s = { a, b, len, start: acc, loop };
      acc += len;
      return s;
    });
    this.total = acc;
    this.outline = this.R * 6;
    this.sats = V.map((v) => ({ x: this.center.x + (v.x - this.center.x) * 1.55, y: this.center.y + (v.y - this.center.y) * 1.55 }));

    const n = lite ? 130 : 240;
    const random = rng(77);
    const old = this.parts;
    this.parts = Array.from({ length: n }, (_, i) => {
      const s = (i / n) * this.total;
      const scatter = { x: random() * w, y: random() * h };
      const prev = old[i];
      return {
        s,
        scatter,
        pos: prev && !firstTime ? prev.pos : { ...scatter },
        vel: { x: 0, y: 0 },
        target: { x: 0, y: 0 },
        delay: (s / this.total) * 0.55 + random() * 0.08,
        size: 0.8 + random() * 0.9,
      };
    });
  }

  pointer(x: number, y: number, inside: boolean) {
    this.hovering = inside;
    if (inside) {
      this.raw.x = x;
      this.raw.y = y;
    }
  }

  /** موضع على المسار الكلي: الإطار يدور كحلقة، والأضلاع الداخلية تتدفق من المركز للخارج */
  private pointAt(s: number, out: Vec) {
    const wrapped = ((s % this.total) + this.total) % this.total;
    let seg = this.segs[this.segs.length - 1];
    for (const g of this.segs)
      if (wrapped < g.start + g.len) {
        seg = g;
        break;
      }
    const k = clamp((wrapped - seg.start) / seg.len);
    out.x = lerp(seg.a.x, seg.b.x, k);
    out.y = lerp(seg.a.y, seg.b.y, k);
    return out;
  }

  update(dt: number, t: number) {
    this.t = t;
    this.progress = Math.min(1, this.progress + dt / 2.4);
    this.inside = damp(this.inside, this.hovering && !this.lite ? 1 : 0, 5, dt);
    const speed = this.lite ? 26 : 34;
    const tmp = { x: 0, y: 0 };
    for (const p of this.parts) {
      const local = easeOutCubic(smoothstep(p.delay, p.delay + 0.45, this.progress));
      if (local > 0.98) {
        // التدفق: الإطار حلقة متصلة، والأضلاع الداخلية تعود لبدايتها
        const seg = this.segs.find((g) => p.s >= g.start && p.s < g.start + g.len) ?? this.segs[0];
        p.s += speed * dt;
        if (!seg.loop && p.s >= seg.start + seg.len) p.s = seg.start;
        if (seg.loop && p.s >= this.outline) p.s -= this.outline;
      }
      this.pointAt(p.s, tmp);
      let tx = lerp(p.scatter.x, tmp.x, local);
      let ty = lerp(p.scatter.y, tmp.y, local);
      if (this.inside > 0.01) {
        const dx = tx - this.raw.x;
        const dy = ty - this.raw.y;
        const d = Math.hypot(dx, dy);
        const R = 90;
        if (d < R && d > 0.01) {
          const push = (1 - d / R) ** 2 * 34 * this.inside;
          tx += (dx / d) * push;
          ty += (dy / d) * push;
        }
      }
      p.target.x = tx;
      p.target.y = ty;
      spring2(p.pos, p.vel, p.target, 40, 9, dt);
    }
  }

  settle() {
    this.progress = 1;
    this.t = 6;
    const tmp = { x: 0, y: 0 };
    for (const p of this.parts) {
      this.pointAt(p.s, tmp);
      p.pos.x = tmp.x;
      p.pos.y = tmp.y;
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    const P = smoothstep(0.35, 1, this.progress);
    const c = this.center;

    // الهيكل الخافت للشكل
    ctx.lineWidth = 1;
    ctx.strokeStyle = `rgba(214,236,234,${(0.14 * P).toFixed(3)})`;
    ctx.beginPath();
    for (const g of this.segs) {
      ctx.moveTo(g.a.x, g.a.y);
      ctx.lineTo(g.b.x, g.b.y);
    }
    ctx.stroke();
    ctx.strokeStyle = `rgba(111,184,178,${(0.18 * P).toFixed(3)})`;
    ctx.beginPath();
    hexPath(ctx, c.x, c.y, this.R * 1.22, Math.PI / 6);
    ctx.stroke();

    // الموارد الخارجية ونبضاتها نحو الرؤوس
    const V = hexVertices(c.x, c.y, this.R);
    this.sats.forEach((s, i) => {
      ctx.strokeStyle = `rgba(214,236,234,${(0.12 * P).toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(V[i].x, V[i].y);
      ctx.stroke();
      ctx.fillStyle = `rgba(157,208,203,${(0.75 * P).toFixed(3)})`;
      ctx.beginPath();
      if (i % 3 === 0) ctx.arc(s.x, s.y, 3, 0, Math.PI * 2);
      else if (i % 3 === 1) {
        ctx.moveTo(s.x, s.y - 4);
        ctx.lineTo(s.x + 4, s.y);
        ctx.lineTo(s.x, s.y + 4);
        ctx.lineTo(s.x - 4, s.y);
        ctx.closePath();
      } else ctx.rect(s.x - 3, s.y - 3, 6, 6);
      ctx.fill();
      const k = ((this.t * 0.45 + i / 6) % 1 + 1) % 1;
      if (P > 0.5 && this.sprite) {
        ctx.globalAlpha = Math.sin(k * Math.PI) * P;
        ctx.drawImage(this.sprite, lerp(s.x, V[i].x, k) - 8, lerp(s.y, V[i].y, k) - 8, 16, 16);
        ctx.globalAlpha = 1;
      }
    });

    // الجسيمات
    ctx.fillStyle = "rgba(214,236,234,0.9)";
    ctx.beginPath();
    for (const p of this.parts) {
      ctx.moveTo(p.pos.x + p.size, p.pos.y);
      ctx.arc(p.pos.x, p.pos.y, p.size, 0, Math.PI * 2);
    }
    ctx.fill();

    // نقطة المركز
    ctx.fillStyle = `rgba(78,158,152,${P.toFixed(3)})`;
    ctx.beginPath();
    hexPath(ctx, c.x, c.y, 5 + (SQRT3 - 1) * Math.sin(this.t * 2) * P);
    ctx.fill();
  }
}
