import { clamp, damp, hexPath, smoothstep } from "./math";
import type { Scene } from "./useScene";

/*
  «المعادلة مرسومة» — شبكة سداسيات صفوفها = العدد وأعمدتها = الأيام، فكل خلية وحدة واحدة ليوم واحد
  ومساحة الشبكة هي حاصل الضرب نفسه (السعر × العدد × الأيام).

  - كل خلية لها مقياس s يتبع هدفه (1 داخل الشبكة، 0 خارجها) بنابض مخمَّد خفيف التجاوز،
    مع تأخير قطري  delay = (r + c)·δ  فتمتلئ الشبكة وتفرغ كموجة من الزاوية.
  - حجم الخلية والإزاحة يتبعان الحجم المناسب للشبكة الجديدة بتخميد أُسّي — تكبير/تصغير سلس بدل قفزة.
  - ومضة مسح قطرية بطيئة: سطوع الخلية يتبع  sin(ωt − k(r + c)).
  - الاتجاه: في العربية اليوم الأول على اليمين.
*/

const MAX = 30;

type Cell = { s: number; v: number; target: number; delay: number };

export class UnitGridScene implements Scene {
  private w = 0;
  private h = 0;
  private rows = 1;
  private cols = 1;
  private cells: Cell[] = Array.from({ length: MAX * MAX }, () => ({ s: 0, v: 0, target: 0, delay: 0 }));
  private size = 10;
  private ox = 0;
  private oy = 0;
  private rtl = true;
  private t = 0;
  private first = true;
  private rgb: string;

  constructor(rgb = "111,184,178") {
    this.rgb = rgb;
  }

  setDirection(rtl: boolean) {
    this.rtl = rtl;
  }

  setGrid(rows: number, cols: number) {
    rows = clamp(Math.round(rows), 1, MAX);
    cols = clamp(Math.round(cols), 1, MAX);
    const grow = rows * cols >= this.rows * this.cols;
    this.rows = rows;
    this.cols = cols;
    for (let r = 0; r < MAX; r++)
      for (let c = 0; c < MAX; c++) {
        const cell = this.cells[r * MAX + c];
        const target = r < rows && c < cols ? 1 : 0;
        if (target !== cell.target) {
          // الموجة تبدأ من أول خلية متغيرة لا من الزاوية، فالتعديل الصغير يستجيب فوراً
          cell.delay = grow ? Math.max(0, r + c - Math.min(rows, cols) * 0.4) * 0.012 : 0;
          cell.target = target;
        }
      }
  }

  private layout() {
    const pad = 10;
    // خطوة السداسي (رأس للأعلى): أفقياً √3·R، رأسياً 1.5·R، والصفوف الفردية مزاحة نصف خطوة
    const byW = (this.w - pad * 2) / (Math.sqrt(3) * (this.cols + 0.5));
    const byH = (this.h - pad * 2) / (1.5 * this.rows + 0.5);
    const R = clamp(Math.min(byW, byH), 2.2, 21);
    const gw = Math.sqrt(3) * R * (this.cols + (this.rows > 1 ? 0.5 : 0));
    const gh = R * (1.5 * this.rows + 0.5);
    return { R, ox: (this.w - gw) / 2, oy: (this.h - gh) / 2 };
  }

  resize(w: number, h: number) {
    this.w = w;
    this.h = h;
    const l = this.layout();
    this.size = l.R;
    this.ox = l.ox;
    this.oy = l.oy;
  }

  update(dt: number, t: number) {
    this.t = t;
    const l = this.layout();
    const snap = this.first;
    this.first = false;
    this.size = snap ? l.R : damp(this.size, l.R, 9, dt);
    this.ox = snap ? l.ox : damp(this.ox, l.ox, 9, dt);
    this.oy = snap ? l.oy : damp(this.oy, l.oy, 9, dt);
    const k = 260;
    const c = 24; // < 2√k ≈ 32: تجاوز خفيف ثم استقرار
    for (const cell of this.cells) {
      if (cell.delay > 0) {
        cell.delay -= dt;
        continue;
      }
      const a = -k * (cell.s - cell.target) - c * cell.v;
      cell.v += a * dt;
      cell.s += cell.v * dt;
      if (cell.target === 0 && cell.s < 0) {
        cell.s = 0;
        cell.v = 0;
      }
    }
  }

  settle() {
    const l = this.layout();
    this.size = l.R;
    this.ox = l.ox;
    this.oy = l.oy;
    for (const cell of this.cells) {
      cell.s = cell.target;
      cell.v = 0;
      cell.delay = 0;
    }
    this.t = 0.6;
  }

  draw(ctx: CanvasRenderingContext2D) {
    const R = this.size;
    const stepX = Math.sqrt(3) * R;
    const stepY = 1.5 * R;
    // خلايا مجمعة حسب السطوع (8 مستويات) — نداء fill واحد لكل مستوى
    const buckets: { x: number; y: number; r: number }[][] = Array.from({ length: 8 }, () => []);
    for (let r = 0; r < MAX; r++) {
      for (let c = 0; c < MAX; c++) {
        const cell = this.cells[r * MAX + c];
        if (cell.s <= 0.01) continue;
        const lx = (c + (r % 2 ? 0.5 : 0)) * stepX + stepX / 2;
        const x = this.rtl ? this.w - this.ox - lx : this.ox + lx;
        const y = this.oy + R + r * stepY;
        const scan = 0.5 + 0.5 * Math.sin(this.t * 1.6 - (r + c) * 0.32);
        const a = clamp(0.38 + 0.5 * smoothstep(0.55, 1, scan) * (cell.target ? 1 : 0.3));
        buckets[Math.min(7, Math.floor(a * 8))].push({ x, y, r: R * 0.86 * clamp(cell.s, 0, 1.2) });
      }
    }
    for (let b = 0; b < 8; b++) {
      if (!buckets[b].length) continue;
      ctx.fillStyle = `rgba(${this.rgb},${((b + 0.5) / 8).toFixed(3)})`;
      ctx.beginPath();
      for (const h of buckets[b]) hexPath(ctx, h.x, h.y, h.r);
      ctx.fill();
    }
    // حافة رفيعة للخلية الأولى: «وحدة واحدة ليوم واحد»
    const first = this.cells[0];
    if (first.s > 0.2) {
      const lx = stepX / 2;
      const x = this.rtl ? this.w - this.ox - lx : this.ox + lx;
      ctx.strokeStyle = "rgba(255,255,255,0.85)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      hexPath(ctx, x, this.oy + R, R * 0.86 * clamp(first.s, 0, 1.2));
      ctx.stroke();
    }
  }
}
