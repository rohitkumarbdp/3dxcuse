// The forest: a tree that grows with the scroll. Its leaves turn to autumn, blow away in the wind,
// become fireflies and drifting leaves, settle into a finished render, and finally spell 3dxcuse.
import {
  BufferAttribute, BufferGeometry, Color, ColorManagement, DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry,
  Mesh, PerspectiveCamera, Scene, ShaderMaterial, Vector3, Vector4, WebGLRenderer,
} from 'three';
import { $, clamp } from './util.js';
import { growTree } from './tree-shape.js';

const common = `
uniform vec4 place; uniform float turn,time,grow,gust; uniform vec3 m;
vec3 wind(vec3 p){float h=max(p.y+5.,0.);float a=sin(time*.8+p.x*.35+p.z*.5)*.5+sin(time*1.9+p.y*.7+p.x)*.2;return vec3(a*h*h*.0045+gust*h*h*.022,-gust*h*h*.004,cos(time*.7+p.x*.6)*h*h*.002);}
vec3 stand(vec3 p){p+=wind(p);float c=cos(turn),s=sin(turn);p=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z)*place.w+place.xyz;vec2 d=p.xy-m.xy;p.xy+=normalize(d+.001)*exp(-dot(d,d)/2.2)*.35*m.z;return p;}
`;
const barkVS = `${common}
attribute vec2 par; varying vec3 vN; varying vec3 vP; varying float vT;
void main(){
  float g=clamp((grow-par.y*.86)*2.6,0.,1.); g=g*(2.-g);
  vec3 p=stand(position)+vec3(0.); float c=cos(turn),s=sin(turn);
  vec3 n=vec3(c*normal.x+s*normal.z,normal.y,-s*normal.x+c*normal.z);
  p+=n*par.x*g*place.w; vN=n; vP=position; vT=par.x;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`;
