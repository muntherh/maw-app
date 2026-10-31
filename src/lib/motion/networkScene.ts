import type { Category } from "@/lib/domain/types";
import {
  HEX_NEIGHBORS,
  SQRT3,
  TAU,
  axialToPixel,
  clamp,
  cubic,
  damp,
  distToSegment,
  easeInOutCubic,
  easeOutBack,
  envelope,
  glowSprite,
  hexDistance,
  hexPath,
  hexSpiral,
  rng,
  smoothstep,
  spring,
  spring2,
  type Curve,
  type Vec,
} from "./math";
import type { Scene } from "./useScene";

/*
  «شبكة الموارد» — المشهد الرئيسي في الصفحة التعريفية.

  الفكرة: مَورِد في المركز (الرمز السداسي)، وحوله شبكة على نفس شبكة الشعار السداسية:
  ثلاثة قطاعات للموارد (موظفون ○، نقل ◇، تخزين □) تتخللها ثلاثة قطاعات للشركات (⬡).
  كل «طلب» نبضة تخرج من شركة ← تمر بالمركز ← تصل للمورد المناسب، فيرد المورد بتدفق جسيمات
  عائدة إلى الشركة عبر المركز (التخصيص). المنحنيات كلها تنحني بنفس الاتجاه فتدور الشبكة
  حول المركز مثل قطع الشعار المتشابكة.

  الرياضيات:
  - المواضع: نابض مخمَّد لكل عقدة  a = −k(x − target) − c·v  (c < 2√k ⇒ تذبذب عضوي خفيف).
  - الهدف = الموضع الأصلي + اختلاف منظر حسب العمق + جذب نحو المؤشر  (1 − d/R)².
  - المسارات: منحنيات بيزييه تكعيبية، والنبضات تتحرك عليها بتسارع easeInOutCubic.
  - كل شيء بالزمن (dt)، والعشوائية ببذرة ثابتة.
*/

type Kind = Category | "business";

type Node = {
  key: string;
  home: Vec;
  pos: Vec;
  vel: Vec;
  target: Vec;
  kind: Kind;
  depth: number;
  ring: number;
  delay: number;
  appear: number;
  glow: number;
  emph: number;
  ripple: number;
};

type Route = {
  biz: Node;
  res: Node;
  a: Curve;
  b: Curve;
  t: number;
  particles: number;
  hubHit: boolean;
  resHit: boolean;
  bizHit: boolean;
};

const REQ = 1.5; // زمن نبضة الطلب ذهاباً
const GAP = 0.15; // توقف المطابقة عند المورد
const FLOW = 1.45; // زمن عودة كل جسيم
const STAGGER = 0.085;
const FADE = 0.6;

const routeLife = (n: number) => REQ + GAP + (n - 1) * STAGGER + FLOW + FADE;

// قطاعات الشبكة حول المركز (زاوية 0° لليمين، باتجاه عقارب الساعة لأن y للأسفل)
const SECTORS: Kind[] = ["business", "storage", "business", "shipping", "business", "employees"];

const v = (): Vec => ({ x: 0, y: 0 });

function arcInto(c: Curve, a: Vec, b: Vec, bend: number) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const nx = -dy * bend;
  const ny = dx * bend;
  c[0].x = a.x;
  c[0].y = a.y;
  c[1].x = a.x + dx * 0.3 + nx;
  c[1].y = a.y + dy * 0.3 + ny;
  c[2].x = a.x + dx * 0.72 + nx * 0.55;
  c[2].y = a.y + dy * 0.72 + ny * 0.55;
  c[3].x = b.x;
  c[3].y = b.y;
}

export type NetworkConfig = { hubX: number; hubY: number; radius: number };

export class NetworkScene implements Scene {
  private w = 0;
  private h = 0;
  private lite = false;
  private cfg: NetworkConfig;
  private hub: Vec = v();
  private hubPulse = { x: 1, v: 0 };
  private cell = 25;
  private nodes: Node[] = [];
  private byKey = new Map<string, Node>();
  private edges: [Node, Node][] = [];
  private cells: Vec[] = [];
  private routes: Route[] = [];
  private bg: HTMLCanvasElement | null = null;
  private sprite: HTMLCanvasElement | null = null;
  private spriteWhite: HTMLCanvasElement | null = null;
  private time = 0;
  private spawnIn = 1.6;
  private focus: Category | null = null;
  private raw: Vec = v();
  private ptr = { pos: v(), vel: v() };
  private ptrIn = 0;
  private inside = false;
  private random = rng(7);
  private tmp = v();
  private tmp2 = v();

