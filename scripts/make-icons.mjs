// Génère le logo transparent de la navbar et les icônes PWA à partir de brand-assets/ghadi-logo-main-white.png
import sharp from "sharp";
import fs from "node:fs";

const SRC = "brand-assets/ghadi-logo-main-white.png";
fs.mkdirSync("public/icons", { recursive: true });
fs.mkdirSync("public/brand", { recursive: true });

/** Fond blanc → transparent (alpha progressif pour garder l'anticrénelage). */
async function knockOutWhite(input) {
  const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) {
    const min = Math.min(data[i], data[i + 1], data[i + 2]);
    if (min > 238) data[i + 3] = 0;
    else if (min > 200) {
      const a = (238 - min) / 38; // 0..1
      data[i + 3] = Math.round(255 * a);
      // dé-multiplier le blanc pour éviter le halo clair
      for (let c = 0; c < 3; c++) data[i + c] = Math.max(0, Math.min(255, Math.round((data[i + c] - 255 * (1 - a)) / Math.max(a, 0.01))));
    }
  }
  return sharp(data, { raw: info }).png();
}

// Logo complet (pictogramme + « Ghadi ») et pictogramme seul, rognés serrés.
const full = await sharp(SRC).extract({ left: 520, top: 520, width: 560, height: 560 }).toBuffer();
const mark = await sharp(SRC).extract({ left: 520, top: 525, width: 560, height: 390 }).toBuffer();

await (await knockOutWhite(full)).trim().toFile("public/brand/ghadi-logo.png");
await (await knockOutWhite(mark)).trim().toFile("public/brand/ghadi-mark.png");

// Icônes PWA : pictogramme sur carré blanc arrondi (comme l'icône d'app de la charte), et version "maskable" plein cadre.
const markPng = await sharp("public/brand/ghadi-mark.png").toBuffer();
async function icon(size, { maskable = false } = {}) {
  const pad = maskable ? 0.24 : 0.14;
  const inner = Math.round(size * (1 - pad * 2));
  const m = await sharp(markPng).resize(inner, inner, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).toBuffer();
  const r = maskable ? 0 : Math.round(size * 0.22);
  const bg = Buffer.from(`<svg width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${r}" fill="#FFFFFF"/></svg>`);
  return sharp(bg).composite([{ input: m, gravity: "center" }]).png();
}
for (const s of [192, 512]) {
  await (await icon(s)).toFile(`public/icons/icon-${s}.png`);
  await (await icon(s, { maskable: true })).toFile(`public/icons/maskable-${s}.png`);
}
await (await icon(180, { maskable: true })).toFile("public/icons/apple-touch-icon.png");
await (await icon(48)).toFile("app/icon.png");
await sharp("brand-assets/ghadi-promo-route.png").resize(1200, 630, { fit: "cover", position: "top" }).jpeg({ quality: 82 }).toFile("public/brand/og.jpg");
console.log("Icônes générées.");