const barkFS = `
uniform vec3 fog; uniform float haze,alpha,night; varying vec3 vN,vP; varying float vT;
void main(){
  vec3 n=normalize(vN); float a=atan(n.z,n.x);
  float ridge=.8+.2*sin(a*7.+sin(vP.y*2.3)*1.6+vP.y*.6)*smoothstep(.06,.3,vT);
  float warm=pow(clamp(n.x*.75+n.y*.3-n.z*.12,0.,1.),1.3), cool=clamp(-n.x*.6+n.z*.35+n.y*.2,0.,1.);
  vec3 c=vec3(.15,.105,.075)*ridge+vec3(1.,.62,.33)*warm*.62*ridge*(1.-night*.6)+vec3(.2,.34,.3)*cool*.5;
  gl_FragColor=vec4(mix(c,fog,haze),alpha*mix(smoothstep(-8.3,-6.2,vP.y),smoothstep(-7.6,-2.6,vP.y),step(.01,haze)));
}`;
const leafVS = `${common}
attribute vec4 a0,st,rn; attribute vec3 q0,c0,c1,c2,a3; attribute vec2 a1,a2;
uniform vec4 T,u1,u2,u3; uniform float T5,fly,season,vel; uniform vec4 cell;
varying vec3 vC,vN; varying float vF,vG,vX,vE;
float e(float p,float d){float x=clamp(p*1.8-d*.8,0.,1.);return x*x*(3.-2.*x);}
mat3 rot(vec3 a){vec3 s=sin(a),c=cos(a);return mat3(c.y,0.,-s.y,0.,1.,0.,s.y,0.,c.y)*mat3(1.,0.,0.,0.,c.x,s.x,0.,-s.x,c.x)*mat3(c.z,s.z,0.,-s.z,c.z,0.,0.,0.,1.);}
void main(){
  // T: blown off, face, picture gathered, picture released. T5: the name.
  float t1=e(T.x,clamp(.5-a0.x*.07+rn.x*.35,0.,1.)), tf=e(T.y,rn.y), t2=e(T.z,rn.y), t3=e(T.w,clamp(.5-a2.x*.6+rn.x*.3,0.,1.)), t4=e(T5,rn.y);
  float bug=step(.62,rn.w);
  vec3 S=st.xyz; S.z=mod(st.z+fly*.55,60.)-48.;
  S.y=mod(st.y-(time*.5*(1.-bug)+fly*.12)*(.5+rn.x),44.)-22.;
  S.x+=sin(time*.6*(.4+rn.y)+rn.z*6.28)*1.1+cos(time*.23+rn.w*9.)*.8;
  float born=clamp((grow-a0.w*.86-.1-rn.z*.16)*4.5,0.,1.); born=born*(2.2-1.2*born);
  vec3 A=stand(a0.xyz), F=vec3(u1.xy+a1*u1.zw,rn.x*.2), B=vec3(u2.xy+a2*u2.zw,rn.x*.15), D=vec3(u3.xy+a3.xy*u3.zw,a3.z*.12+rn.x*.1);
  vec3 p=mix(A,S,t1); p=mix(p,F,tf); p=mix(p,S,clamp(T.z*3.,0.,1.)*tf*(1.-t2)*.0); p=mix(p,B,t2); p=mix(p,S,t3); p=mix(p,D,t4);
  float flat_=clamp(tf*(1.-t2)+t2*(1.-t3)+t4,0.,1.), onTree=1.-t1, free=clamp(1.-flat_-onTree,0.,1.);
  float mv=max(max(t1*(1.-t1),t2*(1.-t2)),max(t3*(1.-t3),t4*(1.-t4)))*4.;
  p+=vec3(1.6+rn.x*2.5,sin(rn.y*6.28+mv*5.)*1.6+.5,cos(rn.z*6.28+mv*4.)*2.2+1.)*mv*(.5+rn.w);
  float ss=mix(.13+rn.x*.2,.045+rn.z*.05,bug);
  float z=mix(cell.x*(.7+rn.x*.7)*born*place.w,ss,t1); z=mix(z,cell.y,tf); z=mix(z,cell.z,t2); z=mix(z,ss,t3); z=mix(z,cell.w,t4);
  vec2 d=p.xy-m.xy; float k=exp(-dot(d,d)/1.3)*flat_*m.z; p.z+=k*(1.+rn.x*2.); p.xy+=d*k*.6;
  // Three ways to hold a leaf: along its twig, tumbling, or laid flat.
  float tc=cos(turn),ts=sin(turn); vec3 y=normalize(vec3(tc*q0.x+ts*q0.z,q0.y-.15,-ts*q0.x+tc*q0.z)+vec3(sin(time*2.+rn.x*20.),cos(time*1.7+rn.y*20.),0.)*.09*(1.+gust*4.));
  vec3 x=normalize(cross(y,vec3(rn.x-.5,rn.y-.5,.75))), zz=cross(x,y);
  mat3 Q1=mat3(x,y,zz), Q2=rot((rn.xyz-.5)*(9.+time*(1.6+rn.w))+mv*4.);
  float ra=rn.z*6.28; mat3 Q3=mat3(cos(ra),sin(ra),0.,-sin(ra),cos(ra),0.,0.,0.,1.);
  Q3=mat3(1.,0.,0.,0.,1.,0.,0.,0.,1.)*Q3; if(k>.02)Q3=rot((rn.xyz-.5)*k*6.)*Q3;
  vec3 l=position, n=normal; l.y+=.5*onTree; 
  vec3 v=(Q1*l)*onTree+(Q2*l)*free+(Q3*l)*flat_; vN=(Q1*n)*onTree+(Q2*n)*free+(Q3*n)*flat_+vec3(0.,0.,.001);
  float tint=smoothstep(rn.y*.65,rn.y*.65+.35,season);
  vec3 fall=rn.z>.66?vec3(.98,.36,.12):rn.z>.3?vec3(.93,.6,.17):vec3(.68,.2,.1);
  vec3 tree=mix(c0,fall*(.45+.75*dot(c0,vec3(.5))),tint);
  vec3 air=mix(rn.y>.45?fall*.8:vec3(.33,.47,.2),vec3(1.,.86,.45),bug);
  vec3 col=mix(tree,air,t1); col=mix(col,c1,tf); col=mix(col,c2,t2); col=mix(col,air,t3);
  col=mix(col,mix(rn.x>.86?vec3(.98,.42,.15):vec3(.72,.83,.4),vec3(.88,.93,.72),step(rn.x,.5)),t4);
  vC=col; vG=flat_; vX=position.x; vE=bug*free*(.65+.5*sin(time*(1.+rn.x*2.)+rn.y*30.));
  vF=free*(1.-smoothstep(-46.,-12.,p.z));
  gl_Position=projectionMatrix*viewMatrix*vec4(p+v*z,1.);
}`;
const leafFS = `
uniform vec3 fog; varying vec3 vC,vN; varying float vF,vG,vX,vE;
void main(){
  vec3 n=normalize(vN); float l=.52+.62*abs(dot(n,normalize(vec3(.62,.5,.6))))+.18*max(n.y,0.);
  float rib=1.-.22*(1.-smoothstep(.0,.05,abs(vX)));
  vec3 c=vC*mix(l,1.04,vG*.85)*mix(rib,1.,vG*.7); c=mix(c,vC*1.25,clamp(vE,0.,1.));
  gl_FragColor=vec4(mix(c,fog,vF*.92),1.);
}`;

