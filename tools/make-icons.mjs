// Draws the home-screen icons with a canvas in a headless browser and saves them as
// icon-180.png, icon-192.png and icon-512.png: a hole with a pink rim on the grass, an apple
// tipping in. Run once when the look changes: node tools/make-icons.mjs
import { writeFile } from 'node:fs/promises';
import { chromium } from './playwright.mjs';

const draw = size => {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const s = size / 512;
  g.scale(s, s);
  // Grass with mowed stripes.
  g.fillStyle = '#7fd957'; g.fillRect(0, 0, 512, 512);
  g.fillStyle = '#6cc94a';
  for (let x = -512; x < 512; x += 96) { g.beginPath(); g.moveTo(x, 512); g.lineTo(x + 48, 512); g.lineTo(x + 560, 0); g.lineTo(x + 512, 0); g.fill(); }
  // The hole: a dark shaft lit at the top, then a thick pink rim with a plum outline.
  const cx = 256, cy = 300, rx = 170, ry = 120;
  g.fillStyle = '#2a1a3d'; g.beginPath(); g.ellipse(cx, cy + 6, rx + 30, ry + 26, 0, 0, 7); g.fill();
  g.fillStyle = '#ff5fa2'; g.beginPath(); g.ellipse(cx, cy, rx + 22, ry + 18, 0, 0, 7); g.fill();
  const grd = g.createLinearGradient(0, cy - ry, 0, cy + ry);
  grd.addColorStop(0, '#5a2f8f'); grd.addColorStop(0.55, '#140a24');
  g.fillStyle = grd; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, 7); g.fill();
  g.strokeStyle = '#ffffff'; g.globalAlpha = 0.45; g.lineWidth = 10;
  g.beginPath(); g.ellipse(cx, cy - 4, rx + 10, ry + 8, 0, Math.PI * 1.1, Math.PI * 1.45); g.stroke();
  g.globalAlpha = 1;
  // An apple tipping in.
  g.save(); g.translate(300, 230); g.rotate(0.5);
  g.fillStyle = '#2a1a3d'; g.beginPath(); g.ellipse(0, 0, 78, 72, 0, 0, 7); g.fill();
  g.fillStyle = '#ff3b4e'; g.beginPath(); g.ellipse(0, 0, 68, 62, 0, 0, 7); g.fill();
  g.fillStyle = '#ff8a96'; g.beginPath(); g.ellipse(-24, -22, 16, 11, -0.6, 0, 7); g.fill();
  g.strokeStyle = '#2a1a3d'; g.lineWidth = 12; g.lineCap = 'round';
  g.beginPath(); g.moveTo(0, -58); g.lineTo(6, -92); g.stroke();
  g.fillStyle = '#3ccf4e'; g.beginPath(); g.ellipse(30, -84, 26, 12, -0.4, 0, 7); g.fill();
  g.lineWidth = 6; g.stroke();
  g.restore();
  return c.toDataURL('image/png');
};

const browser = await chromium.launch();
const page = await browser.newPage();
for (const size of [180, 192, 512]) {
  const url = await page.evaluate(draw, size);
  await writeFile(new URL(`../icon-${size}.png`, import.meta.url), Buffer.from(url.split(',')[1], 'base64'));
}
await browser.close();
console.log('icons written');
