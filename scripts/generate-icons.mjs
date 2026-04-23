/**
 * Genera PNGs desde los SVGs para cumplir con los criterios de instalación
 * PWA de Chrome Android (que no cuenta SVG como ícono válido).
 *
 * Corré con: node scripts/generate-icons.mjs
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const __dirname = dirname(fileURLToPath(import.meta.url));
const iconsDir = resolve(__dirname, "..", "public", "icons");

const targets = [
  { src: "icon-192.svg", png: "icon-192.png", size: 192 },
  { src: "icon-512.svg", png: "icon-512.png", size: 512 },
  { src: "icon-maskable-512.svg", png: "icon-maskable-512.png", size: 512 },
  { src: "icon-192.svg", png: "apple-touch-icon.png", size: 180 },
];

mkdirSync(iconsDir, { recursive: true });

for (const t of targets) {
  const svg = readFileSync(resolve(iconsDir, t.src));
  const out = resolve(iconsDir, t.png);
  const buffer = await sharp(svg, { density: 384 })
    .resize(t.size, t.size, { fit: "contain" })
    .png({ compressionLevel: 9 })
    .toBuffer();
  writeFileSync(out, buffer);
  console.log(`  ✓ ${t.png} (${t.size}×${t.size})`);
}

console.log("\nDone.");
