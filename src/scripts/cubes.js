// The cube field: one set of cubes that is, in turn, the portrait, the stars,
// a finished render, the stars again, and the 3dxcuse lettering.
import {
  BoxGeometry, Color, ColorManagement, InstancedBufferAttribute, InstancedBufferGeometry,
  Mesh, PerspectiveCamera, Scene, ShaderMaterial, Vector3, Vector4, WebGLRenderer,
} from 'three';
import { $, clamp } from './util.js';

const vertexShader = `
attribute vec3 a0,a3,st,c2; attribute vec4 c0,rn; attribute vec2 a2;
uniform vec4 T,u0,u2,u3; uniform vec3 cell,m; uniform float time,fly,vel;
varying vec3 vC,vN; varying float vF,vL;
float e(float p,float d){float x=clamp(p*1.7-d*.7,0.,1.);return x*x*(3.-2.*x);}
mat3 rot(vec3 a){vec3 s=sin(a),c=cos(a);return mat3(c.y,0.,-s.y,0.,1.,0.,s.y,0.,c.y)*mat3(1.,0.,0.,0.,c.x,s.x,0.,-s.x,c.x)*mat3(c.z,s.z,0.,-s.z,c.z,0.,0.,0.,1.);}
void main(){
  float t1=e(T.x,clamp((.5-a0.y)*.55+rn.x*.45,0.,1.)), t2=e(T.y,rn.y), t3=e(T.z,clamp(length(a2)*.8+rn.x*.4,0.,1.)), t4=e(T.w,rn.y);
  vec3 S=st; S.z=mod(st.z+fly,76.)-64.; S.xy+=vec2(sin(time*.1+rn.z*6.),cos(time*.12+rn.w*6.))*.3;
  vec3 A=vec3(u0.xy+a0.xy*u0.zw,a0.z*u0.w*.35), B=vec3(u2.xy+a2*u2.zw,0.), D=vec3(u3.xy+a3.xy*u3.zw,a3.z*cell.z*.7);
  vec3 p=mix(A,S,t1); p=mix(p,B,t2); p=mix(p,S,t3); p=mix(p,D,t4);
  float star=clamp(t1-t2+t3-t4,0.,1.), mid=star*(1.-star)*4.;
  p+=normalize(vec3(rn.xy-.5,rn.z*.6))*mid*(1.+rn.w*3.);
  float form=1.-star, ss=.035+rn.w*rn.w*.12;
  float z=mix(cell.x*c0.a,ss,t1); z=mix(z,cell.y,t2); z=mix(z,ss,t3); z=mix(z,cell.z,t4); z*=1.+mid*.6;
  vec2 d=p.xy-m.xy; float k=exp(-dot(d,d)/1.5)*form*m.z; p.z+=k*(1.4+rn.x*1.8); p.xy+=d*k*.55;
  p.z+=sin(p.x*1.3+time*1.4)*.05*form;
  vec3 ang=(rn.xyz-.5)*(star*(9.+time*.5)+k*5.); mat3 Q=rot(ang); float turn=step(.001,star+k);
  vec3 v=position*z; v.z*=1.+star*vel*14.; v=mix(v,Q*v,turn); vN=mix(normal,Q*normal,turn);
  vec3 sc=rn.y>.86?vec3(1.,.46,.2):rn.y>.6?vec3(.45,.78,.76):vec3(.92,.97,.93);
  vec3 col=mix(c0.rgb,sc,t1); col=mix(col,c2,t2); col=mix(col,sc,t3);
  col=mix(col,mix(vec3(.9,.95,.91),vec3(1.,.455,.2),step(.93,rn.x)),t4);
  vC=col+mid*vec3(.35,.13,.02); vL=mix(0.,.65,star); vF=star*(1.-smoothstep(-62.,-22.,p.z));
  gl_Position=projectionMatrix*viewMatrix*vec4(p+v,1.);
}`;
const fragmentShader = `
varying vec3 vC,vN; varying float vF,vL; uniform vec3 bg;
void main(){vec3 n=normalize(vN);float l=.62*max(n.z,0.)+.28*max(n.x,0.)+.3*max(n.y,0.)+.38;
gl_FragColor=vec4(mix(vC*mix(l,1.,vL),bg,vF),1.);}`;

const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
function pixels(im, w, h, focus = 0.5) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true }), s = Math.max(w / im.width, h / im.height);
  x.imageSmoothingQuality = 'high';
  x.drawImage(im, (w - im.width * s) / 2, (h - im.height * s) * focus, im.width * s, im.height * s);
  return x.getImageData(0, 0, w, h).data;
}

