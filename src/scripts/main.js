import { $, $$, calm, clamp, span, isSmall } from './util.js';
import { branch, sideVines } from './vines.js';

const root = document.documentElement;
root.classList.add('js');
let view = 'home', forest = null, snap = 1, letters = [], stops = [], vines = [], path = null, hang = null, io;
const mouse = { x: innerWidth * 0.7, y: innerHeight * 0.4, sway: 0, on: 0 };

// ---------- Films ----------
function play(b) {
  const d = $('#player'), f = document.createElement('iframe');
  f.src = `https://www.youtube-nocookie.com/embed/${b.dataset.yt}?autoplay=1&rel=0`;
  f.title = b.dataset.title; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin';
  $('.screen', d).replaceChildren(f); d.showModal();
  d.addEventListener('close', () => $('.screen', d).replaceChildren(), { once: true });
}

// ---------- Letters ----------
function split(e) {
  const t = e.textContent;
  e.innerHTML = '';
  const sr = document.createElement('span'), vis = document.createElement('span');
  sr.className = 'sr'; sr.textContent = t; vis.setAttribute('aria-hidden', 'true');
  t.split(' ').forEach((w, i) => {
    if (i) vis.append(' ');
    const s = document.createElement('span'); s.className = 'w';
    for (const c of w) { const l = document.createElement('span'); l.className = 'ch'; l.textContent = c; s.append(l); }
    vis.append(s);
  });
  e.append(sr, vis);
  return { e, c: $$('.ch', e).map((s) => ({ s, w: 100 })) };
}

// ---------- CV branch, and the branch the films hang from ----------
function drawPath() {
  const p = $('#path'); if (!p || !p.clientWidth) return;
  let d = '', q;
  stops.forEach((s) => {
    // down the left edge of each stop, then across in the gap, so the branch never crosses text
    const x = s.offsetLeft + 11, y = s.offsetTop + 18, m = q && (q[1] + y) / 2;
    d += q ? `L${q[0]} ${q[1]}C${q[0]} ${m} ${x} ${m} ${x} ${y}` : `M${x} ${y - 90}Q${x - 26} ${y - 40} ${x} ${y}`; q = [x, s.offsetTop + s.offsetHeight + 6];
  });
  path = branch($('#line'), `${d}L${q[0]} ${q[1]}`, { width: isSmall() ? 4 : 7, gap: isSmall() ? 120 : 92, size: isSmall() ? 0.6 : 1, seed: 17, side: 1 });
}
function drawHang() {
  const R = $('#reel'), svg = $('#hang'); hang = null; if (!R || !svg) return;
  const W = R.scrollWidth; svg.setAttribute('viewBox', `0 0 ${W} 60`); svg.style.width = W + 'px';
  let d = 'M-20 34', x = -20; for (let i = 0; x < W + 20; i++) { const n = x + 330; d += `C${x + 110} ${i % 2 ? 44 : 14} ${n - 110} ${i % 2 ? 42 : 12} ${n} ${i % 2 ? 34 : 26}`; x = n; }
  hang = branch(svg, d, { width: 9, gap: 66, size: 1, seed: 23 });
}
const ro = new ResizeObserver(() => { drawPath(); drawHang(); vines.forEach((v) => v.draw()); });

// ---------- Full-size images on project pages ----------
function gallery() {
  const z = $('#zoom'), shots = $$('.open'); if (!z) return;
  let i = 0; const im = $('img', z);
  const show = (n) => {
    i = (n + shots.length) % shots.length; const s = $('img', shots[i]);
    im.removeAttribute('srcset'); im.sizes = '96vw'; im.srcset = s.srcset; im.src = s.src; im.alt = s.alt;
    $('.bar span', z).textContent = `${i + 1} of ${shots.length}`;
  };
  shots.forEach((b, n) => b.addEventListener('click', () => { show(n); z.showModal(); }));
  $$('[data-step]', z).forEach((b) => { b.hidden = shots.length < 2; b.addEventListener('click', () => show(i + +b.dataset.step)); });
  z.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') show(i + 1); if (e.key === 'ArrowLeft') show(i - 1); });
}

