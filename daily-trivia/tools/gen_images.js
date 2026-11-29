#!/usr/bin/env node
// Renders public/icon-180.png, icon-192.png and icon-512.png from icon.svg. The social preview is tools/gen_og.js.
// Usage: node tools/gen_images.js   (needs Playwright with Chromium)
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');

const pub = path.join(__dirname, '..', 'public');
const svg = fs.readFileSync(path.join(pub, 'icon.svg'), 'utf8');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  for (const size of [180, 192, 512]) {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(`<html><body style="margin:0;background:#0e1118">${svg.replace('<svg ', `<svg width="${size}" height="${size}" `)}</body></html>`);
    await page.screenshot({ path: path.join(pub, `icon-${size}.png`), omitBackground: false });
  }
  await browser.close();
  console.log('wrote icon-180.png, icon-192.png, icon-512.png');
})();