// Neutral clay head used until there is a portrait picture.
function bust(GW, GH) {
  const E = [[0,.4,0,.36,.44,.4],[0,.14,.05,.25,.32,.3],[0,.33,.33,.045,.12,.11],[-.36,.32,-.1,.05,.12,.08],[.36,.32,-.1,.05,.12,.08],[0,-.3,-.14,.17,.42,.2],[0,-1.02,-.14,.86,.58,.42]];
  const height = (x, y) => {
    let z = -9, hit = false;
    for (const e of E) {
      const a = (x - e[0]) / e[3], b = (y - e[1]) / e[4], q = 1 - a * a - b * b;
      if (q <= 0) continue;
      const v = e[2] + e[5] * Math.sqrt(q), K = 0.09, h = clamp(0.5 + (0.5 * (v - z)) / K);
      z = hit ? z + (v - z) * h + K * h * (1 - h) : v; hit = true;
    }
    if (!hit) return -9;
    const g = (u, w) => Math.exp(-(u ** 2) - w ** 2);
    return z - 0.09 * g((Math.abs(x) - 0.15) / 0.085, (y - 0.38) / 0.055) + 0.025 * g(x / 0.1, (y - 0.09) / 0.03);
  };
  const out = [], o = 0.012;
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
    const x = ((i + 0.5) / GW) * 1.9 - 0.95, y = 1 - ((j + 0.5) / GH) * 1.98, z = height(x, y);
    if (z < -8) { out.push([0.05, 0.2, 0.21, Math.random() < 0.1 ? 0.35 : 0, -0.2]); continue; }
    const g = (a, b) => clamp((a - b) / (2 * o), -3, 3), dx = g(height(x + o, y), height(x - o, y)), dy = g(height(x, y + o), height(x, y - o)), l = Math.hypot(dx, dy, 1), n = [-dx / l, -dy / l, 1 / l];
    const warm = Math.max(0, n[0] * 0.72 + n[1] * 0.3 + n[2] * 0.42), cool = Math.max(0, -n[0] * 0.8 + n[1] * 0.4 + n[2] * 0.3), rim = (1 - n[2]) ** 2 * Math.max(0, n[0]);
    out.push([0, 1, 2].map((k) => [0.78, 0.74, 0.68][k] * (0.07 + warm * [1.3, 0.8, 0.5][k] + cool * [0.16, 0.42, 0.46][k]) + rim * [0.6, 0.2, 0.04][k]).concat(1, z * 0.4));
  }
  return out;
}

