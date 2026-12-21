// Quick look: node shots.mjs ../dist-web outdir w h "demo=talk" "demo=paywall" ...
import chromium from '@sparticuz/chromium';
import puppeteer from 'puppeteer-core';
import http from 'node:http';
import handler from 'serve-handler';
import fs from 'node:fs';
const [, , dist, out, w, h, ...qs] = process.argv;
fs.mkdirSync(out, { recursive: true });
const server = http.createServer((req, res) => handler(req, res, { public: dist, rewrites: [{ source: '**', destination: '/index.html' }] }));
await new Promise((r) => server.listen(8771, r));
const browser = await puppeteer.launch({ executablePath: await chromium.executablePath(), args: chromium.args, headless: true });
const page = await browser.newPage();
page.on('pageerror', (e) => console.log('PAGEERROR', String(e)));
page.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE', m.text().slice(0, 300)); });
await page.setViewport({ width: Number(w), height: Number(h), deviceScaleFactor: 2, isMobile: true, hasTouch: true });
for (const q of qs) {
  await page.goto(`http://localhost:8771/?${q}`, { waitUntil: 'networkidle0' });
  await new Promise((r) => setTimeout(r, 600));
  const name = q.replace(/[^a-z0-9]+/gi, '_');
  await page.screenshot({ path: `${out}/${name}.png`, fullPage: false });
}
await browser.close(); server.close();
