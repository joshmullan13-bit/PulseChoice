#!/usr/bin/env node
// Renders public/icon-180.png, icon-192.png, icon-512.png (from icon.svg) and the social preview og.png.
// Usage: node tools/gen_images.js   (needs Playwright with Chromium)
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');

const pub = path.join(__dirname, '..', 'public');
const svg = fs.readFileSync(path.join(pub, 'icon.svg'), 'utf8');

const OG = `<!doctype html><html><head><style>
  * { box-sizing: border-box; margin: 0; }
  body { width: 1200px; height: 630px; background: #0e1118; color: #f3f1ea; font-family: 'Inter Display', Inter, sans-serif;
         display: grid; grid-template-columns: 1.15fr 1fr; gap: 48px; padding: 72px 80px; }
  .brand { font-weight: 800; font-size: 44px; letter-spacing: -1px; }
  .brand span { color: #ffb020; }
  h1 { font-weight: 800; font-size: 92px; line-height: .95; letter-spacing: -3px; margin-top: 64px; }
  h1 em { font-style: normal; color: #ffb020; }
  p { margin-top: 28px; font-size: 30px; color: #8f95ab; font-family: Inter, sans-serif; }
  .card { align-self: center; background: #171b26; border: 2px solid #2d3449; border-radius: 28px; padding: 30px; font-family: Inter, sans-serif; }
  .eyebrow { font-size: 18px; font-weight: 700; letter-spacing: 2px; color: #8f95ab; text-transform: uppercase; }
  ol { list-style: none; padding: 0; margin-top: 18px; display: flex; flex-direction: column; gap: 12px; }
  li { display: flex; align-items: center; gap: 16px; font-size: 28px; font-weight: 600; padding: 12px 16px; border-radius: 16px; background: #20263a; }
  li b { flex: 1; } li em { font-style: normal; font-weight: 800; font-variant-numeric: tabular-nums; }
  li.me { background: #3a2f12; border: 2px solid #ffb020; }
</style></head><body>
  <div><div class="brand">TenFold<span>.io</span></div>
    <h1>Ten questions.<br><em>One shot.</em></h1>
    <p>The daily trivia challenge. Climb today's leaderboard.</p></div>
  <div class="card"><div class="eyebrow">Today's leaderboard</div>
    <ol><li><span>🥇</span><b>QuizWhiz</b><em>9,840</em></li><li><span>🥈</span><b>Mara</b><em>8,215</em></li>
        <li><span>🥉</span><b>Atlas_7</b><em>7,960</em></li><li class="me"><span>12</span><b>You?</b><em>—</em></li></ol></div>
</body></html>`;

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  for (const size of [180, 192, 512]) {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(`<html><body style="margin:0;background:#0e1118">${svg.replace('<svg ', `<svg width="${size}" height="${size}" `)}</body></html>`);
    await page.screenshot({ path: path.join(pub, `icon-${size}.png`), omitBackground: false });
  }
  await page.setViewportSize({ width: 1200, height: 630 });
  await page.setContent(OG);
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(pub, 'og.png') });
  await browser.close();
  console.log('wrote icon-180.png, icon-192.png, icon-512.png, og.png');
})();
