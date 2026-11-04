/*
  يولّد src/data/omanGeo.ts من بيانات Natural Earth 1:10m (ملكية عامة) عبر حزمة world-atlas.
  ليست اعتمادية للمشروع — تُنزَّل مؤقتاً عند الحاجة فقط:
    npm pack world-atlas@2.0.2 topojson-client@3.1.0   (ثم فك الحزمتين في مجلد مؤقت)
    node scripts/build-oman-map.cjs <path/to/world-atlas/package> <path/to/topojson-client/package>
  الإسقاط: متساوي المسافات مع تصحيح خط العرض (cos 21.5°) — دقيق بما يكفي لدولة بهذا الحجم.
*/
const fs = require("fs");
const path = require("path");
const [atlasDir, topoDir] = process.argv.slice(2);
const topo = require(path.resolve(topoDir, "dist/topojson-client.js"));
const world = JSON.parse(fs.readFileSync(path.resolve(atlasDir, "countries-10m.json"), "utf8"));
const fc = topo.feature(world, world.objects.countries);

const BOX = { lon0: 51.5, lon1: 60.2, lat0: 16.4, lat1: 26.7 };
const H = 1000;
const K = H / (BOX.lat1 - BOX.lat0);
const COS = Math.cos((21.5 * Math.PI) / 180);
const W = Math.round((BOX.lon1 - BOX.lon0) * COS * K);
const proj = ([lon, lat]) => [(lon - BOX.lon0) * COS * K, (BOX.lat1 - lat) * K];

// قص مضلع على مستطيل (Sutherland–Hodgman)
function clip(poly, x0, y0, x1, y1) {
  const edges = [
    (p) => p[0] >= x0, (p) => p[0] <= x1, (p) => p[1] >= y0, (p) => p[1] <= y1,
  ];
  const cut = [
    (a, b) => [x0, a[1] + ((b[1] - a[1]) * (x0 - a[0])) / (b[0] - a[0])],
    (a, b) => [x1, a[1] + ((b[1] - a[1]) * (x1 - a[0])) / (b[0] - a[0])],
    (a, b) => [a[0] + ((b[0] - a[0]) * (y0 - a[1])) / (b[1] - a[1]), y0],
    (a, b) => [a[0] + ((b[0] - a[0]) * (y1 - a[1])) / (b[1] - a[1]), y1],
  ];
  let out = poly;
  for (let e = 0; e < 4; e++) {
    const inp = out;
    out = [];
    for (let i = 0; i < inp.length; i++) {
      const a = inp[(i + inp.length - 1) % inp.length], b = inp[i];
      const ia = edges[e](a), ib = edges[e](b);
      if (ib) {
        if (!ia) out.push(cut[e](a, b));
        out.push(b);
      } else if (ia) out.push(cut[e](a, b));
    }
    if (!out.length) break;
  }
  return out;
}

// تبسيط Ramer–Douglas–Peucker
function rdp(pts, eps) {
  if (pts.length < 3) return pts;
  const [a, b] = [pts[0], pts[pts.length - 1]];
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
  let max = 0, idx = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = Math.abs(dy * pts[i][0] - dx * pts[i][1] + b[0] * a[1] - b[1] * a[0]) / len;
    if (d > max) {
      max = d;
      idx = i;
    }
  }
  if (max <= eps) return [a, b];
  return rdp(pts.slice(0, idx + 1), eps).slice(0, -1).concat(rdp(pts.slice(idx), eps));
}

const area = (p) => Math.abs(p.reduce((s, q, i) => { const r = p[(i + 1) % p.length]; return s + q[0] * r[1] - r[0] * q[1]; }, 0) / 2);
const r1 = (n) => Math.round(n * 10) / 10;

function toPath(geom, eps, minArea, doClip) {
  const polys = geom.type === "Polygon" ? [geom.coordinates] : geom.coordinates;
  const parts = [];
  for (const poly of polys) {
    let ring = poly[0].map(proj);
    if (doClip) ring = clip(ring, -20, -20, W + 20, H + 20);
    if (ring.length < 3 || area(ring) < minArea) continue;
    // حلقة مغلقة: تُقسم نصفين حتى لا يتطابق طرفا التبسيط
    const mid = ring.length >> 1;
    ring = rdp(ring.slice(0, mid + 1), eps).slice(0, -1).concat(rdp(ring.slice(mid).concat([ring[0]]), eps).slice(0, -1));
    if (ring.length < 3) continue;
    parts.push("M" + ring.map((p) => `${r1(p[0])} ${r1(p[1])}`).join("L") + "Z");
  }
  return parts.join("");
}

const byId = Object.fromEntries(fc.features.map((f) => [f.id, f]));
const oman = toPath(byId["512"].geometry, 0.7, 4, false);
const neighbors = ["784", "682", "887"].map((id) => toPath(byId[id].geometry, 1.4, 30, true)).join("");

const file = `// مولَّد بواسطة scripts/build-oman-map.cjs — لا تعدّله يدوياً.
// المصدر: Natural Earth 1:10m (ملكية عامة) عبر world-atlas 2.0.2. الحدود تقريبية لأغراض العرض فقط.

export const MAP_VIEW = { w: ${W}, h: ${H} } as const;

const BOX = ${JSON.stringify(BOX)};
const K = ${K};
const COS = ${COS};

/** خط طول/عرض ← إحداثيات داخل MAP_VIEW (نفس إسقاط المسارات أدناه) */
export function project(lon: number, lat: number): [number, number] {
  return [(lon - BOX.lon0) * COS * K, (BOX.lat1 - lat) * K];
}

/** عُمان بما فيها مسندم ومدحاء وجزيرة مصيرة */
export const OMAN_PATH = "${oman}";

/** الدول المجاورة مقصوصة على إطار الخريطة — سياق بصري خافت */
export const NEIGHBORS_PATH = "${neighbors}";
`;
fs.writeFileSync(path.resolve(__dirname, "../src/data/omanGeo.ts"), file);
console.log("view", W, H, "oman chars", oman.length, "neighbors chars", neighbors.length);
