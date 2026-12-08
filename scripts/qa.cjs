/*
  مَورِد — اختبار شامل للواجهة في متصفح حقيقي (Playwright).
  التشغيل:  npm run build && npm start   ثم في طرفية أخرى:  npm run qa
  المتغيرات: BASE (افتراضياً http://localhost:3000)، SHOTS (مجلد لحفظ لقطات الشاشة، اختياري).
  يتطلب Playwright مثبتاً (npx playwright install chromium) — لا يُضاف كاعتمادية للمشروع.

  يغطي: مسار العميل → المزود → الدفع التجريبي → الإتمام → التقييم، الأيام المحجوبة، المحادثة،
  الإلغاء والاسترداد عبر الإدارة، اعتماد مزود وخدمة، بقاء البيانات بعد إعادة التحميل،
  التخطيط بالعربية والإنجليزية على الكمبيوتر والجوال، تقليل الحركة، تنظيف حلقات الرسم،
  لوحة المفاتيح والتركيز، وأخطاء الطرفية.
*/
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const BASE = process.env.BASE || "http://localhost:3000";
const SHOTS = process.env.SHOTS || "";
const results = [];
const consoleErrors = [];

async function step(name, fn) {
  const t0 = Date.now();
  try {
    await fn();
    results.push({ name, ok: true, ms: Date.now() - t0 });
    console.log(`  ✓ ${name}`);
  } catch (e) {
    results.push({ name, ok: false, ms: Date.now() - t0, error: String(e.message || e).split("\n")[0] });
    console.log(`  ✗ ${name}\n      ${String(e.message || e).split("\n")[0]}`);
  }
}

function expect(cond, msg) {
  if (!cond) throw new Error(msg);
}

async function shot(page, name) {
  if (!SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: path.join(SHOTS, name + ".png") });
}

function watch(page, label) {
  page.on("console", (m) => {
    // صفحة 404 المقصودة في الاختبار تُنتج خطأ تحميل متوقعاً
    if (m.type() === "error" && !(page.url().includes("nope-404") && m.text().includes("404"))) consoleErrors.push(`[${label}] ${m.text()}`);
  });
  page.on("pageerror", (e) => consoleErrors.push(`[${label}] ${e.message}`));
}

/** عدّاد requestAnimationFrame لقياس حلقات الرسم */
const RAF_COUNTER = () => {
  const raf = window.requestAnimationFrame.bind(window);
  window.__raf = 0;
  window.requestAnimationFrame = (cb) => {
    window.__raf++;
    return raf(cb);
  };
};

async function rafRate(page, ms = 1000) {
  const a = await page.evaluate(() => window.__raf);
  await page.waitForTimeout(ms);
  const b = await page.evaluate(() => window.__raf);
  return ((b - a) * 1000) / ms;
}

async function overflow(page) {
  return page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
}

async function canvasHasInk(page, selector = "canvas") {
  return page.evaluate((sel) => {
    const list = [...document.querySelectorAll(sel)].filter((c) => c.width > 0 && c.getBoundingClientRect().width > 0);
    return list.some((c) => {
      const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
      for (let i = 3; i < d.length; i += 16) if (d[i] > 0) return true;
      return false;
    });
  }, selector);
}

const dialog = (page) => page.getByRole("dialog");
/** الإشعار يظهر مرتين: مرئياً وفي منطقة قارئ الشاشة — نكتفي بالأول */
const toast = (page, text) => page.getByText(text).first().waitFor();

