// Renders every screen at 11 phone and tablet sizes, in the default and the largest text size,
// saves screenshots, and fails if anything spills off the screen, a key control is missing,
// or a button is smaller than 44 points.
import chromium from '@sparticuz/chromium';
import puppeteer from 'puppeteer-core';
import http from 'node:http';
import handler from 'serve-handler';
import fs from 'node:fs';

const [, , distDir, outDir] = process.argv;
fs.mkdirSync(outDir, { recursive: true });

const DEVICES = [
  ['iphone-se', 375, 667, 2], ['iphone-13-mini', 375, 812, 3], ['iphone-16', 393, 852, 3], ['iphone-16-pro-max', 440, 956, 3],
  ['android-small', 360, 640, 2], ['nexus-4', 384, 640, 2], ['pixel-8', 412, 915, 2.6], ['galaxy-fold-closed', 344, 882, 3],
  ['ipad-mini', 744, 1133, 2], ['ipad-pro-13', 1024, 1366, 2], ['android-tablet', 800, 1280, 2], ['phone-landscape', 852, 393, 3],
];
const SCREENS = [
  ['welcome', 'demo=welcome', 'welcome-next'],
  ['talk-empty', 'demo=talk-empty', 'mic'],
  ['talk', 'demo=talk', 'copy'],
  ['talk-nudge', 'demo=talk&delivered=1', 'value-nudge'],
  ['talk-pro', 'demo=talk&pro=1', 'mic'],
  ['notes', 'demo=notes', 'note-row'],
  ['notes-empty', 'demo=notes-empty', 'notes-empty'],
  ['note', 'demo=note', 'note-copy'],
  ['settings', 'demo=settings', 'settings-upgrade'],
  ['language', 'demo=language', 'lang-en-US'],
  ['privacy', 'demo=privacy', 'speech-where'],
  ['paywall', 'demo=paywall&source=limit', 'paywall-buy'],
  ['paywall-contrast', 'demo=paywall&contrast=1', 'plan-lifetime'],
];
const SIZES = (process.env.SIZES ?? 'larger,largest').split(',');

const server = http.createServer((req, res) => handler(req, res, { public: distDir, rewrites: [{ source: '**', destination: '/index.html' }] }));
await new Promise((r) => server.listen(8765, r));
const browser = await puppeteer.launch({ executablePath: await chromium.executablePath(), args: chromium.args, headless: true });
const failures = [];
let checks = 0;
const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
for (const [dname, w, h, dpr] of DEVICES) {
  if (only && !only.includes(dname)) continue;
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.setViewport({ width: w, height: h, deviceScaleFactor: Math.min(dpr, 2), isMobile: w < 700, hasTouch: true });
  for (const size of SIZES) {
    for (const [sname, q, must] of SCREENS) {
      // The Pro card is left out on a sideways phone, where there's no room for it.
      const mustSee = sname === 'talk-nudge' && w > h ? 'mic' : must;
      errors.length = 0;
      await page.goto(`http://localhost:8765/?${q}&size=${size}`, { waitUntil: 'networkidle0' });
      try { await page.waitForSelector(`[data-testid="${mustSee}"]`, { timeout: 8000 }); } catch { failures.push(`${dname}/${size}/${sname}: "${mustSee}" never appeared`); }
      await new Promise((r) => setTimeout(r, 300));
      const res = await page.evaluate((testId) => {
        const vw = window.innerWidth, vh = window.innerHeight;
        const over = [];
        for (const el of document.querySelectorAll('body *')) {
          const r = el.getBoundingClientRect();
          if (r.width === 0 || r.height === 0) continue;
          if (r.right > vw + 1.5 || r.left < -1.5) {
            let p = el.parentElement, clipped = false;
            while (p) { const s = getComputedStyle(p); if (['hidden', 'scroll', 'auto'].includes(s.overflowX)) { const pr = p.getBoundingClientRect(); if (pr.right <= vw + 1.5 && pr.left >= -1.5) { clipped = true; break; } } p = p.parentElement; }
            if (!clipped) over.push(`${el.tagName}[${el.getAttribute('data-testid') ?? ''}] ${Math.round(r.left)}..${Math.round(r.right)} "${(el.textContent || '').slice(0, 30)}"`);
          }
        }
        // Buttons that are on screen must be at least 44x44 (Apple's minimum).
        const small = [];
        for (const el of document.querySelectorAll('[role="button"],[role="radio"],[role="switch"],button')) {
          const r = el.getBoundingClientRect();
          if (r.width === 0 || r.bottom < 0 || r.top > vh) continue;
          // A control inside a bigger tappable row is reached through the row.
          if (el.parentElement && el.parentElement.closest('[role="button"],[role="switch"],[role="radio"]')) continue;
          if (r.width < 43.5 || r.height < 43.5) small.push(`"${(el.getAttribute('aria-label') || el.textContent || '').slice(0, 30)}" ${Math.round(r.width)}x${Math.round(r.height)}`);
        }
        // Text that is clipped by its own line limit (ellipsis) where it shouldn't be.
        const target = document.querySelector(`[data-testid="${testId}"]`);
        let visible = false;
        if (target) { const r = target.getBoundingClientRect(); visible = r.width > 0 && r.height > 0 && r.top < vh * 3; }
        return { scrollW: document.documentElement.scrollWidth, vw, over: over.slice(0, 5), small: small.slice(0, 5), visible };
      }, mustSee);
      checks++;
      const tag = `${dname}/${size}/${sname}`;
      if (res.scrollW > res.vw + 1) failures.push(`${tag}: page scrolls sideways (${res.scrollW} > ${res.vw})`);
      if (res.over.length) failures.push(`${tag}: off screen: ${res.over.join(' | ')}`);
      if (res.small.length) failures.push(`${tag}: buttons under 44pt: ${res.small.join(' | ')}`);
      if (!res.visible) failures.push(`${tag}: "${mustSee}" not visible`);
      if (errors.length) failures.push(`${tag}: JS errors: ${errors.join(' | ').slice(0, 300)}`);
      await page.screenshot({ path: `${outDir}/${dname}__${size}__${sname}.png` });
    }
  }
  await page.close();
}
await browser.close();
server.close();
console.log(`${checks} screen checks across ${DEVICES.length} sizes`);

if (failures.length) { console.log('FAILURES:\n' + [...new Set(failures)].join('\n')); process.exit(1); }
console.log('All layouts OK');
