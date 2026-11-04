import type { Category } from "@/lib/domain/types";
import { TAU, arc, clamp, cubic, damp, glowSprite, rng, smoothstep, strokeCurve, type Curve, type Vec } from "./math";
import type { Scene } from "./useScene";

/*
  «خريطة عُمان» — عُمان مرسومة بنقاط على شبكة سداسية (نفس شبكة الشعار)، فوقها مسارات بين المدن
  تتحرك عليها نبضات الطلبات.

  الرياضيات:
  - النقاط: شبكة سداسية (صفوف متناوبة بإزاحة نصف خطوة، والمسافة بين الصفوف = خطوة·√3/2)،
    ونُبقي فقط ما يقع داخل حدود عُمان (isPointInPath على مسار الحدود).
  - إضاءة النقطة = أساس + وميض بطيء بطور عشوائي + قرب من المدينة المختارة  e^(−(d/R)²)
    + موجة «سونار» تخرج من المدينة المختارة: حلقة نصف قطرها r(t) والنقطة تضيء بقدر  e^(−((d − r)/σ)²).
  - المسارات: منحنيات بيزييه تكعيبية (نفس arc في المشهد الرئيسي)، والنبضات تتحرك عليها بسرعة ثابتة
    نسبةً لطول المنحنى، فلا تبدو المسارات القصيرة أبطأ أو أسرع.
  - كل تغيّر في التركيز أو الاختيار يقترب من هدفه بتخميد أُسّي مستقل عن معدل الإطارات.
  - الرسم مجمّع: شدة كل نقطة تُكمَّم إلى 10 مستويات، ويُرسم كل مستوى بنداء fill واحد.
*/

export type MapNode = { id: string; x: number; y: number; cats: Category[]; weight: number };
export type MapRoute = { a: string; b: string; bend: number };
export type OmanSceneConfig = {
  view: { w: number; h: number };
  land: string;
  neighbors: string;
  nodes: MapNode[];
  routes: MapRoute[];
  tone: "dark" | "light";
};

type NodeState = MapNode & { emph: number; sel: number; sx: number; sy: number };
type Packet = { route: number; phase: number; dir: 1 | -1; cat: Category; alpha: number };
type RouteState = { a: NodeState; b: NodeState; curve: Curve; len: number };

const BUCKETS = 10;
const PALETTE = {
  dark: {
    dot: "157,208,203",
    coast: "rgba(111,184,178,0.38)",
    neighbors: "rgba(255,255,255,0.04)",
    neighborsStroke: "rgba(255,255,255,0.09)",
    land: "rgba(78,158,152,0.05)",
    route: "rgba(157,208,203,0.22)",
    cat: { employees: "157,208,203", shipping: "255,255,255", storage: "111,184,178" } as Record<Category, string>,
    ring: "157,208,203",
  },
  light: {
    dot: "14,42,87",
    coast: "rgba(14,42,87,0.22)",
    neighbors: "rgba(14,42,87,0.035)",
    neighborsStroke: "rgba(14,42,87,0.08)",
    land: "rgba(78,158,152,0.06)",
    route: "rgba(14,42,87,0.18)",
    cat: { employees: "47,125,119", shipping: "14,42,87", storage: "78,158,152" } as Record<Category, string>,
    ring: "47,125,119",
  },
};

export class OmanScene implements Scene {
  private cfg: OmanSceneConfig;
  private w = 0;
  private h = 0;
  private s = 1;
  private lite = false;
  private t = 0;
  private landPath: Path2D | null = null;
  private neighborPath: Path2D | null = null;
  private dots = new Float32Array(0); // x, y, phase, nearest-node index
  private dotNear = new Float32Array(0); // المسافة لأقرب مدينة
  private dotSel = new Float32Array(0); // المسافة للمدينة المختارة
  private dotCount = 0;
  private nodes: NodeState[] = [];
  private routes: RouteState[] = [];
  private packets: Packet[] = [];
  private focus: Category | null = null;
  private selected: string | null = null;
  private waveStart = 0;
  private sprites: Record<string, HTMLCanvasElement> = {};