  constructor(cfg: NetworkConfig) {
    this.cfg = cfg;
  }

  configure(cfg: Partial<NetworkConfig>) {
    this.cfg = { ...this.cfg, ...cfg };
    if (this.w) this.layout(true);
  }

  setFocus(f: Category | null) {
    if (f === this.focus) return;
    this.focus = f;
    // تبديل الخدمة يطلق دفعة فورية من الطلبات نحوها
    if (f) {
      this.spawnIn = 0;
      for (let i = 0; i < (this.lite ? 1 : 2); i++) this.dispatch();
    }
  }

  resize(w: number, h: number, lite: boolean) {
    const first = !this.w;
    this.w = w;
    this.h = h;
    this.lite = lite;
    if (!this.sprite) {
      this.sprite = glowSprite("111,184,178");
      this.spriteWhite = glowSprite("214,236,234");
    }
    this.layout(!first);
  }

  /** يبني الشبكة من جديد. keep = إبقاء العقد ظاهرة (تغيير حجم) بدل إعادة الدخول */
  private layout(keep: boolean) {
    const { w, h, lite, cfg } = this;
    this.hub = { x: w * cfg.hubX, y: h * cfg.hubY };
    const R = Math.min(w * cfg.radius, h * 0.5 - 12, 470);
    const spacing = lite ? 34 : 44;
    this.cell = spacing / SQRT3;
    const rings = Math.max(3, Math.floor(R / spacing));
    const random = rng(1301);
    const prev = this.byKey;

    this.nodes = [];
    this.byKey = new Map();
    this.cells = [];
    for (const [q, r] of hexSpiral(rings + 2)) {
      const p = axialToPixel(q, r, this.cell);
      const home = { x: this.hub.x + p.x, y: this.hub.y + p.y };
      const ring = hexDistance(q, r);
      if (home.x > -spacing && home.x < w + spacing && home.y > -spacing && home.y < h + spacing && ring <= rings + 1) this.cells.push(home);
      if (ring < 2 || ring > rings) continue;
      if (home.x < 10 || home.x > w - 10 || home.y < 10 || home.y > h - 10) continue;
      const density = (lite ? 0.62 : 0.46) * (1 - smoothstep(rings * 0.55, rings + 0.5, ring)) + 0.1;
      if (random() > density) continue;
      const ang = (Math.atan2(p.y, p.x) + TAU + Math.PI / 6) % TAU;
      let kind = SECTORS[Math.floor(ang / (Math.PI / 3)) % 6];
      if (random() < 0.12) kind = "business";
      const key = `${q},${r}`;
      const old = keep ? prev.get(key) : undefined;
      const start = { x: this.hub.x + p.x * 0.18, y: this.hub.y + p.y * 0.18 };
      const node: Node = {
        key,
        home,
        pos: old ? { ...home } : start,
        vel: v(),
        target: { ...home },
        kind,
        depth: 0.35 + random() * 0.65,
        ring,
        delay: 0.25 + ring * 0.075 + random() * 0.18,
        appear: old ? 1 : 0,
        glow: 0,
        emph: 1,
        ripple: 0,
      };
      this.nodes.push(node);
      this.byKey.set(key, node);
    }

    this.edges = [];
    for (const n of this.nodes) {
      const [q, r] = n.key.split(",").map(Number);
      for (const [dq, dr] of HEX_NEIGHBORS.slice(0, 3)) {
        const m = this.byKey.get(`${q + dq},${r + dr}`);
        if (m) this.edges.push([n, m]);
      }
    }
    if (!keep) {
      this.routes = [];
      this.time = 0;
      this.spawnIn = 1.6;
    } else {
      this.routes = this.routes.filter((rt) => this.byKey.get(rt.biz.key) === rt.biz && this.byKey.get(rt.res.key) === rt.res);
    }
    this.paintBackground();
  }

