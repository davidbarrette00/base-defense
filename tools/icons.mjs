// Draws the app icons from the game's own soldiers. Needs Playwright and `npm start` running on port 8080.
import { createRequire } from 'node:module'; import { writeFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright'), b = await chromium.launch(), p = await b.newPage(); await p.goto(process.argv[2] || 'http://localhost:8080/');
for (const [n, s, m] of [['icon-180', 180, 1], ['icon-192', 192, 1], ['icon-512', 512, 1], ['icon-maskable-512', 512, .8]]) {
  const u = await p.evaluate(async ([s, m]) => { const { ATLAS } = await import('./js/atlas.js'), i = new Image(); i.src = 'art/army.webp'; await i.decode(); const c = document.createElement('canvas'); c.width = c.height = s; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.scale(s, s); const k = g.createLinearGradient(0, 0, 0, 1); k.addColorStop(0, '#8d7a4c'); k.addColorStop(1, '#6b5535'); g.fillStyle = k; g.fillRect(0, 0, 1, 1);
    g.translate(.5, .5); g.scale(m, m); const d = (n, x, y, z) => { const a = ATLAS[n]; if (!a) return; const q = z / a[6]; g.drawImage(i, a[0], a[1], a[2], a[3], x - a[4] * q, y - a[5] * q, a[2] * q, a[3] * q); }; g.fillStyle = '#c0a878'; g.fillRect(-1, .2, 2, .08); g.fillStyle = '#2e2216'; g.fillRect(-1, .27, 2, .5); d('rifle@icon', 0, .4, .78); g.fillStyle = '#b9a173'; g.fillRect(-1, .36, 2, .5); for (let j = -2; j < 3; j++) d('sandbags', j * .36, .42, .4); return c.toDataURL(); }, [s, m]);
  writeFileSync(new URL(`../icons/${n}.png`, import.meta.url), Buffer.from(u.split(',')[1], 'base64'));
} await b.close();