  constructor(cfg: OmanSceneConfig) {
    this.cfg = cfg;
    this.nodes = cfg.nodes.map((n) => ({ ...n, emph: 1, sel: 0, sx: 0, sy: 0 }));
    this.buildPackets();
  }

  /** تحديث بيانات المدن (أعداد الموارد وفئاتها) بدون إعادة بناء الشبكة */
  setNodes(nodes: MapNode[]) {
    for (const n of nodes) {
      const cur = this.nodes.find((x) => x.id === n.id);
      if (cur) Object.assign(cur, { cats: n.cats, weight: n.weight });
    }
    this.buildPackets();
  }

  setFocus(cat: Category | null) {
    this.focus = cat;
  }

  setSelected(id: string | null) {
    if (id === this.selected) return;
    this.selected = id;
    this.waveStart = this.t;
    this.computeSelDistances();
  }

  private buildPackets() {
    const random = rng(29);
    this.packets = [];
    this.cfg.routes.forEach((r, i) => {
      const a = this.nodes.find((n) => n.id === r.a);
      const b = this.nodes.find((n) => n.id === r.b);
      // فئات النبضات من موارد طرفي المسار — وإن خلا الطرفان فنبضة نقل عامة
      const cats = [...new Set([...(a?.cats ?? []), ...(b?.cats ?? [])])];
      const pool: Category[] = cats.length ? cats : ["shipping"];
      const n = this.lite ? 2 : 3;
      for (let k = 0; k < n; k++)
        this.packets.push({ route: i, phase: (k + random() * 0.6) / n, dir: k % 2 ? -1 : 1, cat: pool[k % pool.length], alpha: 1 });
    });
  }

  resize(w: number, h: number, lite: boolean) {
    const liteChanged = lite !== this.lite;
    this.w = w;
    this.h = h;
    this.lite = lite;
    this.s = Math.min(w / this.cfg.view.w, h / this.cfg.view.h);
    const m = new DOMMatrix().scale(this.s);
    this.landPath = new Path2D();
    this.landPath.addPath(new Path2D(this.cfg.land), m);
    this.neighborPath = new Path2D();
    this.neighborPath.addPath(new Path2D(this.cfg.neighbors), m);

    for (const n of this.nodes) {
      n.sx = n.x * this.s;
      n.sy = n.y * this.s;
    }
    this.routes = this.cfg.routes.map((r) => {
      const a = this.nodes.find((n) => n.id === r.a)!;
      const b = this.nodes.find((n) => n.id === r.b)!;
      const curve = arc({ x: a.sx, y: a.sy }, { x: b.sx, y: b.sy }, r.bend);
      return { a, b, curve, len: curveLength(curve) };
    });
    if (liteChanged) this.buildPackets();
    this.buildDots();
    this.computeSelDistances();

    const pal = PALETTE[this.cfg.tone];
    if (!this.sprites.employees)
      for (const c of ["employees", "shipping", "storage"] as Category[]) this.sprites[c] = glowSprite(pal.cat[c], 48);
  }

  private buildDots() {
    if (!this.landPath) return;
    const probe = document.createElement("canvas").getContext("2d")!;
    const step = clamp(this.w / (this.lite ? 52 : 74), 5.5, 11);
    const rowH = (step * Math.sqrt(3)) / 2;
    const random = rng(512);
    const out: number[] = [];
    let row = 0;
    for (let y = rowH / 2; y < this.h; y += rowH, row++) {
      const off = row % 2 ? step / 2 : 0;
      for (let x = off + step / 2; x < this.w; x += step) {
        if (!probe.isPointInPath(this.landPath, x, y)) continue;
        let best = 0;
        let bd = Infinity;
        this.nodes.forEach((n, i) => {
          const d = Math.hypot(n.sx - x, n.sy - y);
          if (d < bd) {
            bd = d;
            best = i;
          }
        });
        out.push(x, y, random(), best, bd);
      }
    }
    this.dotCount = out.length / 5;
    this.dots = new Float32Array(this.dotCount * 4);
    this.dotNear = new Float32Array(this.dotCount);
    for (let i = 0; i < this.dotCount; i++) {
      this.dots.set(out.slice(i * 5, i * 5 + 4), i * 4);
      this.dotNear[i] = out[i * 5 + 4];
    }
  }