export function createCubes(canvas) {
  ColorManagement.enabled = false;
  const small = innerWidth < 800, GW = small ? 68 : 92, GH = small ? 85 : 115, N = GW * GH;
  const R = new WebGLRenderer({ canvas, alpha: true, antialias: !small, powerPreference: 'high-performance' });
  let ratio = Math.min(devicePixelRatio, small ? 1.5 : 1.75);
  R.setPixelRatio(ratio);
  const scene = new Scene(), cam = new PerspectiveCamera(50, 1, 0.1, 120);
  cam.position.z = 14;

  const box = new BoxGeometry(1, 1, 1), geo = new InstancedBufferGeometry();
  geo.setIndex(box.index); geo.setAttribute('position', box.attributes.position); geo.setAttribute('normal', box.attributes.normal);
  geo.instanceCount = N;
  const attr = (name, size) => { const a = new InstancedBufferAttribute(new Float32Array(N * size), size); geo.setAttribute(name, a); return a; };
  const a0 = attr('a0', 3), c0 = attr('c0', 4), a2 = attr('a2', 2), c2 = attr('c2', 3), a3 = attr('a3', 3), st = attr('st', 3), rn = attr('rn', 4);
  const order = Array.from({ length: N }, (_, i) => i);
  for (let i = N - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [order[i], order[j]] = [order[j], order[i]]; }
  for (let i = 0; i < N; i++) {
    const a = Math.random() * 6.283, r = 2.5 + Math.random() ** 0.6 * 42;
    st.setXYZ(i, Math.cos(a) * r, Math.sin(a) * r * 0.75, Math.random() * 76);
    rn.setXYZW(i, Math.random(), Math.random(), Math.random(), Math.random());
  }

  const setFace = (d) => {
    for (let i = 0; i < N; i++) { const p = d[i]; a0.setXYZ(i, ((i % GW) + 0.5) / GW - 0.5, 0.5 - (((i / GW) | 0) + 0.5) / GH, p[4]); c0.setXYZW(i, p[0], p[1], p[2], p[3]); }
    a0.needsUpdate = c0.needsUpdate = true;
  };
  const photo = (im) => {
    const d = pixels(im, GW, GH, 0.25);
    setFace(Array.from({ length: N }, (_, i) => {
      const r = d[i * 4] / 255, g = d[i * 4 + 1] / 255, b = d[i * 4 + 2] / 255;
      const edge = Math.max(Math.abs(((i % GW) / GW) * 2 - 1), Math.abs((((i / GW) | 0) / GH) * 2 - 1));
      const solid = d[i * 4 + 3] > 128 && Math.random() < (1 - edge) * 7;
      return [r, g, b, solid ? 1 : 0, ((r + g + b) / 3) * 0.55];
    }));
  };
  setFace(bust(GW, GH));

  let IW = 160;
  const setImage = (im) => {
    const asp = im.width / im.height; IW = Math.floor(Math.sqrt(N * asp)); const IH = Math.floor(N / IW), d = pixels(im, IW, IH);
    for (let i = 0; i < N; i++) { const k = order[i] % (IW * IH); a2.setXY(i, ((k % IW) + 0.5) / IW - 0.5, 0.5 - (((k / IW) | 0) + 0.5) / IH); c2.setXYZ(i, d[k * 4] / 255, d[k * 4 + 1] / 255, d[k * 4 + 2] / 255); }
    a2.needsUpdate = c2.needsUpdate = true;
  };
  const setWord = () => {
    const w = 150, h = 34, c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'); x.font = "900 36px 'Anybody Variable','Arial Black',sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.fillText('3dxcuse', w / 2, h / 2 + 1, w - 2);
    const d = x.getImageData(0, 0, w, h).data, q = [];
    for (let i = 0; i < w * h; i++) if (d[i * 4 + 3] > 120) q.push(i);
    for (let i = 0; i < N; i++) { const k = q[order[i] % q.length] || 0; a3.setXYZ(i, ((k % w) + 0.5) / w - 0.5, 0.5 - (((k / w) | 0) + 0.5) / h, -((order[i] / q.length) | 0)); }
    a3.needsUpdate = true;
  };
  setWord();
  document.fonts?.load("900 36px 'Anybody Variable'").then(setWord).catch(() => {});

  const v4 = () => ({ value: new Vector4() });
  const U = { T: v4(), u0: v4(), u2: v4(), u3: v4(), cell: { value: new Vector3() }, m: { value: new Vector3(99, 99, 0) }, time: { value: 0 }, fly: { value: 0 }, vel: { value: 0 }, bg: { value: new Color() } };
  const mesh = new Mesh(geo, new ShaderMaterial({ uniforms: U, vertexShader, fragmentShader }));
  mesh.frustumCulled = false; scene.add(mesh);

  let unit = 1, W = 1, H = 1;
  const size = () => { W = innerWidth; H = canvas.clientHeight || innerHeight; R.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); unit = (2 * Math.tan((25 * Math.PI) / 180) * 14) / H; };
  size(); addEventListener('resize', size);
  const pin = (el, u) => { if (!el) return; const b = el.getBoundingClientRect(), w = b.width || 1, h = b.height || 1; u.value.set((b.left + w / 2 - W / 2) * unit, (H / 2 - b.top - h / 2) * unit, w * unit, h * unit); };
  const teal = new Color('#0f4247'), deep = new Color('#04120f');
  let slow = 0;

  return {
    // Called on every page: the home page brings the pictures the cubes should take.
    async page() {
      const f = $('#frame')?.dataset.cubes, p = $('#face')?.dataset.portrait;
      if (f) load(f).then(setImage).catch(() => {});
      if (p) load(p).then(photo).catch(() => {});
    },
    draw(T, t, fly, vel, mouse, dt) {
      if (document.hidden) return;
      // Struggling device: draw fewer pixels.
      if (dt > 28 && dt < 200) slow++; else slow = Math.max(0, slow - 1);
      if (slow > 50 && ratio > 0.8) { ratio = Math.max(0.75, ratio * 0.75); slow = 0; R.setPixelRatio(ratio); size(); }
      pin($('#face'), U.u0); pin($('#frame'), U.u2); pin($('#mark'), U.u3);
      U.T.value.set(...T);
      U.cell.value.set((U.u0.value.z / GW) * 0.93, (U.u2.value.z / IW) * 1.01, (U.u3.value.z / 150) * 0.9);
      U.m.value.set((mouse.x - W / 2) * unit, (H / 2 - mouse.y) * unit, mouse.on);
      U.time.value = t; U.fly.value = fly % 7600; U.vel.value = vel; U.bg.value.copy(teal).lerp(deep, clamp(T[0] * 1.4));
      R.render(scene, cam);
    },
  };
}
