// يولّد ملفي تحليل المنافسين (HTML + PDF) من docs/competitors/data.cjs بهوية مَورِد.
// التشغيل: node scripts/build-competitors.cjs   (يحتاج Playwright واتصالاً بخطوط Google)
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright");
const { competitors, mawrid, sources } = require("../docs/competitors/data.cjs");

const OUT = path.join(__dirname, "..", "docs", "competitors");
const logo = fs.readFileSync(path.join(__dirname, "..", "public", "brand", "mawrid-logo-horizontal.svg"), "utf8");
const DATE = "ديسمبر 2026";

const TIERS = {
  local: { title: "المنافسون المحليون", sub: "سلطنة عُمان", en: "Local" },
  regional: { title: "المنافسون الإقليميون", sub: "الخليج والمنطقة", en: "Regional" },
  global: { title: "المنافسون العالميون", sub: "نماذج مرجعية", en: "Global" },
};
const THREAT = { high: "مرتفع", mid: "متوسط", low: "منخفض" };

// يلف الكلمات اللاتينية في <bdi> حتى لا يختلط اتجاهها داخل النص العربي
const esc = (s) =>
  String(s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/(?:[0-9]+)?[A-Za-z][A-Za-z0-9.\-' ]*[A-Za-z0-9.]|[A-Za-z]/g, "<bdi>$&</bdi>");
const cov = (v) =>
  v === 2 ? '<span class="cov full" title="تغطية كاملة"></span>' : v === 1 ? '<span class="cov part" title="جزئية"></span>' : '<span class="cov none">—</span>';
const threat = (t) => `<span class="threat ${t}">${THREAT[t]}</span>`;
const byTier = (t) => competitors.filter((c) => c.tier === t);

const css = `
@import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&family=Readex+Pro:wght@500;600;700&display=swap');
:root{
  --navy-900:#0a1f45;--navy:#0e2a57;--navy-700:#173b74;--navy-100:#e2e8f2;--navy-50:#f1f4f9;
  --teal:#4e9e98;--teal-700:#23615c;--teal-200:#c3e3e0;--teal-50:#ecf6f5;
  --canvas:#f8fafc;--sunken:#f1f4f8;--ink:#101827;--ink-2:#2b3648;--muted:#5b677a;--subtle:#8a94a6;
  --line:#e5e9f0;--line-strong:#d3dae5;
}
*{box-sizing:border-box;margin:0;padding:0}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{font-family:'IBM Plex Sans Arabic',sans-serif;color:var(--ink);font-size:9.5pt;line-height:1.65;direction:rtl;background:#fff}
h1,h2,h3,.display{font-family:'Readex Pro','IBM Plex Sans Arabic',sans-serif;color:var(--navy);line-height:1.3}
h2{font-size:17pt;font-weight:600;margin-bottom:2mm}
h3{font-size:11.5pt;font-weight:600;margin:6mm 0 2mm}
.kicker{display:inline-block;font-size:8pt;font-weight:600;color:var(--teal-700);background:var(--teal-50);border:1px solid var(--teal-200);border-radius:99px;padding:0.4mm 3mm;margin-bottom:2.5mm}
.lead{color:var(--muted);margin-bottom:5mm;max-width:165mm}
.page{page-break-after:always;break-after:page}
.page:last-child{page-break-after:auto;break-after:auto}
section{margin-bottom:8mm}
.rule{height:1px;background:var(--line);margin:6mm 0}
table{width:100%;border-collapse:separate;border-spacing:0;border:1px solid var(--line);border-radius:6px;overflow:hidden;font-size:8.6pt}
thead{display:table-header-group}
tr{break-inside:avoid;page-break-inside:avoid}
th{background:var(--navy);color:#fff;font-weight:600;text-align:right;padding:2.2mm 2.5mm;font-size:8.2pt;vertical-align:bottom}
td{padding:2mm 2.5mm;border-top:1px solid var(--line);vertical-align:top;color:var(--ink-2)}
tbody tr:nth-child(even) td{background:var(--canvas)}
td.name{font-weight:600;color:var(--navy)}
table{table-layout:fixed}
td.name small{display:block;font-weight:400;color:var(--subtle);font-size:7.4pt;white-space:normal}
td.c,th.c{text-align:center;width:13mm}
.cov{display:inline-block;width:9px;height:9px;border-radius:50%;vertical-align:middle}
.cov.full{background:var(--navy)}
.cov.part{background:linear-gradient(90deg,var(--teal) 50%,transparent 50%);border:1.5px solid var(--teal)}
.cov.none{width:auto;height:auto;color:var(--line-strong)}
.threat{display:inline-block;border-radius:99px;padding:0 2.4mm;font-size:7.6pt;font-weight:600;white-space:nowrap}
.threat.high{background:var(--navy);color:#fff}
.threat.mid{background:var(--teal-50);color:var(--teal-700);border:1px solid var(--teal-200)}
.threat.low{background:var(--sunken);color:var(--muted)}
.legend{display:flex;gap:6mm;color:var(--muted);font-size:7.8pt;margin:2mm 0 0}
.legend span{display:inline-flex;align-items:center;gap:1.5mm}
.note{color:var(--subtle);font-size:7.6pt;margin-top:2mm}
.take{color:var(--teal-700)}
.avoid{color:var(--ink-2)}
.mark-take,.mark-avoid{display:inline-block;width:5px;height:5px;border-radius:50%;margin-left:1.5mm;vertical-align:middle}
.mark-take{background:var(--teal)}
.mark-avoid{background:var(--navy)}
.grouprow td{background:var(--navy-50)!important;color:var(--navy);font-family:'Readex Pro',sans-serif;font-weight:600;font-size:8.6pt;padding:1.6mm 2.5mm}
.grouprow td small{color:var(--muted);font-family:'IBM Plex Sans Arabic';font-weight:400;margin-right:2mm}
/* cover */
.cover{height:265mm;display:flex;flex-direction:column;justify-content:space-between;padding:10mm 4mm 4mm}
.cover .logo svg{height:20mm;width:auto}
.cover h1{font-size:34pt;font-weight:700;margin:0 0 4mm}
.cover .sub{font-size:12pt;color:var(--muted);max-width:140mm}
.cover .band{display:flex;gap:4mm;margin-top:10mm}
.cover .band div{flex:1;border-top:3px solid var(--navy);padding-top:3mm}
.cover .band div:nth-child(2){border-color:var(--teal)}
.cover .band div:nth-child(3){border-color:var(--navy-100)}
.cover .band b{display:block;font-family:'Readex Pro';color:var(--navy);font-size:20pt;font-weight:600}
.cover .band span{color:var(--muted);font-size:8.6pt}
.cover .meta{display:flex;justify-content:space-between;color:var(--subtle);font-size:8.4pt;border-top:1px solid var(--line);padding-top:3mm}
.grid2{display:grid;grid-template-columns:1fr 1fr;gap:5mm}
.card{border:1px solid var(--line);border-radius:6px;padding:4mm;background:#fff}
.card h4{font-family:'Readex Pro';color:var(--navy);font-size:10pt;font-weight:600;margin-bottom:1.5mm}
.card p{color:var(--muted);font-size:8.6pt}
.card .n{font-family:'Readex Pro';color:var(--teal);font-size:9pt;font-weight:600}
.swatches{display:flex;gap:3mm;flex-wrap:wrap}
.sw{width:30mm;border:1px solid var(--line);border-radius:6px;overflow:hidden;font-size:7.6pt}
.sw i{display:block;height:12mm}
.sw div{padding:1.5mm 2mm;color:var(--muted)}
.sw b{display:block;color:var(--ink);font-weight:600}
.src a{color:var(--navy-700);text-decoration:none;direction:ltr;unicode-bidi:embed;word-break:break-all;font-size:7.4pt}
`;

function head(title, landscape) {
  return `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>${esc(title)}</title>
<style>@page{size:A4 ${landscape ? "landscape" : "portrait"};margin:14mm 13mm 16mm}${css}</style></head><body>`;
}

// ─────────────── الملف الأول: الملخص التنفيذي ───────────────
function brief() {
  const count = (t) => byTier(t).length;
  const tierTable = (t) => `
  <section class="page">
    <span class="kicker">${TIERS[t].sub}</span>
    <h2>${TIERS[t].title}</h2>
    <p class="lead">من يغطي ماذا، وأين تكمن القوة والضعف، ومستوى التهديد على مَورِد.</p>
    <table>
      <thead><tr><th style="width:34mm">الشركة</th><th style="width:26mm">النوع</th><th class="c">عمالة</th><th class="c">نقل</th><th class="c">تخزين</th><th>نقطة القوة</th><th>نقطة الضعف</th><th class="c" style="width:16mm">التهديد</th></tr></thead>
      <tbody>${byTier(t)
        .map(
          (c) => `<tr><td class="name">${esc(c.name)}<small>${esc(c.region)}</small></td><td>${esc(c.type)}</td>
          <td class="c">${cov(c.staff)}</td><td class="c">${cov(c.transport)}</td><td class="c">${cov(c.storage)}</td>
          <td>${esc(c.strength)}</td><td>${esc(c.weakness)}</td><td class="c">${threat(c.threat)}</td></tr>`,
        )
        .join("")}</tbody>
    </table>
    ${legend()}
  </section>`;

  const coverage = (t, key) => byTier(t).filter((c) => c[key] === 2).map((c) => c.name.split(" (")[0]).join("، ") || "—";

  return `${head("مَورِد — تحليل المنافسين", false)}
  <div class="page cover">
    <div class="logo">${logo}</div>
    <div>
      <span class="kicker">تحليل تنافسي · ${DATE}</span>
      <h1>تحليل المنافسين</h1>
      <p class="sub">المنافسون المحليون والإقليميون والعالميون لمنصة مَورِد، وما يميزها، وما نستلهمه ونتجنبه من كل شركة.</p>
      <div class="band">
        <div><b>${count("local")}</b><span>منافسون محليون (عُمان)</span></div>
        <div><b>${count("regional")}</b><span>منافسون إقليميون</span></div>
        <div><b>${count("global")}</b><span>نماذج عالمية مرجعية</span></div>
      </div>
    </div>
    <div class="meta"><span>مَورِد · حلول لوجستية للغير · سلطنة عُمان</span><span>الملف المرافق: مصفوفة المنافسين التفصيلية</span></div>
  </div>

  <section class="page">
    <span class="kicker">الفكرة</span>
    <h2>مَورِد باختصار</h2>
    <p class="lead">${esc(mawrid.idea)}</p>
    <table>
      <thead><tr><th style="width:34mm">البند</th><th>التفاصيل</th></tr></thead>
      <tbody>${mawrid.facts.map(([k, v]) => `<tr><td class="name">${esc(k)}</td><td>${esc(v)}</td></tr>`).join("")}</tbody>
    </table>
    <h3>خريطة السوق: من يغطي ماذا؟</h3>
    <table>
      <thead><tr><th style="width:30mm">المستوى</th><th>العمالة المؤقتة</th><th>النقل والشحن</th><th>التخزين</th></tr></thead>
      <tbody>
        ${["local", "regional", "global"]
          .map(
            (t) => `<tr><td class="name">${TIERS[t].title.replace("المنافسون ", "")}<small>${TIERS[t].sub}</small></td>
          <td>${esc(coverage(t, "staff"))}</td><td>${esc(coverage(t, "transport"))}</td><td>${esc(coverage(t, "storage"))}</td></tr>`,
          )
          .join("")}
        <tr><td class="name" style="color:var(--teal-700)">مَورِد</td><td colspan="3" style="color:var(--teal-700);font-weight:600">الفئات الثلاث في منصة واحدة وطلب واحد — لا يوجد منافس يجمعها في عُمان أو الخليج.</td></tr>
      </tbody>
    </table>
    <p class="note">تغطية كاملة فقط. التفاصيل الجزئية في الجداول التالية وفي المصفوفة التفصيلية.</p>
  </section>

  ${tierTable("local")}
  ${tierTable("regional")}
  ${tierTable("global")}

  <section class="page">
    <span class="kicker">التميّز</span>
    <h2>ما يميز مَورِد</h2>
    <p class="lead">نقاط التميز مقابل أقرب منافس في كل نقطة.</p>
    <table>
      <thead><tr><th style="width:42mm">الميزة</th><th>ماذا تعني</th><th style="width:48mm">أقرب منافس</th></tr></thead>
      <tbody>${mawrid.edges.map(([a, b, c]) => `<tr><td class="name">${esc(a)}</td><td>${esc(b)}</td><td>${esc(c)}</td></tr>`).join("")}</tbody>
    </table>
    <h3>فجوات يجب سدها قبل الإطلاق</h3>
    <table>
      <thead><tr><th style="width:42mm">الفجوة</th><th>الوضع الحالي</th><th style="width:48mm">من يتفوق فيها</th></tr></thead>
      <tbody>${mawrid.gaps.map(([a, b, c]) => `<tr><td class="name">${esc(a)}</td><td>${esc(b)}</td><td>${esc(c)}</td></tr>`).join("")}</tbody>
    </table>
  </section>

  <section class="page">
    <span class="kicker">الدروس</span>
    <h2>ما نستلهمه وما نتجنبه</h2>
    <p class="lead">درس واحد إيجابي ودرس واحد سلبي من كل شركة.</p>
    <table>
      <thead><tr><th style="width:38mm">الشركة</th><th><span class="mark-take"></span>نستلهم</th><th><span class="mark-avoid"></span>نتجنب</th></tr></thead>
      <tbody>${["local", "regional", "global"]
        .map(
          (t) =>
            `<tr class="grouprow"><td colspan="3">${TIERS[t].title}<small>${TIERS[t].sub}</small></td></tr>` +
            byTier(t)
              .map((c) => `<tr><td class="name">${esc(c.name)}</td><td class="take">${esc(c.take)}</td><td class="avoid">${esc(c.avoid)}</td></tr>`)
              .join(""),
        )
        .join("")}</tbody>
    </table>
  </section>

  <section class="page">
    <span class="kicker">التوصيات</span>
    <h2>خمس توصيات للمرحلة القادمة</h2>
    <p class="lead">مستخلصة من المقارنة: ما يجب أن يحدث قبل الإطلاق الحقيقي.</p>
    <div class="grid2">${mawrid.recs
      .map(([a, b], i) => `<div class="card"><span class="n">0${i + 1}</span><h4>${esc(a)}</h4><p>${esc(b)}</p></div>`)
      .join("")}
      <div class="card" style="background:var(--navy-50);border-color:var(--navy-100)"><span class="n">الخلاصة</span><h4>الفرصة مفتوحة الآن</h4><p>المنافسون متخصصون في فئة واحدة أو موجهون للمؤسسات الكبيرة. الميزة الأوضح لمَورِد هي الجمع بين الفئات الثلاث للمنشآت في عُمان — وتبقى ميزة ما دامت مدعومة بكثافة عرض وثقة تشغيلية.</p></div>
    </div>
    <div class="rule"></div>
    <h3>المنهجية والمصادر</h3>
    <p class="note" style="font-size:8pt;margin-bottom:2mm">بحث عام على الويب حتى ${DATE}. الأرقام منقولة من إعلانات الشركات أو الصحافة ولم يُتحقق منها مستقلاً، ويُنصح بمراجعتها قبل أي استخدام خارجي. التهديد تقدير نوعي لاحتمال المنافسة المباشرة في عُمان خلال 12–24 شهراً.</p>
    <table class="src"><tbody>${sources.map(([n, u]) => `<tr><td class="name" style="width:58mm">${esc(n)}</td><td><a href="${u}">${u}</a></td></tr>`).join("")}</tbody></table>
  </section>

  <section class="page">
    <span class="kicker">ملحق</span>
    <h2>هوية التصميم المستخدمة</h2>
    <p class="lead">نفس رموز التصميم في <span dir="ltr">src/app/globals.css</span>، لتكرار هذا الشكل في أي ملف آخر.</p>
    <h3>الألوان</h3>
    <div class="swatches">
      ${[
        ["#0e2a57", "كحلي مَورِد", "العناوين ورؤوس الجداول"],
        ["#4e9e98", "أخضر مزرق", "لمسات وتمييز فقط"],
        ["#ecf6f5", "أخضر فاتح", "خلفية الشارات"],
        ["#f1f4f9", "كحلي فاتح", "صفوف المجموعات"],
        ["#f8fafc", "خلفية", "الصفوف المتبادلة"],
        ["#e5e9f0", "خط", "حدود الجداول"],
        ["#2b3648", "نص", "النص الأساسي"],
        ["#5b677a", "نص ثانوي", "الشرح والملاحظات"],
      ]
        .map(([h, n, u]) => `<div class="sw"><i style="background:${h}"></i><div><b>${n}</b><span dir="ltr">${h}</span><br>${u}</div></div>`)
        .join("")}
    </div>
    <h3>القواعد</h3>
    <table>
      <thead><tr><th style="width:40mm">العنصر</th><th>القاعدة</th></tr></thead>
      <tbody>
        <tr><td class="name">الخطوط</td><td>Readex Pro للعناوين، IBM Plex Sans Arabic للنص — بدون تقليص المسافة بين الحروف العربية</td></tr>
        <tr><td class="name">الأحجام</td><td>عنوان الغلاف 34pt · عنوان القسم 17pt · فرعي 11.5pt · نص 9.5pt · جدول 8.6pt</td></tr>
        <tr><td class="name">الجداول</td><td>رأس كحلي بنص أبيض، حد 1px #e5e9f0، زوايا 6px، صفوف متبادلة #f8fafc، الرأس يتكرر في كل صفحة</td></tr>
        <tr><td class="name">الألوان</td><td>الكحلي هو اللون الأساسي، والأخضر المزرق للمسات فقط — لا مساحات ملونة كبيرة</td></tr>
        <tr><td class="name">الشارات</td><td>مرتفع: كحلي ممتلئ · متوسط: أخضر فاتح بحد · منخفض: رمادي فاتح</td></tr>
        <tr><td class="name">التغطية</td><td>دائرة كحلية = كاملة · نصف دائرة خضراء = جزئية · شرطة = لا تغطي</td></tr>
      </tbody>
    </table>
  </section>
</body></html>`;
}

function legend() {
  return `<div class="legend"><span>${cov(2)} تغطية كاملة</span><span>${cov(1)} جزئية</span><span>${cov(0)} لا تغطي</span></div>`;
}

// ─────────────── الملف الثاني: المصفوفة التفصيلية ───────────────
function matrix() {
  let i = 0;
  const rows = ["local", "regional", "global"]
    .map(
      (t) =>
        `<tr class="grouprow"><td colspan="13">${TIERS[t].title}<small>${TIERS[t].sub} · ${byTier(t).length} شركات</small></td></tr>` +
        byTier(t)
          .map(
            (c) => `<tr>
      <td class="c" style="color:var(--subtle)">${++i}</td>
      <td class="name">${esc(c.name)}<small>${esc(c.region)}</small></td>
      <td>${esc(c.model)}</td>
      <td class="c">${cov(c.staff)}</td><td class="c">${cov(c.transport)}</td><td class="c">${cov(c.storage)}</td>
      <td>${esc(c.target)}</td><td>${esc(c.revenue)}</td>
      <td>${esc(c.strength)}</td><td>${esc(c.weakness)}</td>
      <td class="take">${esc(c.take)}</td><td class="avoid">${esc(c.avoid)}</td>
      <td class="c">${threat(c.threat)}${c.note ? `<small style="display:block;color:var(--subtle);font-size:6.8pt;margin-top:1mm">${esc(c.note)}</small>` : ""}</td>
    </tr>`,
          )
          .join(""),
    )
    .join("");

  return `${head("مَورِد — مصفوفة المنافسين التفصيلية", true)}
  <style>table{font-size:7.5pt}th{font-size:7.4pt;padding:2mm}td{padding:1.8mm 2mm}td.c,th.c{width:10mm}</style>
  <header style="display:flex;justify-content:space-between;align-items:flex-end;margin-bottom:5mm;border-bottom:1px solid var(--line);padding-bottom:3mm">
    <div><span class="kicker">مصفوفة تفصيلية · ${DATE}</span><h2 style="margin:0">مصفوفة المنافسين — ${competitors.length} شركة</h2>
    <p style="color:var(--muted);font-size:8.6pt">كل منافس في صف واحد: النموذج، التغطية، العميل، الإيراد، القوة والضعف، وما نستلهمه ونتجنبه.</p></div>
    <div style="width:46mm">${logo.replace("<svg ", '<svg style="width:100%;height:auto" ')}</div>
  </header>
  <table>
    <thead><tr>
      <th class="c">#</th><th style="width:30mm">الشركة</th><th style="width:34mm">النموذج</th>
      <th class="c">عمالة</th><th class="c">نقل</th><th class="c">تخزين</th>
      <th style="width:22mm">العميل المستهدف</th><th style="width:18mm">الإيراد</th>
      <th>القوة</th><th>الضعف</th><th><span class="mark-take"></span>نستلهم</th><th><span class="mark-avoid"></span>نتجنب</th><th class="c" style="width:15mm">التهديد</th>
    </tr></thead>
    <tbody>
      <tr class="grouprow"><td colspan="13" style="background:var(--teal-50)!important;color:var(--teal-700)">المرجع: مَورِد<small>عُمان · نموذج أولي</small></td></tr>
      <tr><td class="c">—</td><td class="name" style="color:var(--teal-700)">مَورِد<small>سلطنة عُمان</small></td>
        <td>سوق 3PL يربط الشركات بمزودين موثقين للعمالة والنقل والتخزين</td>
        <td class="c">${cov(2)}</td><td class="c">${cov(2)}</td><td class="c">${cov(2)}</td>
        <td>المنشآت الصغيرة والمتوسطة والشركات ذات الاحتياج الموسمي</td><td>عمولة 10% من المزود (تجريبي)</td>
        <td>الفئات الثلاث، سعر ظاهر قبل الطلب، مزودون موثقون</td><td>نموذج أولي: لا دفع حقيقي، لا تتبع، لا مزودون حقيقيون بعد</td>
        <td colspan="2" style="color:var(--muted)">انظر الأعمدة لكل منافس أدناه</td><td class="c">—</td></tr>
      ${rows}
    </tbody>
  </table>
  ${legend()}
  <p class="note">الأرقام منقولة من إعلانات الشركات أو الصحافة ولم يُتحقق منها مستقلاً. التهديد تقدير نوعي لاحتمال المنافسة المباشرة في عُمان خلال 12–24 شهراً. المصادر في ملف «تحليل المنافسين».</p>
</body></html>`;
}

const footer = (label) =>
  `<div style="width:100%;font-family:Arial,sans-serif;font-size:7px;color:#8a94a6;padding:0 13mm;display:flex;justify-content:space-between"><span>MAWRID · ${label} · Dec 2026</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>`;

(async () => {
  const docs = [
    { file: "mawrid-competitors-brief", html: brief(), landscape: false, label: "Competitor Analysis" },
    { file: "mawrid-competitors-matrix", html: matrix(), landscape: true, label: "Competitor Matrix" },
  ];
  const browser = await chromium.launch();
  for (const d of docs) {
    const htmlPath = path.join(OUT, `${d.file}.html`);
    fs.writeFileSync(htmlPath, d.html);
    const page = await browser.newPage();
    await page.goto("file://" + htmlPath, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    await page.pdf({
      path: path.join(OUT, `${d.file}.pdf`),
      format: "A4",
      landscape: d.landscape,
      printBackground: true,
      preferCSSPageSize: true,
      displayHeaderFooter: true,
      headerTemplate: "<span></span>",
      footerTemplate: footer(d.label),
    });
    await page.close();
    console.log("✓", d.file);
  }
  await browser.close();
})();
