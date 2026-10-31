import type { Category } from "@/lib/domain/types";
import { TAU, clamp, cubic, damp, easeInOutCubic, envelope, glowSprite, hexPath, lerp, rng, spring, type Vec } from "./math";
import type { Scene } from "./useScene";

/*
  «من n×m إلى n+m» — لماذا منصة واحدة؟
  بدون منصة: كل شركة تتواصل مع كل مزود ⇒ n·m علاقة (5×6 = 30 خطاً متشابكاً).
  مع مَورِد: كل طرف يتصل بالمنصة مرة واحدة ⇒ n+m (5+6 = 11 خطاً).

  كل علاقة (i,j) مسار من قطعتين بيزييه تلتقيان في نقطة M:
    M(m) = lerp(منتصف العلاقة المباشرة, المركز, m)
    واتجاه المماس عند M يتحول من اتجاه العلاقة المباشرة إلى محور التدفق.
  عند m = 1 لا يعتمد نصف المسار الأول إلا على الشركة، ولا الثاني إلا على المزود،
  فتنطبق الثلاثون علاقة على 11 خطاً فعلاً — التحول نفسه هو البرهان.
  m يتحرك بنابض مخمَّد خفيف التذبذب.
*/

type P = { u: number; link: number; speed: number };

const SUPPLIER_KINDS: Category[] = ["employees", "shipping", "storage", "employees", "storage", "shipping"];

export class TangleScene implements Scene {
  private w = 0;
  private h = 0;
  private lite = false;
  rtl = true;
  private biz: Vec[] = [];
  private sup: Vec[] = [];
  private hub: Vec = { x: 0, y: 0 };
  private axis: Vec = { x: 1, y: 0 };
  private bends: number[] = [];
  private m = { x: 0, v: 0 };
  private target = 0;
  private particles: P[] = [];
  private random = rng(42);
  private sprite: HTMLCanvasElement | null = null;
  private tmp: Vec = { x: 0, y: 0 };
  private seg: [Vec, Vec, Vec, Vec][] = [];
  private hubEl: HTMLElement | null = null;
  private appear = 0;

  constructor(readonly nBiz = 5, readonly nSup = 6) {
    const r = rng(9);
    for (let i = 0; i < nBiz * nSup; i++) this.bends.push((r() - 0.5) * 0.55);
    for (let i = 0; i < 4; i++) this.seg.push([{ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 0 }]);
  }

  /** عنصر DOM للرمز في المركز — يُحدَّث شفافيته وحجمه مباشرة (بدون إعادة رسم React) */
  attachHub(el: HTMLElement | null) {
    this.hubEl = el;
  }

  /** اتجاه اللغة: الشركات في جهة البداية — يعيد التخطيط إن كان المشهد مرسوماً */
  setDirection(rtl: boolean) {
    if (rtl === this.rtl) return;
    this.rtl = rtl;
    if (this.w) this.resize(this.w, this.h, this.lite);
  }

  setConnected(on: boolean) {
    this.target = on ? 1 : 0;
  }

  resize(w: number, h: number, lite: boolean) {
    this.w = w;
    this.h = h;
    this.lite = lite;
    this.sprite ??= glowSprite("78,158,152");
    const horizontal = w > h * 1.05;
    const pad = horizontal ? Math.max(40, w * 0.08) : Math.max(34, h * 0.1);
    this.hub = { x: w / 2, y: h / 2 };
    this.biz = [];
    this.sup = [];
    const place = (n: number, i: number, a: number, b: number) => lerp(a, b, n === 1 ? 0.5 : i / (n - 1));
    if (horizontal) {
      const bx = this.rtl ? w - pad : pad;
      const sx = this.rtl ? pad : w - pad;
      for (let i = 0; i < this.nBiz; i++) this.biz.push({ x: bx, y: place(this.nBiz, i, h * 0.16, h * 0.84) });
      for (let j = 0; j < this.nSup; j++) this.sup.push({ x: sx, y: place(this.nSup, j, h * 0.1, h * 0.9) });
      this.axis = { x: this.rtl ? -1 : 1, y: 0 };
    } else {
      for (let i = 0; i < this.nBiz; i++) this.biz.push({ x: place(this.nBiz, i, w * 0.12, w * 0.88), y: pad });
      for (let j = 0; j < this.nSup; j++) this.sup.push({ x: place(this.nSup, j, w * 0.08, w * 0.92), y: h - pad });
      this.axis = { x: 0, y: 1 };
    }
    if (!this.particles.length) {
      const n = lite ? 10 : 16;
      for (let k = 0; k < n; k++) this.particles.push({ u: this.random(), link: Math.floor(this.random() * this.nBiz * this.nSup), speed: 0.28 + this.random() * 0.2 });
    }
  }