  private computeSelDistances() {
    this.dotSel = new Float32Array(this.dotCount).fill(1e6);
    const n = this.nodes.find((x) => x.id === this.selected);
    if (!n) return;
    for (let i = 0; i < this.dotCount; i++) this.dotSel[i] = Math.hypot(this.dots[i * 4] - n.sx, this.dots[i * 4 + 1] - n.sy);
  }

  update(dt: number, t: number) {
    this.t = t;
    for (const n of this.nodes) {
      const on = !this.focus || n.cats.includes(this.focus);
      n.emph = damp(n.emph, on ? 1 : 0.25, 6, dt);
      n.sel = damp(n.sel, n.id === this.selected ? 1 : 0, 7, dt);
    }
    for (const p of this.packets) p.alpha = damp(p.alpha, !this.focus || p.cat === this.focus ? 1 : 0.1, 6, dt);
  }

  settle() {
    // إطار ثابت هادئ: الاختيار والتركيز في حالتهما النهائية، والنبضات موزعة على المسارات
    for (const n of this.nodes) {
      n.emph = !this.focus || n.cats.includes(this.focus) ? 1 : 0.25;
      n.sel = n.id === this.selected ? 1 : 0;
    }
    for (const p of this.packets) p.alpha = !this.focus || p.cat === this.focus ? 1 : 0.1;
    this.t = 2.2;
    this.waveStart = -100;
  }

  draw(ctx: CanvasRenderingContext2D) {
    if (!this.landPath || !this.neighborPath) return;
    const pal = PALETTE[this.cfg.tone];
    const t = this.t;

    // الجيران: سياق خافت يتلاشى نحو أطراف الإطار، فلا تظهر حواف القص المستقيمة
    const cx = this.w * 0.62;
    const cy = this.h * 0.42;
    const fadeR = Math.hypot(this.w, this.h) * 0.4;
    const fade = (rgba: string) => {
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, fadeR);
      g.addColorStop(0, rgba);
      g.addColorStop(0.55, rgba);
      g.addColorStop(1, "rgba(0,0,0,0)");
      return g;
    };
    ctx.fillStyle = fade(pal.neighbors);
    ctx.fill(this.neighborPath);
    ctx.strokeStyle = fade(pal.neighborsStroke);
    ctx.lineWidth = 1;
    ctx.stroke(this.neighborPath);
    ctx.fillStyle = pal.land;
    ctx.fill(this.landPath);

    // النقاط السداسية
    const R = 70 * this.s * 2.2;
    const waveAge = t - this.waveStart;
    const waveR = waveAge * 260 * this.s;
    const waveFade = 1 - smoothstep(1.2, 3.2, waveAge);
    const sigma = 26 * this.s * 2;
    const buckets: number[][] = Array.from({ length: BUCKETS }, () => []);
    for (let i = 0; i < this.dotCount; i++) {
      const o = i * 4;
      const node = this.nodes[this.dots[o + 3]];
      const near = Math.exp(-((this.dotNear[i] / R) ** 2)) * (0.25 + 0.35 * node.emph + 0.4 * node.sel);
      const twinkle = 0.5 + 0.5 * Math.sin(t * 0.9 + this.dots[o + 2] * TAU);
      const ds = this.dotSel[i];
      const wave = waveFade > 0 ? Math.exp(-(((ds - waveR) / sigma) ** 2)) * waveFade : 0;
      const a = clamp(0.1 + 0.08 * twinkle + 0.55 * near + 0.5 * wave);
      buckets[Math.min(BUCKETS - 1, Math.floor(a * BUCKETS))].push(o);
    }
    const size = clamp(this.w / 330, 1.3, 2.4);
    for (let b = 0; b < BUCKETS; b++) {
      const list = buckets[b];
      if (!list.length) continue;
      ctx.fillStyle = `rgba(${pal.dot},${((b + 0.5) / BUCKETS).toFixed(3)})`;
      ctx.beginPath();
      for (const o of list) ctx.rect(this.dots[o] - size / 2, this.dots[o + 1] - size / 2, size, size);
      ctx.fill();
    }

