// TenFold card backs: the collectable designs on the back of your answer cards.
// Shared by the 3D table (stage.js draws them as textures) and the collection screen (app.js draws thumbnails).
// how: 'start' (everyone), 'level:N', 'streak:N' (longest streak), 'box' (only from the daily prize box),
// 'unlimited' (TenFold Unlimited), 'december' (free all December).
(function (root) {
  'use strict';
  const BACKS = [
    { id: 'classic', name: 'Studio Classic', how: 'start', bg: ['#13203f', '#0b1530'], ink: '#c9a24d', pattern: 'lattice', mark: 'TF' },
    { id: 'crimson', name: 'Red Velvet', how: 'level:3', bg: ['#5a0f1c', '#2c0710'], ink: '#e8b45a', pattern: 'diamonds', mark: '♦' },
    { id: 'emerald', name: 'Emerald Club', how: 'streak:3', bg: ['#0d4a37', '#06261c'], ink: '#9fe3c3', pattern: 'stripes', mark: '♣' },
    { id: 'midnight', name: 'Midnight Stars', how: 'box', bg: ['#0a0c1c', '#020309'], ink: '#cfd8ff', pattern: 'stars', mark: '★' },
    { id: 'neon', name: 'Neon Grid', how: 'level:6', bg: ['#1b0838', '#08021a'], ink: '#38f2ff', pattern: 'grid', mark: '10', glow: '#ff3df0' },
    { id: 'aurora', name: 'Aurora', how: 'box', bg: ['#071d2e', '#040b14'], ink: '#7cf5c4', pattern: 'waves', mark: '∿', glow: '#a86bff' },
    { id: 'royal', name: 'Royal Flush', how: 'streak:7', bg: ['#2d1257', '#150828'], ink: '#f3cf6b', pattern: 'diamonds', mark: '♛' },
    { id: 'festive', name: 'Christmas Special', how: 'december', bg: ['#0f4a2a', '#062414'], ink: '#ffffff', pattern: 'snow', mark: '❄', glow: '#e8344a' },
    { id: 'gold', name: '24 Carat', how: 'unlimited', bg: ['#f6d77a', '#a8761e'], ink: '#5a3c08', pattern: 'sunburst', mark: '∞' },
    { id: 'diamond', name: 'Diamond', how: 'unlimited', bg: ['#dff3ff', '#7fb3d9'], ink: '#123a5c', pattern: 'facets', mark: '◆', glow: '#ffffff' },
  ];

  // Draws a back onto a 2D canvas context, w x h (the cards are 360 x 500 in layout units).
  function draw(g, id, w, h) {
    const b = BACKS.find((x) => x.id === id) || BACKS[0];
    const sx = w / 360, sy = h / 500;
    g.save();
    g.scale(sx, sy);
    const W = 360, H = 500;
    const grad = g.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, b.bg[0]); grad.addColorStop(1, b.bg[1]);
    g.fillStyle = grad; g.fillRect(0, 0, W, H);
    g.save();
    g.beginPath(); g.rect(18, 18, W - 36, H - 36); g.clip();
    g.strokeStyle = b.ink; g.fillStyle = b.ink; g.lineWidth = 2; g.globalAlpha = 0.5;
    const rnd = (() => { let s = 7; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();
    if (b.pattern === 'lattice') {
      for (let x = -500; x < 860; x += 34) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 500, 500); g.stroke(); g.beginPath(); g.moveTo(x + 500, 0); g.lineTo(x, 500); g.stroke(); }
    } else if (b.pattern === 'diamonds') {
      g.globalAlpha = 0.28;
      for (let y = 0; y < H + 40; y += 40) for (let x = (y / 40) % 2 ? 20 : 0; x < W + 40; x += 40) {
        g.beginPath(); g.moveTo(x, y - 14); g.lineTo(x + 10, y); g.lineTo(x, y + 14); g.lineTo(x - 10, y); g.closePath(); g.fill();
      }
    } else if (b.pattern === 'stripes') {
      g.globalAlpha = 0.22; g.lineWidth = 10;
      for (let x = -H; x < W + H; x += 30) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + H, H); g.stroke(); }
    } else if (b.pattern === 'stars') {
      for (let i = 0; i < 140; i++) { g.globalAlpha = 0.25 + rnd() * 0.7; g.beginPath(); g.arc(rnd() * W, rnd() * H, rnd() * 1.8 + 0.4, 0, Math.PI * 2); g.fill(); }
    } else if (b.pattern === 'grid') {
      g.globalAlpha = 0.45; g.lineWidth = 1.5;
      for (let x = 0; x <= W; x += 24) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
      for (let y = 0; y <= H; y += 24) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
      g.strokeStyle = b.glow; g.globalAlpha = 0.6; g.lineWidth = 3; g.strokeRect(36, 36, W - 72, H - 72);
    } else if (b.pattern === 'waves') {
      g.lineWidth = 3;
      for (let k = 0; k < 14; k++) {
        g.strokeStyle = k % 2 ? b.ink : b.glow; g.globalAlpha = 0.18 + (k % 3) * 0.08;
        g.beginPath();
        for (let x = 0; x <= W; x += 6) g.lineTo(x, 40 + k * 32 + Math.sin(x / 38 + k) * 14);
        g.stroke();
      }
    } else if (b.pattern === 'snow') {
      for (let i = 0; i < 70; i++) { g.globalAlpha = 0.35 + rnd() * 0.5; g.beginPath(); g.arc(rnd() * W, rnd() * H, rnd() * 3 + 1, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = b.glow; g.globalAlpha = 0.85; g.fillRect(W / 2 - 9, 0, 18, H); g.fillRect(0, H / 2 - 9, W, 18);
    } else if (b.pattern === 'sunburst') {
      g.globalAlpha = 0.3;
      for (let a = 0; a < Math.PI * 2; a += Math.PI / 18) {
        g.beginPath(); g.moveTo(W / 2, H / 2); g.arc(W / 2, H / 2, 600, a, a + Math.PI / 36); g.closePath(); g.fill();
      }
    } else if (b.pattern === 'facets') {
      g.globalAlpha = 0.35; g.lineWidth = 1.5;
      for (let i = 0; i < 26; i++) { g.beginPath(); g.moveTo(W / 2, H / 2); g.lineTo(rnd() * W, rnd() < 0.5 ? 0 : H); g.stroke(); g.beginPath(); g.moveTo(W / 2, H / 2); g.lineTo(rnd() < 0.5 ? 0 : W, rnd() * H); g.stroke(); }
    }
    g.restore();
    g.globalAlpha = 1;
    g.strokeStyle = b.ink; g.lineWidth = 6; g.strokeRect(18, 18, W - 36, H - 36);
    g.lineWidth = 1.5; g.globalAlpha = 0.6; g.strokeRect(30, 30, W - 60, H - 60); g.globalAlpha = 1;
    // The emblem in the middle.
    g.fillStyle = b.bg[1]; g.beginPath(); g.arc(W / 2, H / 2, 74, 0, Math.PI * 2); g.fill();
    if (b.glow) { g.shadowColor = b.glow; g.shadowBlur = 24; }
    g.strokeStyle = b.ink; g.lineWidth = 4; g.stroke();
    g.shadowBlur = 0;
    g.fillStyle = b.ink; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `800 ${b.mark.length > 1 ? 60 : 70}px Fraunces, Georgia, serif`;
    g.fillText(b.mark, W / 2, H / 2 + 4);
    g.restore();
  }
  root.TF_BACKS = { list: BACKS, draw };
})(typeof window !== 'undefined' ? window : globalThis);
