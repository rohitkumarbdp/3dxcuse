// Flat branches drawn along the page. They grow with the scroll and open leaves as they pass.
import { $$, clamp } from './util.js';
const NS = 'http://www.w3.org/2000/svg';
const LEAF = 'M0 0C5-10 19-14 36-3C23 11 8 9 0 0Z';
const COLORS = ['#7fa04a', '#a5bd5c', '#567f3f', '#c9cf7a', '#8fae4a', '#e08a35'];
const el = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); p?.append(e); return e; };
const seeded = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;

/** Draws one branch along path d. Returns grow(0..1). */
export function branch(svg, d, { width = 5, gap = 64, size = 1, seed = 5, side = 0, taper = null } = {}) {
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
  if (taper) return tapered(under, top, L, taper, shoots);
  for (const p of [under, top]) { p.style.strokeDasharray = `${L} ${L}`; p.style.strokeDashoffset = L; }
  let was = -1;
  return (v) => {
    v = clamp(v); if (Math.abs(v - was) < 0.0005) return; was = v;
    under.style.strokeDashoffset = top.style.strokeDashoffset = L * (1 - v);
    for (const [at, b] of shoots) b.classList.toggle('on', v > at);
  };
}

// Wood that is thick where it starts and always ends in a fine tip, however far it has grown
function tapered(under, top, L, [w0, w1], shoots) {
  const n = Math.max(8, Math.round(L / 16)), P = Array.from({ length: n + 1 }, (_, i) => under.getPointAtLength((L * i) / n));
  const N = P.map((_, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n, i + 1)], l = Math.hypot(b.x - a.x, b.y - a.y) || 1; return [-(b.y - a.y) / l, (b.x - a.x) / l]; });
  for (const p of [under, top]) p.style.stroke = 'none';
  under.style.fill = '#5d432e'; top.style.fill = '#a37c55';
  const shape = (v, a, b) => {
    const tip = v * n, left = [], right = [];
    const put = (x, y, q, i) => { const w = Math.min((w0 + (w1 - w0) * (i / n)) / 2, 0.4 + (tip - i) * 0.75) * (1 + Math.sin(i * 0.9) * 0.06); left.push(`${(x + q[0] * w * a).toFixed(1)} ${(y + q[1] * w * a).toFixed(1)}`); right.unshift(`${(x + q[0] * w * b).toFixed(1)} ${(y + q[1] * w * b).toFixed(1)}`); };
    const m = Math.floor(tip); for (let i = 0; i <= m; i++) put(P[i].x, P[i].y, N[i], i);
    if (m < n) { const f = tip - m; put(P[m].x + (P[m + 1].x - P[m].x) * f, P[m].y + (P[m + 1].y - P[m].y) * f, N[m], tip); }
    return `M${left.concat(right).join('L')}Z`;
  };
  let was = -1;
  return (v) => {
    v = clamp(v); if (Math.abs(v - was) < 0.0003) return; was = v;
    under.setAttribute('d', v ? shape(v, 1, -1) : 'M0 0'); top.setAttribute('d', v ? shape(v, 0.1, -0.62) : 'M0 0');
    for (const [at, b] of shoots) b.classList.toggle('on', v > at);
  };
}

/** The films hang from one trunk that grows down the page and sends out a limb for each film. */
export function filmTree(R, svg) {
  const W = R.clientWidth, H = R.clientHeight, small = W <= 800, films = $$('.film', R), top = small ? -84 : -190;
  svg.replaceChildren(); svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const cx = small ? 8 : W / 2, X = (y) => cx + Math.sin(y / 210) * (small ? 2 : 15) + Math.sin(y / 97 + 1) * (small ? 1 : 5), drop = small ? 40 : 95;
  const spots = films.map((f, i) => { const x = f.offsetLeft, w = f.offsetWidth, ly = f.offsetTop - (small ? 32 : 48), dir = small || x + w / 2 > cx ? 1 : -1; return { f, ly, j: ly - drop, dir, end: dir > 0 ? Math.min(W - 6, x + w + 40) : Math.max(6, x - 40), i }; });
  const end = Math.max(...spots.map((s) => s.j)) + (small ? 60 : 150);
  // Limbs first, so the trunk covers the place where they begin
  const limbs = spots.map(({ f, ly, j, dir, end: e, i }) => {
    const x = X(j), r = small ? 26 : 90, a = x + dir * r, l = e - a;
    const d = `M${x} ${j}C${x} ${j + drop * 0.62} ${x + dir * r * 0.35} ${ly + 5} ${a} ${ly + 5}C${a + l * 0.2} ${ly + 5} ${a + l * 0.28} ${ly - 9} ${a + l * 0.5} ${ly - 5}S${a + l * 0.8} ${ly + 9} ${e} ${ly - 8}`;
    return { f, j, grow: branch(el('g', {}, svg), d, { gap: small ? 50 : 58, size: small ? 0.7 : 1, seed: 23 + i * 7, taper: small ? [7, 2.5] : [15, 4] }) };
  });
  // The trunk reaches in from the edge of the screen, bends beside the heading and then runs down
  const sx = small ? -30 : (innerWidth + W) / 2 + 40, sy = top - (small ? 60 : 170), ex = X(top), lead = [];
  for (let i = 0; i <= 24; i++) { const t = i / 24, u = 1 - t, c = u * u * u, e = 3 * u * u * t, f = 3 * u * t * t, g = t * t * t; lead.push([c * sx + e * (sx + (ex - sx) * 0.45) + f * ex + g * ex, c * sy + e * (sy + (small ? 4 : -34)) + f * (top - (small ? 40 : 130)) + g * top]); }
  const long = lead.reduce((n, p, i) => n + (i ? Math.hypot(p[0] - lead[i - 1][0], p[1] - lead[i - 1][1]) : 0), 0), part = long / (long + end - top);
  let d = 'M' + lead.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('L'); for (let y = top + 24; y < end; y += 24) d += `L${X(y).toFixed(1)} ${y}`;
  const trunk = branch(el('g', {}, svg), d, { gap: small ? 150 : 120, size: small ? 0.5 : 0.9, seed: 41, taper: small ? [9, 4] : [24, 10] });
  return (line) => { trunk(line < top ? part * clamp(1 - (top - line) / (small ? 120 : 380)) : part + ((1 - part) * (line - top)) / (end - top)); for (const b of limbs) { const v = clamp((line - b.j) / (small ? 190 : 330)); b.grow(v); b.f.classList.toggle('in', v > 0.8); } };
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
