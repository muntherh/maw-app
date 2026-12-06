// خادم ثابت بسيط لمجلد out/ للتحقق المحلي (npm run qa) — يحاكي الاستضافة الثابتة:
// /orders/view ← orders/view.html، و404.html لما لا يوجد.
// --capacitor: يحاكي غلاف iOS — أي مسار بلا امتداد يُخدم index.html (للتأكد أن التنقل داخل التطبيق لا يعتمد على إعادة التحميل).
// التشغيل: node scripts/serve-static.cjs [port] [--capacitor]
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..", "out");
const PORT = Number(process.argv.find((a) => /^\d+$/.test(a)) || 3000);
const CAPACITOR = process.argv.includes("--capacitor");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".txt": "text/plain; charset=utf-8", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".svg": "image/svg+xml", ".webp": "image/webp", ".woff2": "font/woff2", ".ico": "image/x-icon" };

function resolve(urlPath) {
  if (CAPACITOR && !path.extname(urlPath.split("?")[0])) return path.join(ROOT, "index.html");
  const clean = path.normalize(decodeURIComponent(urlPath.split("?")[0])).replace(/^(\.\.[/\\])+/, "");
  const base = path.join(ROOT, clean);
  if (!base.startsWith(ROOT)) return null;
  for (const c of [base, base + ".html", path.join(base, "index.html")]) {
    if (fs.existsSync(c) && fs.statSync(c).isFile()) return c;
  }
  return null;
}

http
  .createServer((req, res) => {
    const file = resolve(req.url || "/");
    const status = file ? 200 : 404;
    const body = file || path.join(ROOT, "404.html");
    res.writeHead(status, { "Content-Type": TYPES[path.extname(body)] || "application/octet-stream" });
    fs.createReadStream(body).pipe(res);
  })
  .listen(PORT, () => console.log(`out/ on http://localhost:${PORT}`));