(async () => {
  const browser = await chromium.launch();
  console.log(`\nMAWRID QA → ${BASE}\n`);

  /* ———————— 1. الصفحة التعريفية ———————— */
  console.log("Landing");
  for (const [lang, vp] of [["ar", { width: 1440, height: 900 }], ["en", { width: 1440, height: 900 }], ["ar", { width: 390, height: 844 }], ["en", { width: 390, height: 844 }]]) {
    const ctx = await browser.newContext({ viewport: vp, hasTouch: vp.width < 500 });
    const page = await ctx.newPage();
    watch(page, `landing-${lang}-${vp.width}`);
    await page.addInitScript((l) => localStorage.setItem("mawrid-lang", l), lang);
    await page.addInitScript(RAF_COUNTER);
    await step(`landing ${lang} ${vp.width}px: renders, correct direction, no horizontal overflow`, async () => {
      await page.goto(BASE + "/", { waitUntil: "networkidle" });
      await page.waitForTimeout(1500);
      const dir = await page.evaluate(() => document.documentElement.dir);
      expect(dir === (lang === "ar" ? "rtl" : "ltr"), `dir is ${dir}`);
      expect((await overflow(page)) <= 0, "horizontal overflow");
      expect(await canvasHasInk(page), "network canvas did not draw");
      await shot(page, `landing-${lang}-${vp.width}`);
    });
    if (vp.width > 500) {
      await step(`landing ${lang}: network animates while visible, stops off-screen`, async () => {
        const on = await rafRate(page);
        // أول موضع بعد البطل لا يقترب فيه أي canvas من الشاشة (هامش أكبر من rootMargin = 120px)
        await page.evaluate(() => {
          const vh = window.innerHeight;
          const canvases = [...document.querySelectorAll("canvas")].map((c) => {
            const r = c.getBoundingClientRect();
            return [r.top + scrollY, r.bottom + scrollY];
          });
          for (let y = vh; y < document.body.scrollHeight; y += 50)
            if (canvases.every(([t, b]) => b < y - 160 || t > y + vh + 160)) return window.scrollTo({ top: y, behavior: "instant" });
          throw new Error("no canvas-free scroll position");
        });
        await page.waitForTimeout(600);
        const off = await rafRate(page);
        expect(on > 30, `rAF while visible = ${on.toFixed(0)}/s`);
        expect(off < on, `rAF did not drop off-screen (${on.toFixed(0)} → ${off.toFixed(0)})`);
      });
    }
    await ctx.close();
  }

  await step("landing: reduced motion draws a still frame without a render loop", async () => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
    const page = await ctx.newPage();
    watch(page, "landing-reduced");
    await page.addInitScript(RAF_COUNTER);
    await page.goto(BASE + "/", { waitUntil: "networkidle" });
    await page.waitForTimeout(1200);
    expect(await canvasHasInk(page), "no still frame drawn");
    const rate = await rafRate(page, 1500);
    expect(rate < 5, `rAF under reduced motion = ${rate.toFixed(1)}/s`);
    await ctx.close();
  });

  await step("landing: keyboard — skip link is first, service tabs respond to arrow keys", async () => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.addInitScript(() => localStorage.setItem("mawrid-lang", "en"));
    await page.goto(BASE + "/", { waitUntil: "networkidle" });
    await page.keyboard.press("Tab");
    const first = await page.evaluate(() => document.activeElement?.textContent);
    expect(/Skip to content/.test(first || ""), `first focus: ${first}`);
    await page.getByRole("tab", { name: /Workforce/ }).focus();
    await page.keyboard.press("ArrowDown");
    const sel = await page.getByRole("tab", { selected: true }).textContent();
    expect(/Transport/.test(sel || ""), `selected after ArrowDown: ${sel}`);
    await ctx.close();
  });

  await step("full screen button enters and exits full screen (landing and platform)", async () => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    watch(page, "fullscreen");
    await page.addInitScript(() => localStorage.setItem("mawrid-lang", "en"));
    await page.goto(BASE + "/", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "Full screen" }).click();
    await page.waitForFunction(() => !!document.fullscreenElement);
    await page.getByRole("button", { name: "Exit full screen" }).click();
    await page.waitForFunction(() => !document.fullscreenElement);
    await page.goto(BASE + "/explore", { waitUntil: "networkidle" });
    await page.waitForURL(/\/login\?next=/);
    await page.getByLabel("Your name").fill("Booth demo");
    await page.getByRole("button", { name: /Continue/ }).click();
    await page.waitForURL(/\/explore$/);
    expect((await page.getByRole("button", { name: "Full screen" }).count()) > 0, "no full screen button in the platform header");
    await ctx.close();
  });

  await step("landing: coverage map — draws, selects cities, filters by category", async () => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    watch(page, "coverage");
    await page.addInitScript(() => localStorage.setItem("mawrid-lang", "en"));
    await page.goto(BASE + "/", { waitUntil: "networkidle" });
    await page.evaluate(() => document.getElementById("coverage").scrollIntoView({ behavior: "instant" }));
    await page.waitForTimeout(1500);
    expect(await canvasHasInk(page, "#coverage canvas"), "map canvas did not draw");
    const map = page.locator("#coverage");
    await map.getByRole("button", { name: /^Nizwa/ }).click();
    await map.getByRole("heading", { name: "Nizwa" }).waitFor();
    expect(await map.getByText("Flatbed truck").isVisible(), "Nizwa card does not list its published resource");
    // نزوى فيها مورد نقل فقط: تصفية التخزين تفرغ البطاقة وتعرض دعوة المزودين
    await map.getByRole("button", { name: "Storage", exact: true }).click();
    await map.getByRole("link", { name: "Join as a provider" }).waitFor();
    await map.getByRole("button", { name: /^Muscat/ }).click();
    await map.getByText("Flexible storage space").waitFor();
    const href = await map.getByRole("link", { name: /Browse resources in Muscat/ }).getAttribute("href");
    expect(decodeURIComponent(href || "").includes("/explore?city=Muscat&type=storage"), `browse link: ${href}`);
    await ctx.close();
  });

  await step("landing: estimate — unit price × quantity × days, carried into the request link", async () => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    watch(page, "estimate");
    await page.addInitScript(() => localStorage.setItem("mawrid-lang", "en"));
    await page.goto(BASE + "/", { waitUntil: "networkidle" });
    const est = page.locator("#estimate");
    await est.scrollIntoViewIfNeeded();
    await est.getByText("Forklift operator").click();
    for (const [name, n] of [["Workers", 12], ["Duration", 10]]) {
      const r = est.getByLabel(name, { exact: true });
      await r.focus();
      await page.keyboard.press("Home");
      for (let i = 1; i < n; i++) await page.keyboard.press("ArrowRight");
    }
    await page.waitForTimeout(1500);
    const total = await est.locator('[aria-live="polite"]').first().textContent();
    expect(/^3,120\.000 OMR$/.test((total || "").trim()), `total shown: ${total} (expected 26 × 12 × 10 = 3,120.000 OMR)`);
    expect(await canvasHasInk(page, "#estimate canvas"), "unit grid did not draw");
    const href = await est.getByRole("link", { name: /Request with these details/ }).getAttribute("href");
    expect(decodeURIComponent(href || "").includes("/resources/request?id=r2&qty=12&days=10"), `request link: ${href}`);
    await ctx.close();
  });

  /* ———————— 2. رحلة كاملة عبر الأدوار ———————— */
  console.log("\nEnd-to-end workflow (English, desktop)");
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  watch(page, "flow");
  await page.addInitScript(() => localStorage.setItem("mawrid-lang", "en"));
  let ref = "";

  await step("protected page redirects to login and returns after sign-in", async () => {
    await page.goto(BASE + "/explore", { waitUntil: "networkidle" });
    await page.waitForURL(/\/login\?next=/);
    await page.getByLabel("Your name").fill("Sara Al-Busaidi");
    await page.getByRole("button", { name: /Continue/ }).click();
    await page.waitForURL(/\/explore$/);
    await page.getByRole("heading", { name: "Browse resources" }).waitFor();
  });

  await step("explore: filters live in the URL and narrow results", async () => {
    await page.getByRole("button", { name: /^Shipping/ }).first().click();
    await page.waitForURL(/type=shipping/);
    const cards = await page.locator("article").count();
    expect(cards === 9, `expected 9 transport resources, got ${cards}`);
    await page.getByPlaceholder("Search by name, provider or city").fill("Refrigerated");
    await page.waitForURL(/q=Refrigerated/);
    expect((await page.locator("article").count()) === 3, "search did not narrow to the 3 refrigerated trucks");
    await page.goto(BASE + "/explore?type=storage", { waitUntil: "networkidle" });
    expect((await page.locator("article").count()) === 9, "deep link type=storage");
  });

  await step("request flow: quantity and duration prefill from the estimate link, clamped to limits", async () => {
    await page.goto(BASE + "/resources/request?id=r2&qty=12&days=10", { waitUntil: "networkidle" });
    const nums = page.locator('input[type="number"]');
    expect((await nums.nth(0).inputValue()) === "12" && (await nums.nth(1).inputValue()) === "10", "prefill not applied");
    await page.goto(BASE + "/resources/request?id=r2&qty=999&days=x", { waitUntil: "networkidle" });
    expect((await nums.nth(0).inputValue()) === "99" && (await nums.nth(1).inputValue()) === "1", "prefill not clamped");
  });

  await step("request flow: blocked provider days are refused inline", async () => {
    await page.goto(BASE + "/resources/request?id=r1", { waitUntil: "networkidle" });
    const d = new Date();
    d.setDate(d.getDate() + 9);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    await page.locator('input[type="date"]').fill(iso);
    await page.getByText(/blocked/i).first().waitFor();
    await page.getByRole("button", { name: "Continue" }).first().click();
    await page.getByText("Request details").first().waitFor();
    expect(!(await page.getByRole("button", { name: /Send request/ }).isVisible()), "advanced despite blocked dates");
  });

  await step("request flow: details → review → acknowledgement → success", async () => {
    await page.goto(BASE + "/resources/request?id=r3", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "Increase Number of shipments" }).click();
    await page.getByRole("button", { name: "3 days", exact: true }).click();
    await page.getByRole("button", { name: "Tomorrow" }).click();
    const total = await page.locator("aside").getByText(/OMR/).last().textContent();
    expect(/252\.000/.test(total || ""), `live total is ${total} (expected 42 × 2 × 3 = 252.000)`);
    await shot(page, "flow-request-step1");
    await page.getByRole("button", { name: "Continue" }).first().click();
    await page.getByRole("button", { name: /Send request/ }).first().click();
    await page.getByText("Please confirm to continue.").waitFor();
    await page.getByText(/I understand this is a demo request/).click();
    await page.getByRole("button", { name: /Send request/ }).first().click();
    await page.getByRole("heading", { name: "Your request was sent" }).waitFor({ timeout: 5000 });
    ref = ((await page.getByText(/^MW-\d+$/).textContent()) || "").trim();
    expect(/^MW-\d+$/.test(ref), `no reference (${ref})`);
    await shot(page, "flow-request-success");
  });

  await step("provider accepts the new request from the list", async () => {
    await page.getByRole("button", { name: /Try the provider side/ }).click();
    await page.waitForURL(/\/provider\/orders/);
    await page.locator("tr", { hasText: ref }).getByRole("button", { name: "Accept" }).click();
    await toast(page, `${ref} accepted`);
    await shot(page, "flow-provider-orders");
  });

  await step("customer records a demo payment; Escape restores focus to the trigger", async () => {
    await page.goto(BASE + `/orders/view?id=${ref}`, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /Act as the customer/ }).click();
    const pay = page.getByRole("button", { name: "Pay (demo)" });
    await pay.click();
    await dialog(page).getByText("No payment gateway is connected").waitFor();
    await page.keyboard.press("Escape");
    await dialog(page).waitFor({ state: "detached" });
    const focused = await page.evaluate(() => document.activeElement?.textContent);
    expect(/Pay \(demo\)/.test(focused || ""), `focus returned to: ${focused}`);
    await pay.click();
    await dialog(page).getByRole("button", { name: "Record payment (demo)" }).click();
    await toast(page, "Demo payment recorded");
    await page.getByText("In progress").first().waitFor();
  });

  await step("provider marks the request completed (with confirmation)", async () => {
    await page.getByRole("button", { name: "Provider", exact: true }).first().click();
    await page.waitForURL(/\/provider$/);
    await page.locator("div", { hasText: ref }).getByRole("button", { name: "Mark completed" }).first().click();
    await dialog(page).getByRole("button", { name: "Mark completed" }).click();
    await toast(page, "Request completed");
  });

  await step("customer rates the completed request", async () => {
    await page.getByRole("button", { name: "Customer", exact: true }).first().click();
    await page.waitForURL(/\/dashboard/);
    await page.getByRole("button", { name: "Rate service" }).first().click();
    await dialog(page).getByRole("button", { name: "5 / 5" }).click();
    await dialog(page).getByRole("button", { name: "Submit review" }).click();
    await toast(page, "your review was sent");
  });

  await step("timeline shows the full status history and the recorded rating", async () => {
    await page.goto(BASE + `/orders/view?id=${ref}`, { waitUntil: "networkidle" });
    await page.getByText("Customer rating: 5 of 5").waitFor();
    for (const label of ["Request sent", "Provider confirmed", "Payment recorded (demo)", "Service completed"]) await page.getByText(label, { exact: true }).first().waitFor();
    await shot(page, "flow-order-completed");
  });

  await step("messages: send a message inside the request", async () => {
    await page.goto(BASE + `/messages/view?id=${ref}`, { waitUntil: "networkidle" });
    await page.getByPlaceholder("Write a message…").fill("Loading bay 3, please.");
    await page.getByRole("button", { name: "Send" }).click();
    await page.getByText("Loading bay 3, please.").first().waitFor();
  });

  await step("cancelling a paid request opens a refund that admin approves", async () => {
    await page.goto(BASE + "/orders/view?id=MW-1041", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "Cancel & request refund" }).click();
    await dialog(page).getByLabel(/reason/i).fill("Schedule changed");
    await dialog(page).getByRole("button", { name: "Request refund" }).click();
    await toast(page, "Refund request sent to admin");
    await page.goto(BASE + "/admin/disputes", { waitUntil: "networkidle" });
    await page.getByText("Demo admin console without authentication").waitFor();
    await page.getByRole("button", { name: "Approve refund" }).first().click();
    await dialog(page).getByRole("button", { name: "Approve refund" }).click();
    await toast(page, "Decision recorded");
    await page.goto(BASE + "/orders/view?id=MW-1041", { waitUntil: "networkidle" });
    await page.getByText("Refunded").first().waitFor();
  });

  await step("admin: rejecting requires a reason; approving a provider then its service publishes it", async () => {
    await page.goto(BASE + "/admin/providers", { waitUntil: "networkidle" });
    await page.locator("tr", { hasText: "Sanad Resources" }).getByRole("button", { name: "Reject" }).click();
    await dialog(page).getByRole("button", { name: "Reject" }).click();
    await dialog(page).getByText(/Add a reason/).waitFor();
    await page.keyboard.press("Escape");
    await page.locator("tr", { hasText: "Sanad Resources" }).getByRole("button", { name: "Approve" }).click();
    await dialog(page).getByRole("button", { name: "Approve" }).click();
    await toast(page, "Provider approved");
    await page.goto(BASE + "/admin/resources", { waitUntil: "networkidle" });
    await page.locator("tr", { hasText: "Logistics support crew" }).getByRole("button", { name: "Approve" }).click();
    await toast(page, "Service approved and published");
    await shot(page, "flow-admin-resources");
    await page.goto(BASE + "/explore?q=" + encodeURIComponent("Logistics support"), { waitUntil: "networkidle" });
    expect((await page.locator("article").count()) === 1, "approved service not visible in explore");
  });

  await step("admin reports and audit log reflect the activity", async () => {
    await page.goto(BASE + "/admin/reports", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "Show as table" }).first().click();
    await page.getByRole("table").first().waitFor();
    await page.goto(BASE + "/admin/audit", { waitUntil: "networkidle" });
    await page.getByText("order.refunded").first().waitFor();
    await page.getByText("provider.approved").first().waitFor();
  });

  await step("demo data persists across a full reload", async () => {
    await page.reload({ waitUntil: "networkidle" });
    await page.goto(BASE + `/orders/view?id=${ref}`, { waitUntil: "networkidle" });
    await page.getByText("Completed").first().waitFor();
  });

  await step("command palette opens with Ctrl+K and navigates by keyboard", async () => {
    await page.keyboard.press("Control+k");
    await page.getByRole("combobox").fill("settings");
    await page.keyboard.press("Enter");
    await page.waitForURL(/\/admin\/settings/);
  });

  await step("no render loop survives navigating away from canvas pages", async () => {
    await page.addInitScript(RAF_COUNTER);
    await page.goto(BASE + "/login", { waitUntil: "networkidle" });
    await page.waitForTimeout(500);
    await page.goto(BASE + "/admin/settings", { waitUntil: "networkidle" });
    await page.waitForTimeout(800);
    const rate = await rafRate(page, 1200);
    expect(rate < 5, `rAF on a page without canvas = ${rate.toFixed(1)}/s`);
  });
  await ctx.close();

  /* ———————— 3. التخطيط على الجوال وبالعربية ———————— */
  console.log("\nLayout (no horizontal overflow)");
  const pages = ["/dashboard", "/explore", "/resources/view?id=r3", "/resources/request?id=r3", "/orders", "/orders/view?id=MW-1041", "/messages", "/messages/view?id=MW-1041", "/account", "/policies", "/provider", "/provider/orders", "/provider/resources", "/provider/calendar", "/provider/documents", "/provider/settlements", "/provider/reviews", "/admin", "/admin/providers", "/admin/resources", "/admin/users", "/admin/orders", "/admin/payments", "/admin/disputes", "/admin/reports", "/admin/audit", "/admin/settings", "/login", "/nope-404"];
  for (const [lang, vp] of [["ar", { width: 390, height: 844 }], ["en", { width: 360, height: 780 }], ["ar", { width: 1280, height: 800 }]]) {
    const c = await browser.newContext({ viewport: vp });
    const p = await c.newPage();
    watch(p, `layout-${lang}-${vp.width}`);
    await p.addInitScript((l) => {
      localStorage.setItem("mawrid-lang", l);
      if (!sessionStorage.getItem("seeded")) {
        sessionStorage.setItem("seeded", "1");
        localStorage.removeItem("mawrid-demo-v2");
        localStorage.setItem("mawrid-demo-v1", JSON.stringify({ session: { authenticated: true, role: "client", providerId: "p2", name: "Sara" } }));
      }
    }, lang);
    const bad = [];
    for (const url of pages) {
      await p.goto(BASE + url, { waitUntil: "networkidle" });
      await p.waitForTimeout(350);
      const o = await overflow(p);
      if (o > 0) bad.push(`${url} (+${o}px)`);
      if (vp.width < 500 && ["/dashboard", "/resources/request?id=r3", "/provider/calendar", "/admin/orders", "/messages/view?id=MW-1041"].includes(url)) await shot(p, `mobile-${lang}${url.replace(/\//g, "-")}`);
      if (vp.width > 500 && ["/dashboard", "/admin", "/provider", "/admin/reports", "/orders/view?id=MW-1041"].includes(url)) await shot(p, `desktop-${lang}${url.replace(/\//g, "-")}`);
    }
    await step(`${lang} ${vp.width}px: ${pages.length} pages without horizontal overflow`, async () => expect(!bad.length, bad.join(", ")));
    await c.close();
  }

  await browser.close();

  const failed = results.filter((r) => !r.ok);
  const errs = [...new Set(consoleErrors)];
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  console.log(errs.length ? `Console errors (${errs.length}):\n  ${errs.slice(0, 20).join("\n  ")}` : "Console errors: none");
  if (SHOTS) fs.writeFileSync(path.join(SHOTS, "qa-results.json"), JSON.stringify({ results, consoleErrors: errs }, null, 2));
  process.exit(failed.length || errs.length ? 1 : 0);
})();