// ---------- Every page ----------
function init() {
  view = root.dataset.view; snap = 1; root.classList.add('js');
  io?.disconnect();
  io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); e.target.classList.add('in'); } }), { threshold: 0.12 });
  $$('.shot').forEach((s) => { if (!s.closest('#frame')) io.observe(s); });
  letters = $$('.flex').filter((e) => !$('.sr', e)).map(split);
  $$('.film[data-yt]').forEach((b) => b.addEventListener('click', () => play(b)));
  $$('dialog').forEach((d) => { $('[data-close]', d).addEventListener('click', () => d.close()); d.addEventListener('click', (e) => { if (e.target === d) d.close(); }); });
  $$('.filters button').forEach((b) => b.addEventListener('click', () => {
    $$('.filters button').forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
    $$('.tile').forEach((t) => { t.hidden = !!b.dataset.f && t.dataset.type !== b.dataset.f; });
  }));
  stops = $$('.stop'); vines = sideVines(); ro.disconnect(); $$('#path,#reel,[data-vines]').forEach((e) => ro.observe(e));
  gallery(); forest?.page();
  $('#cur').className = '';
}
document.addEventListener('astro:page-load', init);

// ---------- Leaves blow across between pages ----------
const wc = $('#wipe'), wx = wc.getContext('2d'), blade = new Path2D('M-50 0C-32-34 14-40 56-4C18 36-30 32-50 0Z');
let litter = [];
const paint = (cover, ms) => new Promise((ok) => {
  const t0 = performance.now(), W = wc.width, H = wc.height; let done = false;
  const end = () => { if (!done) { done = true; ok(); } };
  setTimeout(end, ms + 250); // never block a page change
  (function f() {
    const t = Math.min(1, (performance.now() - t0) / ms); wx.clearRect(0, 0, W, H);
    for (const l of litter) {
      const k = clamp((t * 1.6 - l.d) / 0.6), e = cover ? 1 - (1 - k) ** 3 : 1 - k ** 3; if (e <= 0.01) continue;
      const off = cover ? (1 - e) * -340 : (1 - e) * 420;
      wx.setTransform(l.s * e, 0, 0, l.s * e, l.x + off, l.y + Math.sin(k * 3 + l.r) * 30); wx.rotate(l.r + (1 - e) * 2.4); wx.fillStyle = l.c; wx.fill(blade);
    }
    wx.setTransform(1, 0, 0, 1, 0, 0);
    if (t < 1 && !done) requestAnimationFrame(f); else end();
  })();
});
if (!calm) {
  document.addEventListener('astro:before-preparation', (e) => {
    const load = e.loader, W = (wc.width = innerWidth), H = (wc.height = innerHeight), c = ['#24452f', '#1b3726', '#2f5a3a', '#3d6b3a', '#16301f'];
    litter = [];
    for (let y = -40; y < H + 80; y += 74) for (let x = -40; x < W + 80; x += 74) litter.push({ x: x + Math.random() * 40, y: y + Math.random() * 40, r: Math.random() * 6.28, s: 1.75 + Math.random() * 0.7, d: (x / W) * 0.65 + Math.random() * 0.3, c: Math.random() > 0.95 ? '#ff7433' : c[(Math.random() * 5) | 0] });
    litter.sort(() => Math.random() - 0.5);
    e.loader = async () => { await Promise.all([load(), paint(true, 620)]); };
  });
  document.addEventListener('astro:page-load', () => { if (litter.length) paint(false, 700).then(() => { wx.clearRect(0, 0, wc.width, wc.height); litter = []; }); });
}

