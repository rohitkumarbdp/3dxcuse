// Grows a tree shape with space colonization: twigs reach for points of light in the crown.
export function growTree({ seed = 7, lights = 900, rings = true } = {}) {
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const L = [];
  // Crown: a wide dome made of a few overlapping clouds.
  const clouds = [[0, 2.6, 0, 4.2, 2.9, 3.8], [-3, 1.1, 0.6, 2.7, 1.9, 2.4], [3.1, 1.5, -0.4, 2.8, 2, 2.5], [0.6, 4.4, 0.2, 2.6, 1.6, 2.4], [-1.2, 0.4, -1.6, 2.4, 1.5, 2]];
  while (L.length < lights) {
    const c = clouds[Math.min(4, (rnd() * 5.5) | 0)], a = rnd() * 6.283, z = rnd() * 2 - 1, r = Math.cbrt(rnd()), q = Math.sqrt(1 - z * z);
    L.push({ x: c[0] + Math.cos(a) * q * r * c[3], y: c[1] + z * r * c[4], z: c[2] + Math.sin(a) * q * r * c[5], n: 0, d: 1e9 });
  }
  const N = [];
  const add = (x, y, z, p) => { N.push({ x, y, z, p, kids: 0, r: 0, len: p < 0 ? 0 : N[p].len + Math.hypot(x - N[p].x, y - N[p].y, z - N[p].z) }); if (p >= 0) N[p].kids++; return N.length - 1; };
  let last = add(0.35, -8.4, 0, -1);
  const STEP = 0.27;
  for (let i = 0; N[last].y < -2.1; i++) { const n = N[last]; last = add(n.x + Math.sin(i * 0.42 + 1) * 0.055 - 0.018, n.y + STEP, n.z + Math.cos(i * 0.33) * 0.03, last); }
  let from = 0;
  for (let it = 0; it < 90 && L.length > 12; it++) {
    for (let j = from; j < N.length; j++) for (const l of L) { const d = (l.x - N[j].x) ** 2 + (l.y - N[j].y) ** 2 + (l.z - N[j].z) ** 2; if (d < l.d) { l.d = d; l.n = j; } }
    from = N.length;
    const pull = new Map();
    for (const l of L) { const n = N[l.n], d = Math.sqrt(l.d) || 1, v = pull.get(l.n) ?? [0, 0, 0]; v[0] += (l.x - n.x) / d; v[1] += (l.y - n.y) / d; v[2] += (l.z - n.z) / d; pull.set(l.n, v); }
    for (const [j, v] of pull) {
      const n = N[j]; if (n.kids > 3) continue;
      const x = v[0] + (rnd() - 0.5) * 0.5, y = v[1] + (rnd() - 0.5) * 0.5 + 0.12, z = v[2] + (rnd() - 0.5) * 0.5, m = Math.hypot(x, y, z) || 1;
      add(n.x + (x / m) * STEP, n.y + (y / m) * STEP, n.z + (z / m) * STEP, j);
    }
    for (let k = L.length - 1; k >= 0; k--) if (L[k].d < 0.2) L.splice(k, 1);
  }
  // Thickness: every branch carries the twigs above it.
  const load = new Float32Array(N.length), big = new Int32Array(N.length).fill(-1);
  for (let i = N.length - 1; i >= 0; i--) { if (!N[i].kids) load[i] = 1; N[i].r = 0.017 * load[i] ** 0.47; const p = N[i].p; if (p >= 0) { load[p] += load[i]; if (big[p] < 0 || load[i] > load[big[p]]) big[p] = i; } }
  for (const n of N) if (n.y < -5.5) n.r *= 1 + ((-5.5 - n.y) / 2.9) ** 2 * 0.9; // root flare
  const far = Math.max(...N.map((n) => n.len));
  N.forEach((n) => { n.t = n.len / far; });
  // Smooth the zigzag
  for (let k = 0; k < 3; k++) for (let i = 1; i < N.length; i++) { const n = N[i], c = big[i]; if (c < 0) continue; const p = N[n.p], q = N[c]; n.x = n.x * 0.5 + (p.x + q.x) * 0.25; n.y = n.y * 0.5 + (p.y + q.y) * 0.25; n.z = n.z * 0.5 + (p.z + q.z) * 0.25; }

  // Tubes, one per chain of nodes
  const pos = [], nor = [], par = [], idx = [];
  if (rings) for (let i = 0; i < N.length; i++) {
    const p = N[i].p; if (p >= 0 && big[p] === i) continue;
    const chain = p >= 0 ? [p, i] : [i]; let c = big[i]; while (c >= 0) { chain.push(c); c = big[c]; }
    if (chain.length < 2) continue;
    const thick = N[i].r, K = thick > 0.12 ? 10 : thick > 0.04 ? 6 : 4; let ux = 1, uy = 0, uz = 0;
    chain.forEach((id, k) => {
      const n = N[id], a = N[chain[Math.max(0, k - 1)]], b = N[chain[Math.min(chain.length - 1, k + 1)]];
      let dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, m = Math.hypot(dx, dy, dz) || 1; dx /= m; dy /= m; dz /= m;
      const dot = ux * dx + uy * dy + uz * dz; ux -= dot * dx; uy -= dot * dy; uz -= dot * dz; m = Math.hypot(ux, uy, uz);
      if (m < 0.01) { ux = dy; uy = -dx; uz = 0.01; m = Math.hypot(ux, uy, uz); } ux /= m; uy /= m; uz /= m;
      const vx = dy * uz - dz * uy, vy = dz * ux - dx * uz, vz = dx * uy - dy * ux;
      const r = k === chain.length - 1 ? n.r * 0.3 : k === 0 && p >= 0 ? Math.min(n.r, N[i].r * 1.25) : n.r, base = pos.length / 3;
      for (let j = 0; j < K; j++) {
        const t = (j / K) * 6.283, cs = Math.cos(t), sn = Math.sin(t), bump = thick > 0.12 ? 1 + 0.13 * Math.sin(j * 2.6 + n.len * 1.1) : 1;
        pos.push(n.x, n.y, n.z); nor.push(ux * cs + vx * sn, uy * cs + vy * sn, uz * cs + vz * sn); par.push(r * bump, n.t);
        if (k) { const j2 = (j + 1) % K, o = base - K; idx.push(o + j, o + j2, base + j, o + j2, base + j2, base + j); }
      }
    });
  }
  // Places where leaves can sit: thin wood only
  const spots = [];
  N.forEach((n, i) => { if (n.p < 0 || n.r > 0.075 || n.y < -1.9) return; const p = N[n.p], m = STEP; spots.push([n.x, n.y, n.z, n.t, (n.x - p.x) / m, (n.y - p.y) / m, (n.z - p.z) / m, load[i] < 3 ? 1 : 0]); });
  return { pos: new Float32Array(pos), nor: new Float32Array(nor), par: new Float32Array(par), idx, spots, rnd };
}
