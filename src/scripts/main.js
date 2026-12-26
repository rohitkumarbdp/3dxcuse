import { $, $$, calm, clamp, span, isSmall } from './util.js';

const root = document.documentElement;
root.classList.add('js');
let view = 'home', cubes = null, snap = 1, letters = [], stops = [], reel = [], io;
const mouse = { x: innerWidth * 0.7, y: innerHeight * 0.4, rx: 20, ry: 30, on: 0 };

// ---------- Images arrive as big pixels and sharpen ----------
const steps = [7, 14, 28, 56, 112];
function resolve(el) {
  const im = $('img', el);
  if (calm || el.done || !im) return;
  el.done = true;
  const c = document.createElement('canvas'), x = c.getContext('2d'); el.append(c);
  const go = () => {
    let i = 0; const r = im.naturalHeight / im.naturalWidth;
    const t = setInterval(() => {
      if (i >= steps.length) { clearInterval(t); c.remove(); return; }
      c.width = steps[i]; c.height = Math.max(2, Math.round(steps[i++] * r)); x.drawImage(im, 0, 0, c.width, c.height);
    }, 130);
  };
  if (im.complete && im.naturalWidth) go();
  else { im.addEventListener('load', go, { once: true }); im.addEventListener('error', () => c.remove(), { once: true }); }
}

// ---------- Film slots ----------
const hues = [[255, 116, 51], [60, 150, 150], [227, 237, 230], [190, 90, 60], [40, 110, 115], [240, 160, 90], [120, 170, 160], [210, 70, 40]];
function noise(t) {
  for (const { c, x, i } of reel) {
    const b = c.getBoundingClientRect();
    if (b.right < 0 || b.left > innerWidth || b.bottom < 0 || b.top > innerHeight) continue;
    const d = x.createImageData(64, 36), h = hues[i % 8];
    for (let j = 0; j < 2304; j++) {
      const u = j % 64, v = (j / 64) | 0, a = (Math.sin(u * 0.13 + t * 0.9 + i * 2) + Math.sin(v * 0.24 - t * 0.7 + i) + Math.sin((u + v) * 0.1 + t * 0.5)) / 6 + 0.5, g = Math.round(clamp(a * a * 1.05 - 0.08) * 6) / 6;
      d.data.set([h[0] * g + 6, h[1] * g + 16, h[2] * g + 16, 255], j * 4);
    }
    x.putImageData(d, 0, 0);
  }
}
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

// ---------- CV flight path ----------
function drawPath() {
  const p = $('#path'); if (!p) return;
  const W = p.getBoundingClientRect(); let d = '', q;
  $$('.stop').forEach((s, i) => {
    // down the left edge of each stop, then across in the gap, so the line never crosses text
    const x = s.offsetLeft + 11, y = s.offsetTop + 18, m = q && (q[1] + y) / 2;
    d += q ? `L${q[0]} ${q[1]}C${q[0]} ${m} ${x} ${m} ${x} ${y}` : `M${x} ${y}`; q = [x, s.offsetTop + s.offsetHeight + 6];
  });
  if (W.width) $$('#line path').forEach((l) => l.setAttribute('d', d));
}
const ro = new ResizeObserver(drawPath);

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
  io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); resolve(e.target); } }), { threshold: 0.15 });
  $$('.shot').forEach((s) => { if (!s.closest('#frame')) io.observe(s); });
  letters = $$('.flex').filter((e) => !$('.sr', e)).map(split);
  reel = $$('.film').map((b) => ({ c: $('canvas', b), i: +b.dataset.hue })).map((o) => ({ ...o, x: o.c.getContext('2d') }));
  $$('.film[data-yt]').forEach((b) => b.addEventListener('click', () => play(b)));
  $$('dialog').forEach((d) => { $('[data-close]', d).addEventListener('click', () => d.close()); d.addEventListener('click', (e) => { if (e.target === d) d.close(); }); });
  $$('.filters button').forEach((b) => b.addEventListener('click', () => {
    $$('.filters button').forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
    $$('.tile').forEach((t) => { t.hidden = !!b.dataset.f && t.dataset.type !== b.dataset.f; });
  }));
  stops = $$('.stop'); ro.disconnect(); if ($('#path')) ro.observe($('#path'));
  gallery(); cubes?.page();
  $('#cur').className = '';
}
document.addEventListener('astro:page-load', init);

// ---------- Pixel wipe between pages ----------
const wc = $('#wipe'), wx = wc.getContext('2d');
let order = [];
const paint = (test, ms) => new Promise((ok) => {
  const w = wc.width, h = wc.height, t0 = performance.now(); let done = false;
  const end = () => { if (!done) { done = true; ok(); } };
  setTimeout(end, ms + 250); // never block a page change
  (function f() {
    const t = (performance.now() - t0) / ms; wx.clearRect(0, 0, w, h);
    for (const [a, i] of order) if (test(a, Math.min(t, 1.01))) { wx.fillStyle = i % 23 ? '#0f4247' : '#ff7433'; wx.fillRect(i % w, (i / w) | 0, 1, 1); }
    if (t < 1 && !done) requestAnimationFrame(f); else end();
  })();
});
if (!calm) {
  document.addEventListener('astro:before-preparation', (e) => {
    const load = e.loader;
    const w = (wc.width = Math.ceil(innerWidth / 48)), h = (wc.height = Math.ceil(innerHeight / 48));
    order = Array.from({ length: w * h }, (_, i) => [((i % w) / w) * 0.55 + Math.random() * 0.45, i]);
    e.loader = async () => { await Promise.all([load(), paint((a, t) => a < t, 420)]); };
  });
  document.addEventListener('astro:page-load', () => { if (order.length) paint((a, t) => a > t, 460).then(() => { wx.clearRect(0, 0, wc.width, wc.height); order = []; }); });
}

