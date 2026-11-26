// Generates web logo assets from ../logo.png and prints the dominant brand colors.
// Run: node scripts/logo.mjs
import sharp from 'sharp';

const src = '../logo.png';

const { data, info } = await sharp(src).raw().toBuffer({ resolveWithObject: true });
const counts = new Map();
for (let i = 0; i < data.length; i += info.channels) {
  const r = data[i], g = data[i + 1], b = data[i + 2];
  if (r > 235 && g > 235 && b > 235) continue;
  const k = ((r >> 2) << 16) | ((g >> 2) << 8) | (b >> 2);
  counts.set(k, (counts.get(k) || 0) + 1);
}
const hex = (k) => '#' + [(k >> 16) << 2, ((k >> 8) & 255) << 2, (k & 255) << 2].map((x) => x.toString(16).padStart(2, '0')).join('');
console.log('Top colors:', [...counts].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, c]) => `${hex(k)} (${c})`).join(', '));

// Crop to content and turn the white background transparent.
const trimmed = await sharp(src).trim({ threshold: 20 }).toBuffer();
const { data: px, info: ti } = await sharp(trimmed).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
for (let i = 0; i < px.length; i += 4) {
  const m = Math.min(px[i], px[i + 1], px[i + 2]);
  if (m > 200) px[i + 3] = Math.min(px[i + 3], Math.round((255 * (255 - m)) / 55));
}
const raw = { raw: { width: ti.width, height: ti.height, channels: 4 } };
console.log('Trimmed size:', ti.width, ti.height);

await sharp(px, raw).resize({ width: 1200 }).png({ compressionLevel: 9 }).toFile('public/logo.png');
await sharp(px, raw).resize({ width: 1200 }).webp({ quality: 92 }).toFile('public/logo.webp');

// White variant (navy -> white, keep the blue spark) for dark backgrounds.
const white = Buffer.from(px);
for (let i = 0; i < white.length; i += 4) {
  if (!(white[i + 2] > white[i] + 80)) white[i] = white[i + 1] = white[i + 2] = 255;
}
await sharp(white, raw).resize({ width: 1200 }).webp({ quality: 92 }).toFile('public/logo-white.webp');
await sharp(white, raw).resize({ width: 1200 }).png({ compressionLevel: 9 }).toFile('public/logo-white.png');

// Favicon: the "DWG" mark only (left ~64% of trimmed logo).
const markW = Math.round(ti.width * 0.665);
await sharp(px, raw)
  .extract({ left: 0, top: 0, width: markW, height: ti.height })
  .resize(512, 512, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
  .png()
  .toFile('public/favicon.png');
console.log('done');