// ---------- Cursor ----------
const cur = $('#cur'), sprig = $('#cur svg'), label = $('#cur span'); let last = [0, 0];
if (matchMedia('(hover:hover) and (pointer:fine)').matches && !calm) {
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    root.classList.add('cc'); mouse.on = 1;
    mouse.sway = clamp(mouse.sway + (e.clientX - mouse.x) * 0.9, -48, 48); mouse.x = e.clientX; mouse.y = e.clientY;
    cur.style.transform = `translate(${mouse.x}px,${mouse.y}px)`;
    const host = $('dialog[open]') ?? document.body; if (cur.parentNode !== host) host.append(cur);
    const l = e.target.closest?.('[data-cur]');
    cur.classList.toggle('hot', !!e.target.closest?.('a,button')); cur.classList.toggle('lab', !!l); if (l) label.textContent = l.dataset.cur;
    const g = [Math.round(mouse.x / 34), Math.round(mouse.y / 34)];
    if (g[0] !== last[0] || g[1] !== last[1]) {
      const c = document.createElement('div'), s = Math.random(); c.className = 'crumb'; host.append(c); c.style.background = ['#ff7433', '#a5bd5c', '#7fa04a', '#e0a53a'][(s * 4) | 0];
      const [px, py] = [last[0] * 34, last[1] * 34];
      c.animate([{ transform: `translate(${px}px,${py}px) rotate(${s * 360}deg) scale(.5)`, opacity: 0.95 }, { transform: `translate(${px + (s - 0.5) * 70}px,${py + 45}px) rotate(${s * 360 + 120}deg) scale(1)`, opacity: 0.9, offset: 0.5 }, { transform: `translate(${px + (0.5 - s) * 50}px,${py + 110}px) rotate(${s * 360 + 260}deg) scale(.7)`, opacity: 0 }], { duration: 1500, easing: 'linear' }).onfinish = () => c.remove();
      last = g;
    }
    const t = e.target.closest?.('.tile');
    if (t) { const b = t.getBoundingClientRect(); t.style.setProperty('--ry', ((e.clientX - b.left) / b.width - 0.5) * 9 + 'deg'); t.style.setProperty('--rx', (0.5 - (e.clientY - b.top) / b.height) * 8 + 'deg'); }
  });
  addEventListener('pointerout', (e) => { const t = e.target.closest?.('.tile'); if (t && !t.contains(e.relatedTarget)) { t.style.setProperty('--rx', '0deg'); t.style.setProperty('--ry', '0deg'); } });
  document.addEventListener('pointerleave', () => root.classList.remove('cc'));
  // The cursor may sit inside a dialog: bring it home before a dialog or page goes away.
  const home = () => document.body.append(cur);
  document.addEventListener('close', home, true); document.addEventListener('astro:before-swap', home);
}

