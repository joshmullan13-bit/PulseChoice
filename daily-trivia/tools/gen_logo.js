#!/usr/bin/env node
// Draws the TenFold card logo: a playing card with "TenFold." and "DAILY GAME SHOW" on it, in the game's own fonts
// (Fraunces and Inter) turned into outlines, so it looks the same on every phone. Writes:
//   public/icon.svg (app icon / favicon), public/logo-card.svg (the card alone, for the loading screen),
//   public/icon-180.png, icon-192.png, icon-512.png and icon-maskable-512.png (Android's round/squircle icons).
// Usage: npm i @fontsource/fraunces@5.1.0 @fontsource/inter@5.1.0 opentype.js@1.3.4 playwright, then node tools/gen_logo.js
const fs = require('fs');
const path = require('path');
const opentype = require('opentype.js');

const pub = path.join(__dirname, '..', 'public');
const font = (pkg, file) => opentype.loadSync(path.join(path.dirname(require.resolve(pkg + '/package.json')), 'files', file));
const serif = font('@fontsource/fraunces', 'fraunces-latin-900-normal.woff');
const sans = font('@fontsource/inter', 'inter-latin-800-normal.woff');

// Text as an outline path, centred on cx, with its baseline at y, scaled to fit maxW. Returns { d, w }.
function text(f, str, cx, y, size, maxW, spacing = 0) {
  const width = (s) => { let w = 0; for (const ch of str) w += f.getAdvanceWidth(ch, s) + spacing * s; return w - spacing * s; };
  if (maxW && width(size) > maxW) size *= maxW / width(size);
  const w = width(size);
  let x = cx - w / 2, d = '';
  for (const ch of str) { d += f.getPath(ch, x, y, size).toPathData(2); x += f.getAdvanceWidth(ch, size) + spacing * size; }
  return { d, w, size };
}

const INK = '#16161d', GOLD = '#c9a24d', GOLD_DK = '#9a7020', AMBER = '#e8a317';
// The card, drawn around (0,0): 300 x 410.
function card() {
  const W = 300, H = 410, x0 = -W / 2, y0 = -H / 2;
  const title = text(serif, 'TenFold', -9, 12, 92, 226);
  const dotX = -9 + title.w / 2 + 13;
  const sub = text(sans, 'DAILY GAME SHOW', 0, 62, 25, 232, 0.12);
  const pip = (sx, sy, rot) => {
    const t = text(serif, '10', 0, 0, 40);
    return `<g transform="translate(${sx} ${sy}) rotate(${rot})"><path d="${t.d}" fill="${GOLD_DK}"/>` +
      `<path d="M0 10 L8 21 L0 32 L-8 21 Z" fill="${AMBER}"/></g>`;
  };
  return `<g filter="url(#shadow)">
    <rect x="${x0}" y="${y0}" width="${W}" height="${H}" rx="28" fill="url(#face)"/>
    <rect x="${x0 + 14}" y="${y0 + 14}" width="${W - 28}" height="${H - 28}" rx="17" fill="none" stroke="${GOLD}" stroke-width="4"/>
    <rect x="${x0 + 22}" y="${y0 + 22}" width="${W - 44}" height="${H - 44}" rx="12" fill="none" stroke="${GOLD}" stroke-opacity=".45" stroke-width="1.5"/>
  </g>
  ${pip(x0 + 46, y0 + 66, 0)}${pip(-x0 - 46, -y0 - 66, 180)}
  <path d="${title.d}" fill="${INK}"/>
  <circle cx="${dotX}" cy="3" r="10" fill="${AMBER}"/>
  <rect x="-60" y="30" width="120" height="3" rx="1.5" fill="${GOLD}"/>
  <path d="${sub.d}" fill="${GOLD_DK}"/>`;
}
const defs = `<defs>
  <linearGradient id="face" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffaf0"/><stop offset=".6" stop-color="#f6ecd6"/><stop offset="1" stop-color="#eadbb8"/></linearGradient>
  <radialGradient id="glow" cx=".5" cy=".46" r=".55"><stop offset="0" stop-color="#ffb020" stop-opacity=".42"/><stop offset=".55" stop-color="#ff8a00" stop-opacity=".12"/><stop offset="1" stop-color="#ff8a00" stop-opacity="0"/></radialGradient>
  <filter id="shadow" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="10" stdDeviation="12" flood-color="#000" flood-opacity=".55"/></filter>
</defs>`;

// App icon: dark rounded tile, a warm studio glow, the card tilted like it's just been dealt.
const icon = (rounded, scale) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${defs}
  <rect width="512" height="512" rx="${rounded ? 112 : 0}" fill="#0e1118"/>
  <rect width="512" height="512" rx="${rounded ? 112 : 0}" fill="url(#glow)"/>
  <g transform="translate(256 258) rotate(-6) scale(${scale})">${card()}</g>
</svg>\n`;
// The card on its own, for the loading screen.
const cardOnly = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-180 -240 360 480">${defs}${card()}</svg>\n`;

fs.writeFileSync(path.join(pub, 'icon.svg'), icon(true, 0.98));
fs.writeFileSync(path.join(pub, 'logo-card.svg'), cardOnly);
const maskable = icon(false, 0.74); // Android crops to a circle or squircle: keep the card inside the middle 80%.

(async () => {
  const { chromium } = require('playwright');
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const shot = async (svg, size, file) => {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(`<html><body style="margin:0;background:transparent">${svg.replace('<svg ', `<svg width="${size}" height="${size}" `)}</body></html>`);
    await page.screenshot({ path: path.join(pub, file), omitBackground: true });
  };
  const full = icon(false, 0.98); // iOS rounds the corners itself, so its icon is square
  await shot(full, 180, 'icon-180.png');
  await shot(icon(true, 0.98), 192, 'icon-192.png');
  await shot(icon(true, 0.98), 512, 'icon-512.png');
  await shot(maskable, 512, 'icon-maskable-512.png');
  await browser.close();
  console.log('wrote icon.svg, logo-card.svg and the PNG icons');
})();
