// Flat branches drawn along the page. They grow with the scroll and open leaves as they pass.
import { $$, clamp } from './util.js';
const NS = 'http://www.w3.org/2000/svg';
const LEAF = 'M0 0C5-10 19-14 36-3C23 11 8 9 0 0Z';
const COLORS = ['#7fa04a', '#a5bd5c', '#567f3f', '#c9cf7a', '#8fae4a', '#e08a35'];
const el = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); p?.append(e); return e; };
const seeded = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;

/** Draws one branch along path d. Returns grow(0..1). */
export function branch(svg, d, { width = 5, gap = 64, size = 1, seed = 5, side = 0 } = {}) {
  svg.replaceChildren();
  const r = seeded(seed), under = el('path', { d, class: 'stem', 'stroke-width': width }, svg), top = el('path', { d, class: 'stem light', 'stroke-width': width * 0.36 }, svg);
  const L = under.getTotalLength(), shoots = [];
  for (let at = gap * 0.6, i = 0; at < L - 6; at += gap * (0.6 + r() * 0.8), i++) {
    const p = under.getPointAtLength(at), q = under.getPointAtLength(Math.min(L, at + 2)), dir = (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI, s = side || (i % 2 ? 1 : -1), a = dir + s * (32 + r() * 34);
    const g = el('g', { transform: `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${a.toFixed(1)}) scale(${(size * (0.75 + r() * 0.55)).toFixed(2)})` }, svg), b = el('g', { class: 'shoot' }, g);
    const long = r() > 0.35;
    if (long) el('path', { d: 'M0 0Q16 -5 34 1', class: 'stem', 'stroke-width': 2.4 }, b);
    const put = (x, y, t, c) => { const h = el('g', { transform: `translate(${x} ${y}) rotate(${t})` }, b), k = el('g', { class: 'leaf', style: `--d:${(0.12 + r() * 0.35).toFixed(2)}s;--s:${(3 + r() * 3).toFixed(1)}s` }, h); el('path', { d: LEAF, fill: COLORS[c] }, k); el('path', { d: 'M1 0C10-2 20-4 31-3', class: 'rib' }, k); };
    const c = () => (r() * COLORS.length) | 0;
    if (long) { put(34, 1, -4, c()); put(18, -3, -52, c()); if (r() > 0.4) put(24, -1, 44, c()); } else put(0, 0, 0, c());
    shoots.push([at / L, b]);
  }
  for (const p of [under, top]) { p.style.strokeDasharray = `${L} ${L}`; p.style.strokeDashoffset = L; }
  let was = -1;
  return (v) => {
    v = clamp(v); if (Math.abs(v - was) < 0.0005) return; was = v;
    under.style.strokeDashoffset = top.style.strokeDashoffset = L * (1 - v);
    for (const [at, b] of shoots) b.classList.toggle('on', v > at);
  };
}

/** Side branches for every [data-vines] section, one in each gutter. */
export function sideVines() {
  return $$('[data-vines]').map((box, n) => {
    const svg = el('svg', { class: 'vines', 'aria-hidden': 'true' }); box.prepend(svg);
    let grows = [];
    const draw = () => {
      const W = box.clientWidth, H = box.clientHeight, g = Math.max(14, Math.min(W * 0.05, 90)), small = W <= 800;
      svg.replaceChildren(); svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      const wave = (x, dir, r) => { let d = `M${x - dir * g} 0`, y = 0, px = x - dir * g, k = 0; while (y < H * 0.985) { const ny = Math.min(H * 0.985, y + 210 + r() * 150), nx = x + dir * (k++ % 2 ? -0.3 : 0.42) * g; d += `C${px} ${y + (ny - y) * 0.5} ${nx} ${y + (ny - y) * 0.5} ${nx} ${ny}`; y = ny; px = nx; } return d; };
      grows = [[g * 0.45, 1], [W - g * 0.45, -1]].slice(0, small ? 1 : 2).map(([x, dir], i) => branch(el('g', {}, svg), wave(x, dir, seeded(11 + n * 7 + i)), { width: small ? 3 : 6, gap: small ? 90 : 74, size: small ? 0.55 : 1.05, seed: 31 + n * 5 + i }));
    };
    draw();
    return { box, draw, tick(H) { const b = box.getBoundingClientRect(); if (b.bottom > -200 && b.top < H + 200) { const v = (H * 0.86 - b.top) / b.height; grows.forEach((f, i) => f(v - i * 0.02)); } } };
  });
}
