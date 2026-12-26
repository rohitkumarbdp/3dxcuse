// Turns the source renders in the project folders into web copies in src/assets/work.
// Replace files in a folder with the original renders, then run: npm run images
import sharp from 'sharp';
import { readdir, mkdir, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { projects } from '../src/data/projects.js';

const MAX = 2560;
const isImage = (f) => /\.(webp|jpe?g|png|tiff?)$/i.test(f) && !f.startsWith('.');

// Film stills often carry black or white letterbox bars. Cut them only when both sides match.
async function bars(file) {
  const { data, info } = await sharp(file).rotate().flatten({ background: '#000' }).toColourspace('srgb').greyscale().resize({ width: 480 }).raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h, channels: c } = info;
  const flat = (y) => {
    let lo = 255, hi = 0;
    for (let x = 0; x < w; x++) { const v = data[(y * w + x) * c]; if (v < lo) lo = v; if (v > hi) hi = v; }
    return hi < 10 || lo > 246;
  };
  let a = 0, b = 0;
  while (a < h / 3 && flat(a)) a++;
  while (b < h / 3 && flat(h - 1 - b)) b++;
  return a > 3 && b > 3 && Math.abs(a - b) <= Math.max(3, h * 0.02) ? [(a + 1) / h, (b + 1) / h] : [0, 0];
}

const report = await Promise.all(projects.map(async (p) => {
  if (!existsSync(p.folder)) return `${p.slug}: folder "${p.folder}" not found, kept as is`;
  const files = (await readdir(p.folder)).filter(isImage).sort((x, y) => x.localeCompare(y, 'en', { numeric: true }));
  if (!files.length) return `${p.slug}: no images in "${p.folder}", kept as is`;
  const i = p.cover ? files.findIndex((f) => f.includes(p.cover)) : -1;
  if (i > 0) files.unshift(...files.splice(i, 1));
  const out = join('src/assets/work', p.slug);
  await rm(out, { recursive: true, force: true });
  await mkdir(out, { recursive: true });
  const sizes = [];
  for (const [n, f] of files.entries()) {
    const src = join(p.folder, f);
    const [t, b] = await bars(src);
    const m = await sharp(src).metadata();
    const turned = (m.orientation ?? 1) > 4, W = turned ? m.height : m.width, H = turned ? m.width : m.height;
    const top = Math.round(H * t), height = H - top - Math.round(H * b);
    const buf = await sharp(src).rotate().extract({ left: 0, top, width: W, height }).toBuffer();
    const r = await sharp(buf).resize({ width: MAX, height: MAX, fit: 'inside', withoutEnlargement: true }).webp({ quality: 86 }).toFile(join(out, String(n + 1).padStart(2, '0') + '.webp'));
    sizes.push(`${r.width}x${r.height}`);
  }
  return `${p.slug}: ${files.length} (${[...new Set(sizes)].join(', ')})`;
}));
console.log(report.join('\n'));