  /** الخلايا السداسية الخلفية تُرسم مرة واحدة على canvas جانبي */
  private paintBackground() {
    const dpr = Math.min(window.devicePixelRatio || 1, this.lite ? 1.5 : 2);
    const bg = this.bg ?? document.createElement("canvas");
    bg.width = Math.round(this.w * dpr);
    bg.height = Math.round(this.h * dpr);
    const g = bg.getContext("2d")!;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, this.w, this.h);
    const reach = Math.min(this.w * this.cfg.radius, this.h * 0.5) + this.cell * 3;
    g.lineWidth = 1;
    for (const c of this.cells) {
      const d = Math.hypot(c.x - this.hub.x, c.y - this.hub.y);
      const a = 0.055 * (1 - smoothstep(reach * 0.45, reach, d));
      if (a < 0.004) continue;
      g.strokeStyle = `rgba(255,255,255,${a.toFixed(3)})`;
      g.beginPath();
      hexPath(g, c.x, c.y, this.cell * 0.96);
      g.stroke();
    }
    this.bg = bg;
  }

  pointer(x: number, y: number, inside: boolean) {
    this.inside = inside;
    if (inside) {
      if (this.ptrIn < 0.01) {
        this.ptr.pos.x = x;
        this.ptr.pos.y = y;
      }
      this.raw.x = x;
      this.raw.y = y;
    }
  }

  private nearest(x: number, y: number, max: number, filter: (n: Node) => boolean) {
    let best: Node | null = null;
    let bd = max;
    for (const n of this.nodes) {
      if (n.appear < 0.9 || !filter(n)) continue;
      const d = Math.hypot(n.pos.x - x, n.pos.y - y);
      if (d < bd) {
        bd = d;
        best = n;
      }
    }
    return best;
  }

  hoverable(x: number, y: number) {
    return Boolean(this.nearest(x, y, 26, () => true));
  }

  tap(x: number, y: number) {
    const reach = this.lite ? 56 : 34;
    const n = this.nearest(x, y, reach, () => true);
    if (!n) return false;
    if (n.kind === "business") this.dispatch(n);
    else this.dispatch(undefined, n);
    return true;
  }

  private pick<T>(list: T[]) {
    return list[Math.floor(this.random() * list.length)];
  }

  private dispatch(biz?: Node, res?: Node) {
    const ready = this.nodes.filter((n) => n.appear > 0.95);
    const busy = new Set(this.routes.flatMap((r) => [r.biz, r.res]));
    if (!biz) {
      const options = ready.filter((n) => n.kind === "business" && !busy.has(n));
      if (this.inside && this.random() < 0.45) biz = this.nearest(this.ptr.pos.x, this.ptr.pos.y, 220, (n) => n.kind === "business" && !busy.has(n)) ?? undefined;
      biz ??= this.pick(options);
    }
    if (!res) {
      const want = (n: Node) => n.kind !== "business" && (!this.focus || n.kind === this.focus);
      res = this.pick(ready.filter((n) => want(n) && !busy.has(n))) ?? this.pick(ready.filter(want));
    }
    if (!biz || !res) return;
    const max = this.lite ? 6 : 11;
    if (this.routes.length >= max) this.routes.shift();
    this.routes.push({
      biz,
      res,
      a: [v(), v(), v(), v()],
      b: [v(), v(), v(), v()],
      t: 0,
      particles: this.lite ? 4 : 7,
      hubHit: false,
      resHit: false,
      bizHit: false,
    });
  }

  update(dt: number, t: number) {
    this.time = t;
    // مؤشر ناعم: نابض يتبع الموضع الحقيقي بتأخير بسيط
    spring2(this.ptr.pos, this.ptr.vel, this.raw, 70, 15, dt);
    this.ptrIn = damp(this.ptrIn, this.inside && !this.lite ? 1 : 0, 4, dt);
    spring(this.hubPulse, 1, 140, 11, dt);

    const cx = this.w / 2;
    const cy = this.h / 2;
    const px = this.ptr.pos.x;
    const py = this.ptr.pos.y;
    const R = 170;
    for (const n of this.nodes) {
      const local = t - n.delay;
      n.appear = local <= 0 ? 0 : easeOutBack(clamp(local / 0.75), 1.4);
      let tx = n.home.x;
      let ty = n.home.y;
      if (local <= 0) {
        tx = this.hub.x + (n.home.x - this.hub.x) * 0.18;
        ty = this.hub.y + (n.home.y - this.hub.y) * 0.18;
      } else if (this.ptrIn > 0.001) {
        // اختلاف المنظر حسب العمق + جذب نحو المؤشر داخل نصف القطر R
        tx += ((px - cx) / this.w) * 26 * n.depth * this.ptrIn;
        ty += ((py - cy) / this.h) * 18 * n.depth * this.ptrIn;
        const dx = px - tx;
        const dy = py - ty;
        const d = Math.hypot(dx, dy);
        if (d < R && d > 0.001) {
          const pull = (1 - d / R) ** 2 * 20 * this.ptrIn;
          tx += (dx / d) * pull;
          ty += (dy / d) * pull;
        }
      }
      n.target.x = tx;
      n.target.y = ty;
      spring2(n.pos, n.vel, n.target, 34, 8.5, dt);
      n.glow = Math.max(0, n.glow - dt * 0.9);
      n.ripple = Math.max(0, n.ripple - dt / 0.8);
      const want = !this.focus || n.kind === "business" ? (n.kind === "business" && this.focus ? 0.85 : 1) : n.kind === this.focus ? 1.55 : 0.32;
      n.emph = damp(n.emph, want, 6, dt);
    }

    // المرسِل: طلبات جديدة على فترات (أسرع عند التركيز على خدمة)
    this.spawnIn -= dt;
    if (this.spawnIn <= 0 && t > 1.4) {
      this.dispatch();
      const base = this.lite ? 1.35 : 0.8;
      this.spawnIn = (this.focus ? base * 0.5 : base) * (0.7 + this.random() * 0.6);
    }

    for (const r of this.routes) {
      r.t += dt;
      const bend = 0.2;
      arcInto(r.a, r.biz.pos, this.hub, bend);
      arcInto(r.b, this.hub, r.res.pos, bend);
      if (!r.hubHit && r.t > REQ / 2) {
        r.hubHit = true;
        this.hubPulse.v += 0.9;
      }
      if (!r.resHit && r.t > REQ) {
        r.resHit = true;
        r.res.ripple = 1;
        r.res.glow = 1;
        r.res.vel.x += (r.res.pos.x - this.hub.x) * 0.25;
        r.res.vel.y += (r.res.pos.y - this.hub.y) * 0.25;
      }
      const flowEnd = REQ + GAP + (r.particles - 1) * STAGGER + FLOW;
      if (!r.bizHit && r.t > flowEnd) {
        r.bizHit = true;
        r.biz.ripple = 1;
        r.biz.glow = 1;
      }
    }
    this.routes = this.routes.filter((r) => r.t < routeLife(r.particles));
  }

  /** نقطة على المسار الكامل: u من 0 (الشركة) إلى 1 (المركز) إلى 2 (المورد) */
  private at(r: Route, u: number, out: Vec) {
    return u <= 1 ? cubic(r.a[0], r.a[1], r.a[2], r.a[3], clamp(u), out) : cubic(r.b[0], r.b[1], r.b[2], r.b[3], clamp(u - 1), out);
  }

  private strokeRange(ctx: CanvasRenderingContext2D, r: Route, u0: number, u1: number) {
    const steps = Math.max(2, Math.ceil((u1 - u0) * 18));
    for (let i = 0; i <= steps; i++) {
      this.at(r, u0 + ((u1 - u0) * i) / steps, this.tmp);
      if (i === 0) ctx.moveTo(this.tmp.x, this.tmp.y);
      else ctx.lineTo(this.tmp.x, this.tmp.y);
    }
  }

  settle() {
    // إطار ثابت مدروس لمن يفضل تقليل الحركة: الشبكة مكتملة ومسارات في منتصف التدفق
    this.time = 10;
    for (const n of this.nodes) {
      n.appear = 1;
      n.pos.x = n.home.x;
      n.pos.y = n.home.y;
      n.vel.x = n.vel.y = 0;
      n.glow = 0;
      n.ripple = 0;
      n.emph = !this.focus || n.kind === "business" ? 1 : n.kind === this.focus ? 1.55 : 0.32;
    }
    this.routes = [];
    const phases = [0.9, 2.3, 2.7, 3.1, 1.2];
    for (const ph of phases) {
      this.dispatch();
      const r = this.routes[this.routes.length - 1];
      if (!r) continue;
      r.t = ph;
      arcInto(r.a, r.biz.pos, this.hub, 0.2);
      arcInto(r.b, this.hub, r.res.pos, 0.2);
      if (ph > REQ) r.res.glow = 0.6;
    }
  }

  draw(ctx: CanvasRenderingContext2D, w: number, h: number) {
    if (this.bg) ctx.drawImage(this.bg, 0, 0, w, h);
    const px = this.ptr.pos.x;
    const py = this.ptr.pos.y;
    const pin = this.ptrIn;

    // ضوء المؤشر + خلايا سداسية تتوهج حوله
    if (pin > 0.02 && this.sprite) {
      ctx.globalAlpha = 0.09 * pin;
      ctx.drawImage(this.sprite, px - 220, py - 220, 440, 440);
      ctx.globalAlpha = 1;
      ctx.lineWidth = 1;
      for (const c of this.cells) {
        const d = Math.hypot(c.x - px, c.y - py);
        if (d > 150) continue;
        const a = 0.2 * (1 - d / 150) ** 1.6 * pin;
        ctx.strokeStyle = `rgba(111,184,178,${a.toFixed(3)})`;
        ctx.beginPath();
        hexPath(ctx, c.x, c.y, this.cell * 0.96);
        ctx.stroke();
      }
    }

    // الشبكة: خطوط رفيعة بين العقد المتجاورة، تقوى قرب المؤشر
    ctx.lineWidth = 1;
    for (const [a, b] of this.edges) {
      const ap = Math.min(a.appear, b.appear);
      if (ap < 0.02) continue;
      let alpha = 0.09 * ap * Math.min(a.emph, b.emph, 1);
      if (pin > 0.02) {
        const d = distToSegment(px, py, a.pos.x, a.pos.y, b.pos.x, b.pos.y);
        if (d < 150) alpha += 0.28 * (1 - d / 150) * pin;
      }
      ctx.strokeStyle = `rgba(214,236,234,${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(a.pos.x, a.pos.y);
      ctx.lineTo(b.pos.x, b.pos.y);
      ctx.stroke();
    }

    // المسارات والجسيمات (مزج إضافي للضوء)
    ctx.globalCompositeOperation = "lighter";
    for (const r of this.routes) this.drawRoute(ctx, r);
    ctx.globalCompositeOperation = "source-over";

    // المركز: حلقتان سداسيتان تنبضان مع مرور الطلبات (الرمز نفسه SVG فوق اللوحة)
    const hp = this.hubPulse.x;
    const hr = (this.lite ? 30 : 46) * hp;
    const intro = smoothstep(0.1, 0.9, this.time);
    ctx.lineWidth = 1.25;
    ctx.strokeStyle = `rgba(111,184,178,${(0.55 * intro).toFixed(3)})`;
    ctx.beginPath();
    hexPath(ctx, this.hub.x, this.hub.y, hr);
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.strokeStyle = `rgba(255,255,255,${(0.1 * intro).toFixed(3)})`;
    ctx.beginPath();
    hexPath(ctx, this.hub.x, this.hub.y, hr * 1.42, Math.PI / 6);
    ctx.stroke();

    for (const n of this.nodes) this.drawNode(ctx, n);
  }

  private drawRoute(ctx: CanvasRenderingContext2D, r: Route) {
    const life = routeLife(r.particles);
    const fade = 1 - smoothstep(life - FADE, life, r.t);

    // ١) نبضة الطلب: شركة ← مركز ← مورد، بذيل متلاشٍ
    if (r.t < REQ + 0.4) {
      const k = clamp(r.t / REQ);
      const u = k < 0.5 ? easeInOutCubic(k * 2) : 1 + easeInOutCubic((k - 0.5) * 2);
      const tail = Math.max(0, u - 0.45);
      const a = 0.55 * (1 - smoothstep(REQ, REQ + 0.4, r.t));
      ctx.strokeStyle = `rgba(214,236,234,${a.toFixed(3)})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      this.strokeRange(ctx, r, tail, u);
      ctx.stroke();
      if (r.t < REQ) {
        this.at(r, u, this.tmp);
        if (this.spriteWhite) ctx.drawImage(this.spriteWhite, this.tmp.x - 11, this.tmp.y - 11, 22, 22);
      }
    }

    // ٢) التخصيص: المسار كاملاً خافتاً + جسيمات عائدة من المورد إلى الشركة
    const flowStart = REQ + GAP;
    if (r.t > flowStart - 0.2) {
      const a = 0.16 * smoothstep(flowStart - 0.2, flowStart + 0.3, r.t) * fade;
      ctx.strokeStyle = `rgba(111,184,178,${a.toFixed(3)})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      this.strokeRange(ctx, r, 0, 2);
      ctx.stroke();
      for (let i = 0; i < r.particles; i++) {
        const local = (r.t - flowStart - i * STAGGER) / FLOW;
        if (local <= 0 || local >= 1) continue;
        const u = 2 - 2 * easeInOutCubic(local);
        this.at(r, u, this.tmp);
        const env = envelope(local, 0.1, 0.15);
        if (this.sprite) {
          ctx.globalAlpha = 0.85 * env;
          ctx.drawImage(this.sprite, this.tmp.x - 9, this.tmp.y - 9, 18, 18);
          ctx.globalAlpha = 1;
        }
        // ذيل قصير خلف الجسيم
        this.at(r, Math.min(2, u + 0.06), this.tmp2);
        ctx.strokeStyle = `rgba(214,236,234,${(0.5 * env).toFixed(3)})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(this.tmp2.x, this.tmp2.y);
        ctx.lineTo(this.tmp.x, this.tmp.y);
        ctx.stroke();
      }
    }
  }

  private drawNode(ctx: CanvasRenderingContext2D, n: Node) {
    if (n.appear < 0.01) return;
    const base = this.lite ? 2.5 : 3;
    const s = base * (0.78 + 0.34 * n.depth) * n.appear * (0.75 + 0.25 * Math.min(n.emph, 1.6));
    const alpha = clamp((0.32 + 0.5 * n.depth) * Math.min(1, n.emph) * Math.min(1, n.appear) + n.glow * 0.5);
    const { x, y } = n.pos;

    const focused = this.focus && n.kind === this.focus;
    if ((n.glow > 0.02 || focused) && this.sprite) {
      const g = 30 * (0.55 + n.glow * 0.7);
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = clamp(n.glow * 0.75 + (focused ? 0.28 * (n.emph - 1) : 0));
      ctx.drawImage(this.sprite, x - g / 2, y - g / 2, g, g);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
    }

    if (n.ripple > 0) {
      const k = 1 - n.ripple;
      ctx.strokeStyle = `rgba(157,208,203,${(n.ripple * 0.65).toFixed(3)})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      hexPath(ctx, x, y, 4 + k * 20);
      ctx.stroke();
    }

    const res = n.glow > 0.05 || focused ? "195,227,224" : "157,208,203";
    if (n.kind === "business") {
      ctx.strokeStyle = `rgba(255,255,255,${(alpha * 0.85).toFixed(3)})`;
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      hexPath(ctx, x, y, s * 1.75);
      ctx.stroke();
      ctx.fillStyle = `rgba(255,255,255,${(alpha * 0.7).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(x, y, s * 0.42, 0, TAU);
      ctx.fill();
      return;
    }
    ctx.fillStyle = `rgba(${res},${alpha.toFixed(3)})`;
    ctx.beginPath();
    if (n.kind === "employees") ctx.arc(x, y, s, 0, TAU);
    else if (n.kind === "shipping") {
      const d = s * 1.35;
      ctx.moveTo(x, y - d);
      ctx.lineTo(x + d, y);
      ctx.lineTo(x, y + d);
      ctx.lineTo(x - d, y);
      ctx.closePath();
    } else {
      const d = s * 0.95;
      ctx.rect(x - d, y - d, d * 2, d * 2);
    }
    ctx.fill();
  }

  dispose() {
    this.routes = [];
    this.nodes = [];
    this.bg = null;
  }
}