// ---------- One loop: the scroll position grows everything ----------
let py = scrollY, vel = 0, fly = 0, tick = 0, pt = 0, first = 0;
const space = $('#space'), gl = $('#gl');
const REST = { T: [1, 0, 0, 0], name: 0, grow: 1.3, season: 1, gust: 0, near: 1, wood: 0, night: 1 };
let now = structuredClone(REST);
function frame(ms) {
  const t = ms / 1000, H = innerHeight, y = scrollY, dv = y - py, dt = ms - pt; pt = ms; py = y;
  if (!snap) vel += (clamp(Math.abs(dv) / 90) - vel) * 0.12;
  root.classList.toggle('away', y > H * 0.4);
  const want = { ...REST }, grow = $('#home'), reveal = $('#reveal');
  if (view === 'home' && reveal) {
    const g = grow.getBoundingClientRect(), q = -g.top / (g.height - H), rv = reveal.getBoundingClientRect(), r = -rv.top / (rv.height - H), mk = $('#mark').getBoundingClientRect(), face = $('#face')?.dataset.portrait;
    first ||= forest ? t : 0;
    const born = first ? 1 - (1 - clamp((t - first) / 3.2)) ** 2.4 : 0;
    Object.assign(want, {
      T: [span(q, 0.62, 0.86), face ? span(q, 0.78, 0.95) : 0, span(r, -0.3, 0.3), span(r, 0.78, 1.14)],
      name: span(mk.top, H * 1.02, H * 0.5), grow: born * 0.8 + span(q, 0, 0.44) * 0.56, season: span(q, 0.44, 0.63), gust: span(q, 0.54, 0.68) * (1 - span(q, 0.8, 1)),
      near: span(q, 0.04, 0.7), wood: face ? 1 - span(q, 0.7, 0.86) : 1 - span(q, 0.7, 0.95) * 0.72 - span(r, -0.42, -0.24) * 0.28, night: span(q, 0.5, 0.86),
    });
    if (!calm && forest) {
      const o = span(r, 0.3, 0.42) * (1 - span(r, 0.76, 0.8)), f = $('#frame'); $('.shot', f).style.opacity = o; $('#cap').style.opacity = o; f.style.pointerEvents = o > 0.5 ? 'auto' : 'none';
      const h = $('#heroText'), a = 1 - span(q, 0.16, 0.32), z = $('#quote'); h.style.opacity = a; h.style.visibility = a ? 'visible' : 'hidden'; h.style.transform = `translateY(${(a - 1) * 60}px)`; z.style.opacity = span(q, 0.74, 0.86);
    }
    const R = $('#reel');
    if (!isSmall() && !calm) { const f = $('#films').getBoundingClientRect(), v = clamp(-f.top / (f.height - H)); R.style.transform = `translateX(${-v * (R.scrollWidth - innerWidth)}px)`; R.style.setProperty('--swing', `${clamp(dv / 26, -2.4, 2.4)}deg`); hang?.(((v * (R.scrollWidth - innerWidth) + innerWidth * 0.94 * span(f.top, H * 0.9, 0)) / R.scrollWidth)); }
    else { R.style.transform = ''; hang?.(1); }
    if (!calm && !isSmall()) $$('.tile').forEach((c, i) => { const b = c.getBoundingClientRect(); if (b.bottom > -200 && b.top < H + 200) c.style.setProperty('--y', i % 2 ? ((b.top + b.height / 2) / H - 0.5) * 60 + 'px' : '0px'); });
  }
  if (view === 'cv' && $('#path')) {
    const b = $('#path').getBoundingClientRect(); path?.(calm ? 1 : (H * 0.66 - b.top) / b.height);
    stops.forEach((s) => s.classList.toggle('on', s.getBoundingClientRect().top < H * 0.72));
    $$('.tool').forEach((s) => s.classList.toggle('on', calm || s.getBoundingClientRect().top < H * 0.9));
  }
  vines.forEach((v) => (calm ? v.tick(1e6) : v.tick(H)));
  const k = calm || snap ? 1 : 0.13, to = (a, b) => a + (b - a) * k;
  for (const n in want) now[n] = n === 'T' ? now.T.map((v, i) => to(v, want.T[i])) : to(now[n], want[n]);
  snap = 0;
  space.style.opacity = now.night;
  fly += 0.02 + vel * 0.5;
  if (forest) {
    if (calm) { if (view === 'home') forest.draw({ ...REST, T: [0, 0, 0, 0], season: 0, near: 0, wood: 1, night: 0 }, 0, 0, 0, { x: 0, y: 0, on: 0 }, 0); const o = view === 'home' ? 1 - clamp(y / H) : 0; gl.style.opacity = o; space.style.opacity = 1 - o; }
    else forest.draw(now, t, fly, vel, mouse, dt);
  }
  if (!calm) {
    mouse.sway *= 0.93; sprig.style.transform = `rotate(${mouse.sway + Math.sin(t * 2.2) * 5}deg)`;
    if (tick % 2 === 0) for (const L of letters) {
      const b = L.e.getBoundingClientRect(); if (!b.width || b.bottom < 0 || b.top > H) continue;
      for (const c of L.c) {
        const q = c.s.getBoundingClientRect(), d = mouse.on ? Math.hypot(q.left + q.width / 2 - mouse.x, q.top + q.height / 2 - mouse.y) : 9999;
        c.w += (88 - vel * 26 + 58 * Math.exp(-((d / (H * 0.2)) ** 2)) - c.w) * 0.16; c.s.style.fontStretch = c.w.toFixed(1) + '%';
      }
    }
  }
  tick++; requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// The 3D part loads after the text is on screen. Without WebGL the images simply show.
import('./forest.js').then(({ createForest }) => { forest = createForest(gl); forest.page(); snap = 1; root.classList.add('gl'); }).catch(() => root.classList.add('nogl'));