const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
function pixels(im, w, h, focus = 0.5) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true }), s = Math.max(w / im.width, h / im.height);
  x.imageSmoothingQuality = 'high'; x.drawImage(im, (w - im.width * s) / 2, (h - im.height * s) * focus, im.width * s, im.height * s);
  return x.getImageData(0, 0, w, h).data;
}
const attrs = (geo, o) => { for (const [k, [a, n]] of Object.entries(o)) geo.setAttribute(k, new BufferAttribute(a, n)); };

export function createForest(canvas) {
  ColorManagement.enabled = false;
  const small = innerWidth < 800, N = small ? 7000 : 14000;
  const R = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  let ratio = Math.min(devicePixelRatio, small ? 1.6 : 1.75); R.setPixelRatio(ratio);
  const scene = new Scene(), cam = new PerspectiveCamera(50, 1, 0.1, 140); cam.position.z = 14;

  const shape = growTree({ lights: small ? 700 : 1100 });
  const u = (v) => ({ value: v });
  const shared = { time: u(0), m: u(new Vector3(99, 99, 0)), gust: u(0), night: u(0), fog: u(new Color('#0a1711')) };

  // Wood
  const wood = new BufferGeometry();
  attrs(wood, { position: [shape.pos, 3], normal: [shape.nor, 3], par: [shape.par, 2] }); wood.setIndex(shape.idx);
  const tree = (o) => {
    const U = { ...shared, place: u(new Vector4(0, 0, 0, 1)), turn: u(0), grow: u(0), haze: u(0), alpha: u(1), ...o };
    const mesh = new Mesh(wood, new ShaderMaterial({ uniforms: U, vertexShader: barkVS, fragmentShader: barkFS, transparent: true, side: DoubleSide }));
    mesh.frustumCulled = false; scene.add(mesh); return { mesh, U };
  };
  // Pale trees far behind, for depth
  const back = [[-17, 1.5, -22, 1.25, 2.1, 0.8], [-6, 0.6, -30, 1.35, 4, 0.88], [12, 2, -26, 1.5, 0.8, 0.84], [25, 1, -20, 1.2, 5.2, 0.78]].slice(0, small ? 3 : 4)
    .map(([x, y, z, s, t, h], i) => { const b = tree({ haze: u(h), turn: u(t), fog: u(new Color('#5d8067')) }); b.at = [x, y, z, s]; b.mesh.renderOrder = -5 + i; return b; });
  const main = tree({});

  // Leaves: a small folded blade
  const blade = new BufferGeometry(), rows = [[0.0, -0.5], [0.16, -0.34], [0.27, -0.08], [0.2, 0.2], [0, 0.5]], P = [], I = [];
  rows.forEach(([w, y]) => { const b = -0.16 * (y * y); P.push(-w, y, w * 0.35 + b, 0, y, b, w, y, w * 0.35 + b); });
  for (let i = 0; i < 4; i++) { const a = i * 3; I.push(a, a + 1, a + 3, a + 1, a + 4, a + 3, a + 1, a + 2, a + 4, a + 2, a + 5, a + 4); }
  blade.setAttribute('position', new BufferAttribute(new Float32Array(P), 3)); blade.setIndex(I); blade.computeVertexNormals();
  const geo = new InstancedBufferGeometry(); geo.setIndex(blade.index); geo.setAttribute('position', blade.attributes.position); geo.setAttribute('normal', blade.attributes.normal); geo.instanceCount = N;
  const attr = (name, size) => { const a = new InstancedBufferAttribute(new Float32Array(N * size), size); geo.setAttribute(name, a); return a; };
  const a0 = attr('a0', 4), q0 = attr('q0', 3), c0 = attr('c0', 3), a1 = attr('a1', 2), c1 = attr('c1', 3), a2 = attr('a2', 2), c2 = attr('c2', 3), a3 = attr('a3', 3), st = attr('st', 4), rn = attr('rn', 4);
  const order = Array.from({ length: N }, (_, i) => i);
  for (let i = N - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [order[i], order[j]] = [order[j], order[i]]; }
  const greens = [[0.2, 0.32, 0.12], [0.33, 0.46, 0.16], [0.5, 0.61, 0.22], [0.66, 0.7, 0.3]], S = shape.spots, tips = S.filter((s) => s[7]), R1 = Math.random;
  for (let i = 0; i < N; i++) {
    const s = i % 3 ? tips[(R1() * tips.length) | 0] : S[(R1() * S.length) | 0], j = () => R1() - 0.5;
    a0.setXYZW(i, s[0] + j() * 0.3, s[1] + j() * 0.3, s[2] + j() * 0.3, s[3]);
    q0.setXYZ(i, s[4] + j() * 1.9, s[5] + j() * 1.5, s[6] + j() * 1.9);
    // Outer and sunlit leaves are lighter, leaves inside the crown are in shade.
    const out = clamp(Math.hypot(s[0] / 5.4, (s[1] - 2) / 4, s[2] / 4.8)), sun = clamp(0.5 + s[0] * 0.09 + (s[1] - 2) * 0.09), v = clamp(out * 0.45 + sun * 0.6 - 0.18 + j() * 0.35) * 2.99, a = greens[v | 0], b = greens[(v | 0) + 1], f = v % 1, sh = 0.42 + 0.72 * out;
    c0.setXYZ(i, ...[0, 1, 2].map((k) => (a[k] + (b[k] - a[k]) * f) * sh));
    const an = R1() * 6.283, r = 3 + R1() ** 0.6 * 34;
    st.setXYZW(i, Math.cos(an) * r, R1() * 44, R1() * 60, 0); rn.setXYZW(i, R1(), R1(), R1(), R1());
  }

  // Lay the leaves out as a picture
  const cells = { w1: 90, w2: 160 };
  const lay = (im, w, h, pos, col, focus, fade) => {
    const d = pixels(im, w, h, focus);
    for (let i = 0; i < N; i++) {
      let k = order[i] % (w * h);
      if (fade) for (let t = 0; t < 6; t++) { const x = ((k % w) / w) * 2 - 1, y = (((k / w) | 0) / h) * 2 - 1; if (d[k * 4 + 3] > 128 && Math.random() < (1 - Math.hypot(x * 0.92, y * 0.92)) * 5) break; k = (Math.random() * w * h) | 0; }
      pos.setXY(i, ((k % w) + 0.5) / w - 0.5, 0.5 - (((k / w) | 0) + 0.5) / h); col.setXYZ(i, d[k * 4] / 255, d[k * 4 + 1] / 255, d[k * 4 + 2] / 255);
    }
    pos.needsUpdate = col.needsUpdate = true;
  };
  const setPicture = (im) => { const w = Math.floor(Math.sqrt((N * im.width) / im.height)); cells.w2 = w; lay(im, w, Math.floor(N / w), a2, c2, 0.5); };
  const setFace = (im) => { const w = Math.floor(Math.sqrt(N * 0.8)); cells.w1 = w; lay(im, w, Math.floor(N / w), a1, c1, 0.25, true); };
  const setWord = () => {
    const w = 300, h = 68, c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'); x.font = "900 72px 'Anybody Variable','Arial Black',sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.fillText('3dxcuse', w / 2, h / 2 + 2, w - 4);
    const d = x.getImageData(0, 0, w, h).data, q = []; for (let i = 0; i < w * h; i++) if (d[i * 4 + 3] > 120) q.push(i);
    for (let i = 0; i < N; i++) { const k = q[Math.floor((order[i] / N) * q.length)] || 0; a3.setXYZ(i, ((k % w) + Math.random()) / w - 0.5, 0.5 - (((k / w) | 0) + Math.random()) / h, Math.random()); }
    a3.needsUpdate = true;
  };
  setWord(); document.fonts?.load("900 72px 'Anybody Variable'").then(setWord).catch(() => {});

  const v4 = () => u(new Vector4());
  const LU = { ...shared, place: main.U.place, turn: main.U.turn, grow: main.U.grow, T: v4(), T5: u(0), u1: v4(), u2: v4(), u3: v4(), cell: v4(), fly: u(0), season: u(0), vel: u(0) };
  const leaves = new Mesh(geo, new ShaderMaterial({ uniforms: LU, vertexShader: leafVS, fragmentShader: leafFS, side: DoubleSide }));
  leaves.frustumCulled = false; leaves.renderOrder = 5; scene.add(leaves);

  let unit = 1, W = 1, H = 1;
  const size = () => { W = innerWidth; H = canvas.clientHeight || innerHeight; R.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); unit = (2 * Math.tan((25 * Math.PI) / 180) * 14) / H; };
  size(); addEventListener('resize', size);
  const pin = (el, t) => { if (!el) return; const b = el.getBoundingClientRect(), w = b.width || 1, h = b.height || 1; t.value.set((b.left + w / 2 - W / 2) * unit, (H / 2 - b.top - h / 2) * unit, w * unit, h * unit); };
  const day = new Color('#2f5443'), dusk = new Color('#07120d');
  let slow = 0;

  return {
    page() {
      const f = $('#frame')?.dataset.picture, p = $('#face')?.dataset.portrait;
      if (f) load(f).then(setPicture).catch(() => {});
      if (p) load(p).then(setFace).catch(() => {});
    },
    // s: { T, name, grow, season, gust, near, wood, night }
    draw(s, t, fly, vel, mouse, dt) {
      if (document.hidden) return;
      if (dt > 28 && dt < 200) slow++; else slow = Math.max(0, slow - 1);
      if (slow > 50 && ratio > 0.8) { ratio = Math.max(0.75, ratio * 0.75); slow = 0; R.setPixelRatio(ratio); size(); }
      pin($('#face'), LU.u1); pin($('#frame'), LU.u2); pin($('#mark'), LU.u3);
      const wide = W * unit, tall = W < 801, k = s.near;
      const scale = (tall ? 0.66 : Math.min(1, wide / 19)) * (1 + k * 0.42);
      main.U.place.value.set(tall ? 0 : wide * 0.215 * (1 - k * 0.9), (tall ? 2.1 : 0.15) - k * (tall ? 2.2 : 1.4), 0, scale);
      main.U.turn.value = -0.35 + k * 1.25 + (mouse.on ? (mouse.x / W - 0.5) * 0.16 : 0) + Math.sin(t * 0.1) * 0.03;
      main.U.grow.value = s.grow; main.U.alpha.value = s.wood; main.mesh.visible = s.wood > 0.01;
      back.forEach((b, i) => { b.mesh.visible = s.wood > 0.01; b.U.alpha.value = s.wood * (1 - s.night * 0.75); b.U.grow.value = Math.min(1.3, s.grow * 1.1 + 0.12); b.U.place.value.set(b.at[0] * (tall ? 0.55 : 1) * (1 + k * 0.1), b.at[1] - k * 1.2, b.at[2] + k * 5, b.at[3]); b.U.turn.value += 0.00004 * (i + 1); });
      LU.T.value.set(...s.T); LU.T5.value = s.name; LU.season.value = s.season; LU.fly.value = fly % 6000; LU.vel.value = vel;
      LU.cell.value.set(small ? 0.42 : 0.34, (LU.u1.value.z / cells.w1) * 2.3, (LU.u2.value.z / cells.w2) * 2.5, LU.u3.value.z * (small ? 0.017 : 0.0135));
      shared.time.value = t; shared.gust.value = s.gust + vel * 0.25; shared.night.value = s.night; shared.m.value.set((mouse.x - W / 2) * unit, (H / 2 - mouse.y) * unit, mouse.on);
      shared.fog.value.copy(day).lerp(dusk, s.night);
      R.render(scene, cam);
    },
  };
}