  /** يبني قطعتي المسار للعلاقة (i,j) عند قيمة التحول m */
  private build(i: number, j: number, m: number) {
    const B = this.biz[i];
    const S = this.sup[j];
    const H = this.hub;
    const e = easeInOutCubic(clamp(m));
    const dx = S.x - B.x;
    const dy = S.y - B.y;
    const len = Math.hypot(dx, dy) || 1;
    const bend = this.bends[i * this.nSup + j] * (1 - e);
    const mid = { x: B.x + dx / 2 - dy * bend, y: B.y + dy / 2 + dx * bend };
    const M = { x: lerp(mid.x, H.x, e), y: lerp(mid.y, H.y, e) };
    let tx = lerp(dx / len, this.axis.x, e);
    let ty = lerp(dy / len, this.axis.y, e);
    const tl = Math.hypot(tx, ty) || 1;
    tx /= tl;
    ty /= tl;
    const l1 = lerp(len / 2, Math.hypot(H.x - B.x, H.y - B.y), e);
    const l2 = lerp(len / 2, Math.hypot(S.x - H.x, S.y - H.y), e);
    const a = this.seg[0];
    a[0].x = B.x;
    a[0].y = B.y;
    a[1].x = B.x + this.axis.x * l1 * 0.45;
    a[1].y = B.y + this.axis.y * l1 * 0.45;
    a[2].x = M.x - tx * l1 * 0.4;
    a[2].y = M.y - ty * l1 * 0.4;
    a[3].x = M.x;
    a[3].y = M.y;
    const b = this.seg[1];
    b[0].x = M.x;
    b[0].y = M.y;
    b[1].x = M.x + tx * l2 * 0.4;
    b[1].y = M.y + ty * l2 * 0.4;
    b[2].x = S.x - this.axis.x * l2 * 0.45;
    b[2].y = S.y - this.axis.y * l2 * 0.45;
    b[3].x = S.x;
    b[3].y = S.y;
  }

  update(dt: number) {
    spring(this.m, this.target, 16, 6.2, dt);
    this.appear = damp(this.appear, 1, 3, dt);
    for (const p of this.particles) {
      p.u += p.speed * dt * (0.8 + this.m.x * 0.5);
      if (p.u >= 1) {
        p.u = 0;
        p.link = Math.floor(this.random() * this.nBiz * this.nSup);
      }
    }
    if (this.hubEl) {
      const k = clamp(this.m.x);
      this.hubEl.style.opacity = String(k);
      this.hubEl.style.transform = `translate(-50%,-50%) scale(${0.6 + 0.4 * k})`;
    }
  }

  settle() {
    this.m.x = this.target;
    this.m.v = 0;
    this.appear = 1;
    this.update(0);
  }

  draw(ctx: CanvasRenderingContext2D) {
    const m = clamp(this.m.x, -0.1, 1.1);
    const a = this.appear;
    // كل العلاقات: خطوط كحلية خفيفة — تتراكب عند الاندماج فتبدو الخطوط الأحد عشر أوضح
    ctx.lineWidth = 1.1;
    ctx.strokeStyle = `rgba(14,42,87,${(0.13 * a).toFixed(3)})`;
    ctx.beginPath();
    for (let i = 0; i < this.nBiz; i++)
      for (let j = 0; j < this.nSup; j++) {
        this.build(i, j, m);
        for (const s of [this.seg[0], this.seg[1]]) {
          ctx.moveTo(s[0].x, s[0].y);
          ctx.bezierCurveTo(s[1].x, s[1].y, s[2].x, s[2].y, s[3].x, s[3].y);
        }
      }
    ctx.stroke();

    // جسيمات تتدفق من المزود إلى الشركة
    if (this.sprite)
      for (const p of this.particles) {
        const i = Math.floor(p.link / this.nSup);
        const j = p.link % this.nSup;
        this.build(i, j, m);
        const u = 1 - p.u;
        const s = u < 0.5 ? this.seg[0] : this.seg[1];
        cubic(s[0], s[1], s[2], s[3], u < 0.5 ? u * 2 : u * 2 - 1, this.tmp);
        ctx.globalAlpha = envelope(p.u, 0.12, 0.12) * a;
        ctx.drawImage(this.sprite, this.tmp.x - 8, this.tmp.y - 8, 16, 16);
      }
    ctx.globalAlpha = 1;

    // المركز (حلقة سداسية تظهر مع الاندماج)
    const k = clamp(m);
    if (k > 0.02) {
      ctx.strokeStyle = `rgba(78,158,152,${(0.6 * k).toFixed(3)})`;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      hexPath(ctx, this.hub.x, this.hub.y, (this.lite ? 30 : 38) * (0.7 + 0.3 * k));
      ctx.stroke();
    }

    // العقد: الشركات سداسيات كحلية، والمزودون بأشكال فئاتهم بالأخضر المزرق
    const r = this.lite ? 5 : 6.5;
    for (const b of this.biz) {
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = `rgba(14,42,87,${(0.9 * a).toFixed(3)})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      hexPath(ctx, b.x, b.y, r * 1.35);
      ctx.fill();
      ctx.stroke();
    }
    this.sup.forEach((s, idx) => {
      const kind = SUPPLIER_KINDS[idx % SUPPLIER_KINDS.length];
      ctx.fillStyle = `rgba(47,125,119,${a.toFixed(3)})`;
      ctx.beginPath();
      if (kind === "employees") ctx.arc(s.x, s.y, r, 0, TAU);
      else if (kind === "shipping") {
        const d = r * 1.3;
        ctx.moveTo(s.x, s.y - d);
        ctx.lineTo(s.x + d, s.y);
        ctx.lineTo(s.x, s.y + d);
        ctx.lineTo(s.x - d, s.y);
        ctx.closePath();
      } else ctx.rect(s.x - r * 0.95, s.y - r * 0.95, r * 1.9, r * 1.9);
      ctx.fill();
    });
  }
}