// ---------- Cursor ----------
const cur = $('#cur'), cube = $('.cube'), label = $('#cur span'); let last = [0, 0];
if (matchMedia('(hover:hover) and (pointer:fine)').matches && !calm) {
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    root.classList.add('cc'); mouse.on = 1;
    mouse.rx -= (e.clientY - mouse.y) * 0.9; mouse.ry += (e.clientX - mouse.x) * 0.9; mouse.x = e.clientX; mouse.y = e.clientY;
    cur.style.transform = `translate(${mouse.x}px,${mouse.y}px)`;
    const host = $('dialog[open]') ?? document.body; if (cur.parentNode !== host) host.append(cur);
    const l = e.target.closest?.('[data-cur]');
    cur.classList.toggle('hot', !!e.target.closest?.('a,button')); cur.classList.toggle('lab', !!l); if (l) label.textContent = l.dataset.cur;
    const g = [Math.round(mouse.x / 14), Math.round(mouse.y / 14)];
    if (g[0] !== last[0] || g[1] !== last[1]) {
      const c = document.createElement('div'), s = Math.random(); c.className = 'crumb'; host.append(c); c.style.background = s > 0.5 ? '#ff7433' : '#e3ede6';
      const [px, py] = [last[0] * 14, last[1] * 14];
      c.animate([{ transform: `translate(${px}px,${py}px) scale(1)`, opacity: 0.9 }, { transform: `translate(${px + (s - 0.5) * 40}px,${py + 46}px) scale(0) rotate(180deg)`, opacity: 0 }], { duration: 650, easing: 'ease-in' }).onfinish = () => c.remove();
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

// ---------- One loop: the scroll position moves everything ----------
let py = scrollY, vel = 0, fly = 0, tick = 0, tw = [0, 0, 0, 0], pt = 0;
const space = $('#space'), gl = $('#gl');
function frame(ms) {
  const t = ms / 1000, H = innerHeight, y = scrollY, dv = y - py, dt = ms - pt; pt = ms; py = y;
  if (!snap) vel += (clamp(Math.abs(dv) / 90) - vel) * 0.12;
  root.classList.toggle('away', y > H * 0.4);
  let T = [1, 0, 0, 0];
  const reveal = $('#reveal');
  if (view === 'home' && reveal) {
    const rv = reveal.getBoundingClientRect(), r = -rv.top / (rv.height - H), mk = $('#mark').getBoundingClientRect();
    T = [span(y, H * 0.06, H * 1.05), span(r, -0.3, 0.3), span(r, 0.78, 1.12), span(mk.top, H * 1.02, H * 0.5)];
    if (!calm && cubes) { const o = span(r, 0.3, 0.42) * (1 - span(r, 0.76, 0.8)), f = $('#frame'); $('.shot', f).style.opacity = o; $('#cap').style.opacity = o; f.style.pointerEvents = o > 0.5 ? 'auto' : 'none'; }
    const R = $('#reel');
    if (!isSmall() && !calm) { const f = $('#films').getBoundingClientRect(); R.style.transform = `translateX(${-clamp(-f.top / (f.height - H)) * (R.scrollWidth - innerWidth)}px)`; } else R.style.transform = '';
    if (!calm && !isSmall()) $$('.tile').forEach((c, i) => { const b = c.getBoundingClientRect(); if (b.bottom > -200 && b.top < H + 200) c.style.setProperty('--y', i % 2 ? ((b.top + b.height / 2) / H - 0.5) * 60 + 'px' : '0px'); });
  }
  if (reel.length && tick % 4 === 0) noise(calm ? 0 : t);
  if (view === 'cv') {
    const b = $('#path').getBoundingClientRect(), lit = $('.lit'), L = lit.getAttribute('d') ? lit.getTotalLength() : 0;
    if (L) { lit.style.strokeDasharray = L; lit.style.strokeDashoffset = L * (1 - clamp((H * 0.62 - b.top) / b.height)); }
    stops.forEach((s) => s.classList.toggle('on', s.getBoundingClientRect().top < H * 0.72));
  }
  tw = tw.map((v, i) => v + (T[i] - v) * (calm || snap ? 1 : 0.14)); snap = 0;
  space.style.opacity = clamp(tw[0] * 1.4);
  fly += 0.02 + vel * 0.55;
  if (cubes) {
    if (calm) { if (view === 'home') cubes.draw([0, 0, 0, 0], 0, 0, 0, mouse, 0); gl.style.opacity = view === 'home' ? 1 - T[0] : 0; }
    else cubes.draw(tw, t, fly, vel, mouse, dt);
  }
  if (!calm) {
    cube.style.transform = `rotateX(${(mouse.rx += 0.25)}deg) rotateY(${(mouse.ry += 0.35)}deg)`;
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
import('./cubes.js').then(({ createCubes }) => { cubes = createCubes(gl); cubes.page(); snap = 1; root.classList.add('gl'); }).catch(() => root.classList.add('nogl'));
