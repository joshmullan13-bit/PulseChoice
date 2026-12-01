#!/usr/bin/env node
// Renders the social preview, public/og.jpg: the TenFold card logo and title beside the real studio (the regular
// host, the question board and four cards). Fonts come from @fontsource (npm i @fontsource/fraunces@5.1.0 @fontsource/inter@5.1.0).
// Usage: serve public/ on http://localhost:8766 (python3 -m http.server 8766), then
//   node tools/gen_og.js <work dir> public      (the work dir needs three@0.170.0 unpacked at backend/three/package)
// It writes og.png into public/; convert it to og.jpg (quality ~86) so chat apps accept it, and delete the png.
const { chromium } = require('playwright');
const fs = require('fs');
const out = process.argv[2], pub = process.argv[3];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: 700, height: 630 }, deviceScaleFactor: 2, serviceWorkers: 'block' });
  await ctx.addInitScript(() => { window.TF_KEEP_FX = true; try { sessionStorage.setItem('tf:cine', '1'); localStorage.setItem('tenfold:seen', '1'); } catch {} });
  await ctx.route('**/config.js', (r) => r.fulfill({ contentType: 'application/javascript', body: 'window.TENFOLD_CONFIG = {};' }));
  await ctx.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', (r) => r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(out + '/backend/three/package/' + r.request().url().split('/three@0.170.0/')[1].split('?')[0], 'utf8') }));
  const p = await ctx.newPage();
  await p.goto('http://localhost:8766/');
  await p.waitForFunction(() => document.body.classList.contains('stage-on'), null, { timeout: 60000 });
  // The regular host, not Santa, so the picture works all year.
  await p.evaluate(() => { const real = window.Stage.season; window.Stage.season = () => real(null); real(null); });
  await p.waitForTimeout(12000);
  await p.evaluate(() => document.getElementById('btn-start').click());
  await p.waitForTimeout(7000);
  await p.addStyleTag({ content: '#app, .host-bubble, .toasts, .cine { visibility: hidden !important; }' });
  await p.waitForTimeout(800);
  await p.screenshot({ path: `${out}/og-studio.png` });
  const img = fs.readFileSync(`${out}/og-studio.png`).toString('base64');
  const c = await b.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  const q = await c.newPage();
  const path = require('path');
  const fontFile = (pkg, file) => fs.readFileSync(path.join(path.dirname(require.resolve(pkg + '/package.json')), 'files', file)).toString('base64');
  const face = (fam, w, style, data) => `@font-face{font-family:${fam};font-weight:${w};font-style:${style};src:url(data:font/woff2;base64,${data}) format('woff2')}`;
  const fonts = face('Fraunces', 800, 'normal', fontFile('@fontsource/fraunces', 'fraunces-latin-800-normal.woff2')) +
    face('Fraunces', 800, 'italic', fontFile('@fontsource/fraunces', 'fraunces-latin-800-italic.woff2')) +
    face('Inter', 600, 'normal', fontFile('@fontsource/inter', 'inter-latin-600-normal.woff2')) +
    face('Inter', 800, 'normal', fontFile('@fontsource/inter', 'inter-latin-800-normal.woff2'));
  const card = fs.readFileSync(path.join(pub, 'logo-card.svg')).toString('base64');
  await q.setContent(`<html><head>
  <style>${fonts}
  .card{position:absolute;left:70px;top:40px;width:112px;transform:rotate(-6deg);filter:drop-shadow(0 12px 18px rgba(0,0,0,.6))}body{margin:0;width:1200px;height:630px;overflow:hidden;background:#06070c;font-family:Inter,sans-serif;color:#f6f1e5}
  .bg{position:absolute;right:0;top:0;width:700px;height:630px;background:url(data:image/png;base64,${img}) center/cover}
  .shade{position:absolute;inset:0;background:linear-gradient(90deg,#06070c 0%,#06070c 42%,rgba(6,7,12,.6) 50%,rgba(6,7,12,0) 60%)}
  .txt{position:absolute;left:72px;top:212px;display:flex;flex-direction:column;width:540px}
  .eyebrow{font-weight:800;letter-spacing:.22em;font-size:20px;color:#ffb020;text-transform:uppercase}
  h1{font-family:Fraunces,serif;font-weight:800;font-size:64px;line-height:1;margin:14px 0 20px;white-space:nowrap}
  h1 em{color:#ffb020;font-style:italic}
  p{font-size:26px;line-height:1.35;margin:0;color:#d9d3c6;font-weight:600}
  .url{margin-top:30px;font-size:22px;font-weight:800;color:#f6f1e5;opacity:.9}</style></head>
  <body><div class="bg"></div><div class="shade"></div><img class="card" src="data:image/svg+xml;base64,${card}"><div class="txt"><div class="eyebrow">TenFold · The daily game show</div>
  <h1>Ten questions.<br><em>One shot.</em></h1><p>A new show every day, free.<br>Can you top today's leaderboard?</p><div class="url">tenfoldonline.com</div></div></body></html>`);
  await q.waitForTimeout(1500);
  await q.screenshot({ path: `${pub}/og.png` });
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
