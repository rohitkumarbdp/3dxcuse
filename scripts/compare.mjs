// Shows the saved versions of the site next to each other: npm run compare
// Version 1 is a built copy in .compare/v1, version 2 is the current build in dist.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, normalize, extname } from 'node:path';
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2' };
const serve = (dir, port) => createServer(async (q, r) => {
  let p; try { p = join(dir, normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname))); } catch { r.writeHead(400).end(); return; }
  if (!p.startsWith(dir)) { r.writeHead(403).end(); return; }
  const s = await stat(p).catch(() => 0); if (s && s.isDirectory()) p = join(p, 'index.html');
  try { const b = await readFile(p); r.writeHead(200, { 'content-type': T[extname(p)] ?? 'application/octet-stream', 'cache-control': 'no-cache' }).end(b); } catch { r.writeHead(404, { 'content-type': T['.html'] }).end(await readFile(join(dir, '404.html')).catch(() => 'Not found')); }
}).listen(port, 'localhost');
const page = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>3dxcuse, versions 1 and 2</title><style>
*{box-sizing:border-box}body{margin:0;height:100vh;display:flex;flex-direction:column;background:#07120d;color:#e3ede6;font:600 16px system-ui}nav{display:flex;gap:8px;padding:10px 14px;align-items:center;flex-wrap:wrap}button{font:inherit;min-height:40px;padding:0 16px;border:0;border-radius:0 16px 0 16px;background:#1f4230;color:inherit;cursor:pointer}button[aria-pressed=true]{background:#ff7433;color:#1d0a02}main{flex:1;display:flex;gap:6px;min-height:0}section{flex:1;position:relative;overflow:hidden}section[hidden]{display:none}iframe{position:absolute;left:0;top:0;border:0;transform-origin:0 0}a{color:inherit;margin-left:auto}</style>
<nav><button data-m="12">Both</button><button data-m="1">Version 1</button><button data-m="2">Version 2</button><span>Scroll inside each one</span></nav>
<main>${[1, 2].map((n) => `<section data-v="${n}"><iframe title="Version ${n}" data-src="http://localhost:${4320 + n}/"></iframe></section>`).join('')}</main>
<script>const S=[...document.querySelectorAll('section')],B=[...document.querySelectorAll('button')];
const fit=()=>S.forEach(s=>{if(s.hidden)return;const w=Math.max(s.clientWidth,1280),k=s.clientWidth/w,f=s.firstChild;f.style.width=w+'px';f.style.height=s.clientHeight/k+'px';f.style.transform='scale('+k+')';if(!f.src)f.src=f.dataset.src});
const show=m=>{B.forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===m));S.forEach(s=>s.hidden=!m.includes(s.dataset.v));fit()};
B.forEach(b=>b.onclick=()=>show(b.dataset.m));addEventListener('resize',fit);show('12')</script></html>`;
const root = new URL('..', import.meta.url).pathname.replace(/%20/g, ' ');
serve(join(root, '.compare/v1'), 4321); serve(join(root, 'dist'), 4322);
createServer((q, r) => r.writeHead(200, { 'content-type': T['.html'] }).end(page)).listen(4320, 'localhost', () => console.log('Compare: http://localhost:4320  (version 1: 4321, version 2: 4322)'));