    // خط الساحل
    ctx.strokeStyle = pal.coast;
    ctx.lineWidth = 1;
    ctx.stroke(this.landPath);

    // المسارات (توضيحية)
    ctx.save();
    ctx.setLineDash([2, 5]);
    ctx.lineWidth = 1.2;
    for (const r of this.routes) {
      const k = Math.min(r.a.emph, r.b.emph) * 0.6 + 0.4 + Math.max(r.a.sel, r.b.sel) * 0.6;
      ctx.globalAlpha = clamp(k, 0, 1);
      ctx.strokeStyle = pal.route;
      ctx.beginPath();
      strokeCurve(ctx, r.curve, 0, 1, 40);
      ctx.stroke();
    }
    ctx.restore();

    // النبضات: سرعة ثابتة بالبكسل/ث نسبةً لطول المسار
    const p = { x: 0, y: 0 };
    const speed = 95 * this.s * 1.6;
    for (const pk of this.packets) {
      const r = this.routes[pk.route];
      if (!r || pk.alpha < 0.02) continue;
      const u = (((t * speed) / r.len + pk.phase) % 1 + 1) % 1;
      const s = pk.dir === 1 ? u : 1 - u;
      const env = Math.min(smoothstep(0, 0.12, u), 1 - smoothstep(0.88, 1, u));
      const rgb = pal.cat[pk.cat];
      // ذيل قصير
      ctx.lineWidth = 2;
      ctx.lineCap = "round";
      const tail = 0.12 * Math.min(1, 220 / r.len);
      ctx.strokeStyle = `rgba(${rgb},${(0.55 * env * pk.alpha).toFixed(3)})`;
      ctx.beginPath();
      strokeCurve(ctx, r.curve, pk.dir === 1 ? Math.max(0, s - tail) : s, pk.dir === 1 ? s : Math.min(1, s + tail), 8);
      ctx.stroke();
      cubic(r.curve[0], r.curve[1], r.curve[2], r.curve[3], s, p);
      const g = 18 * clamp(this.s * 1.6, 0.6, 1.3);
      ctx.globalAlpha = env * pk.alpha * 0.9;
      ctx.drawImage(this.sprites[pk.cat], p.x - g / 2, p.y - g / 2, g, g);
      ctx.globalAlpha = 1;
      ctx.fillStyle = `rgba(${rgb},${(env * pk.alpha).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2, 0, TAU);
      ctx.fill();
    }

    // نبض المدن: حلقات تتسع وتخبو، أقوى للمدينة المختارة
    for (const n of this.nodes) {
      const strength = n.emph * (0.35 + 0.65 * n.sel) * (n.weight > 0 ? 1 : 0.5);
      if (strength < 0.03) continue;
      for (let k = 0; k < 2; k++) {
        const ph = (t * 0.55 + k * 0.5 + n.x * 0.001) % 1;
        const rad = 6 + ph * (18 + 22 * n.sel) * clamp(this.s * 1.6, 0.7, 1.3);
        ctx.strokeStyle = `rgba(${pal.ring},${(strength * (1 - ph) * 0.6).toFixed(3)})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(n.sx, n.sy, rad, 0, TAU);
        ctx.stroke();
      }
    }
  }
}

/** طول منحنى بيزييه تقريبياً بجمع 24 قطعة مستقيمة */
function curveLength(c: Curve) {
  const a: Vec = { x: 0, y: 0 };
  const b: Vec = { x: 0, y: 0 };
  cubic(c[0], c[1], c[2], c[3], 0, a);
  let len = 0;
  for (let i = 1; i <= 24; i++) {
    cubic(c[0], c[1], c[2], c[3], i / 24, b);
    len += Math.hypot(b.x - a.x, b.y - a.y);
    a.x = b.x;
    a.y = b.y;
  }
  return len || 1;
}
