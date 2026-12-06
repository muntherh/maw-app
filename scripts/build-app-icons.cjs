// يولّد أيقونات التطبيق من الشعار السداسي (public/brand/mawrid-mark.svg):
// - public/brand/icon-192.png و icon-maskable-512.png للويب (manifest)
// - assets/icon.png (1024 بلا شفافية، يشترطها App Store) و assets/splash*.png لـ `npx @capacitor/assets generate`
// - ios/App/App/Assets.xcassets: أيقونة التطبيق 1024 وشاشة البداية (فاتحة + داكنة) إن وُجد مشروع iOS
// التشغيل: node scripts/build-app-icons.cjs
const fs = require("node:fs");
const path = require("node:path");
const sharp = require("sharp");

const root = path.join(__dirname, "..");
const MARK = path.join(root, "public/brand/mawrid-mark.svg");
const MARK_LIGHT = path.join(root, "public/brand/mawrid-mark-light.svg"); // للخلفية الكحلية
const WHITE = { r: 255, g: 255, b: 255, alpha: 1 };
const NAVY = { r: 14, g: 42, b: 87, alpha: 1 };

async function square(size, markRatio, bg, out, mark = MARK) {
  const inner = Math.round(size * markRatio);
  const logo = await sharp(mark, { density: 600 }).resize(inner, inner, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
  let img = sharp({ create: { width: size, height: size, channels: 4, background: bg } }).composite([{ input: logo, gravity: "center" }]);
  if (bg.alpha === 1) img = sharp(await img.png().toBuffer()).flatten({ background: bg }).removeAlpha();
  await img.png().toFile(path.join(root, out));
  console.log("✓", out);
}

(async () => {
  await square(192, 0.74, WHITE, "public/brand/icon-192.png");
  await square(512, 0.56, WHITE, "public/brand/icon-maskable-512.png"); // داخل منطقة الأمان 80%
  await square(1024, 0.62, WHITE, "assets/icon-only.png");
  await square(1024, 0.62, WHITE, "assets/icon-foreground.png");
  await sharp({ create: { width: 1024, height: 1024, channels: 3, background: WHITE } }).png().toFile(path.join(root, "assets/icon-background.png"));
  await square(2732, 0.16, WHITE, "assets/splash.png");
  await square(2732, 0.16, NAVY, "assets/splash-dark.png", MARK_LIGHT);

  const xc = path.join(root, "ios/App/App/Assets.xcassets");
  if (!fs.existsSync(xc)) return;
  fs.copyFileSync(path.join(root, "assets/icon-only.png"), path.join(xc, "AppIcon.appiconset/AppIcon-512@2x.png"));
  const splash = path.join(xc, "Splash.imageset");
  for (const f of fs.readdirSync(splash)) if (f.endsWith(".png")) fs.rmSync(path.join(splash, f));
  fs.copyFileSync(path.join(root, "assets/splash.png"), path.join(splash, "splash.png"));
  fs.copyFileSync(path.join(root, "assets/splash-dark.png"), path.join(splash, "splash-dark.png"));
  const dark = [{ appearance: "luminosity", value: "dark" }];
  fs.writeFileSync(
    path.join(splash, "Contents.json"),
    JSON.stringify(
      {
        images: [
          { idiom: "universal", filename: "splash.png" },
          { idiom: "universal", filename: "splash-dark.png", appearances: dark },
        ],
        info: { version: 1, author: "xcode" },
      },
      null,
      2,
    ) + "\n",
  );
  console.log("✓ ios/App/App/Assets.xcassets (AppIcon + Splash)");
})();
