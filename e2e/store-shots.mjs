// Builds App Store and Google Play screenshots from the real app screens (web preview with sample notes).
// node store-shots.mjs ../dist-web ..   -> writes ../store/
import chromium from '@sparticuz/chromium';
import puppeteer from 'puppeteer-core';
import http from 'node:http';
import handler from 'serve-handler';
import fs from 'node:fs';

const [, , dist, root] = process.argv;
const raw = `${root}/store/raw`;
fs.mkdirSync(raw, { recursive: true });
const fontDir = (name) => fs.readdirSync(`${dist}/assets/node_modules/@expo-google-fonts/${name.dir}/${name.sub}`).find((f) => f.endsWith('.ttf'));
const F = {
  display: `/assets/node_modules/@expo-google-fonts/fraunces/600SemiBold/${fontDir({ dir: 'fraunces', sub: '600SemiBold' })}`,
  body: `/assets/node_modules/@expo-google-fonts/atkinson-hyperlegible/400Regular/${fontDir({ dir: 'atkinson-hyperlegible', sub: '400Regular' })}`,
  bold: `/assets/node_modules/@expo-google-fonts/atkinson-hyperlegible/700Bold/${fontDir({ dir: 'atkinson-hyperlegible', sub: '700Bold' })}`,
};
fs.copyFileSync(`${root}/assets/icon-512.png`, `${dist}/store-icon.png`);
const server = http.createServer((req, res) => handler(req, res, { public: dist }));
await new Promise((r) => server.listen(8768, r));
const browser = await puppeteer.launch({ executablePath: await chromium.executablePath(), args: chromium.args, headless: true });
const page = await browser.newPage();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const SHOTS = [
  { id: '1-home', q: 'demo=talk&size=larger', title: 'Tap once. Just talk.', sub: 'Your words appear in big, clear text.' },
  { id: '2-listening', q: 'demo=talk-empty&size=larger', title: 'Watch your words appear', sub: 'Say “new line” or “question mark” as you go.', listen: true },
  { id: '3-share', q: 'demo=note&size=larger', title: 'Copy, share, or listen', sub: 'Send it in a text or email, or hear it read aloud.' },
  { id: '4-size', q: 'demo=welcome&size=largest', title: 'Text as big as you need', sub: 'Three sizes, high contrast and an easy-to-read font.', next: 1 },
  { id: '5-notes', q: 'demo=notes&size=larger&pro=1', title: 'Every note, kept safe', sub: 'A simple list. Tap a note to read, copy or add more.' },
  { id: '6-privacy', q: 'demo=privacy&size=larger', title: 'Your words stay yours', sub: 'No account. No ads. Notes stay on this phone.' },
];

async function captureRaw(w, h, dpr, tag) {
  await page.setViewport({ width: w, height: h, deviceScaleFactor: dpr, isMobile: w < 700, hasTouch: true });
  for (const s of SHOTS) {
    await page.goto(`http://localhost:8768/?${s.q}`, { waitUntil: 'networkidle0' });
    await sleep(500);
    for (let i = 0; i < (s.next ?? 0); i++) { await page.click('[data-testid="welcome-next"]'); await sleep(400); }
    if (s.listen) { await page.click('[data-testid="mic"]'); await sleep(2300); }
    await page.screenshot({ path: `${raw}/${tag}-${s.id}.png` });
    if (s.listen) { await page.click('[data-testid="mic"]'); await sleep(300); }
  }
}

const FONTS = `@font-face{font-family:D;src:url(${F.display})}@font-face{font-family:B;src:url(${F.body})}@font-face{font-family:BB;src:url(${F.bold})}`;

async function compose(W, H, tag, outDir, frameW) {
  fs.mkdirSync(outDir, { recursive: true });
  await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
  for (const s of SHOTS) {
    const img = fs.readFileSync(`${raw}/${tag}-${s.id}.png`).toString('base64');
    const base = Math.min(W, H * 0.56);
    const html = `<!doctype html><html><head><style>${FONTS}
      body{margin:0;width:${W}px;height:${H}px;overflow:hidden;background:radial-gradient(120% 80% at 20% 0%,#FBF8F2 0%,#F4EFE6 45%,#EAE2D3 100%);font-family:B}
      .t{font-family:D;color:#1D1A16;font-size:${Math.round(base * 0.085)}px;line-height:1.06;letter-spacing:-0.02em;text-align:center;padding:0 ${Math.round(W * 0.07)}px}
      .s{font-family:B;color:#4E473E;font-size:${Math.round(base * 0.046)}px;line-height:1.35;text-align:center;margin-top:${Math.round(H * 0.012)}px;padding:0 ${Math.round(W * 0.12)}px}
      .f{position:absolute;left:50%;transform:translateX(-50%);top:${Math.round(H * 0.215)}px;width:${frameW}px;border-radius:${Math.round(frameW * 0.11)}px;background:#1D1A16;padding:${Math.round(frameW * 0.028)}px;box-shadow:0 ${Math.round(H * 0.02)}px ${Math.round(H * 0.05)}px rgba(58,42,24,.22)}
      .f img{display:block;width:100%;border-radius:${Math.round(frameW * 0.085)}px}
      .dot{display:inline-block;width:${Math.round(base * 0.016)}px;height:${Math.round(base * 0.016)}px;border-radius:50%;background:#A9432B;margin:0 auto ${Math.round(H * 0.014)}px}
      </style></head><body>
      <div style="padding-top:${Math.round(H * 0.055)}px;text-align:center"><span class="dot"></span></div>
      <div class="t">${s.title}</div><div class="s">${s.sub}</div>
      <div class="f"><img src="data:image/png;base64,${img}"/></div></body></html>`;
    fs.writeFileSync(`${dist}/compose.html`, html);
    await page.goto('http://localhost:8768/compose.html', { waitUntil: 'networkidle0' });
    await page.evaluate(() => document.fonts.ready);
    await sleep(200);
    await page.screenshot({ path: `${outDir}/${s.id}.png` });
  }
}

// Phone: 430x932 css (6.9"), tablet: 1024x1366 css.
await captureRaw(430, 932, 3, 'phone');
await captureRaw(1024, 1366, 2, 'tablet');
await compose(1320, 2868, 'phone', `${root}/store/app-store/iphone-6.9in-1320x2868`, 1080);
await compose(2064, 2752, 'tablet', `${root}/store/app-store/ipad-13in-2064x2752`, 1500);
await compose(1080, 1920, 'phone', `${root}/store/google-play/phone-1080x1920`, 620);
await compose(1600, 2560, 'tablet', `${root}/store/google-play/tablet-1600x2560`, 1180);

// Google Play feature graphic and icon.
fs.mkdirSync(`${root}/store/google-play`, { recursive: true });
fs.copyFileSync(`${root}/assets/icon-512.png`, `${root}/store/google-play/icon-512.png`);
await page.setViewport({ width: 1024, height: 500, deviceScaleFactor: 1 });
const phone = fs.readFileSync(`${raw}/phone-1-home.png`).toString('base64');
fs.writeFileSync(`${dist}/compose.html`, `<!doctype html><html><head><style>${FONTS}body{margin:0;width:1024px;height:500px;overflow:hidden;background:radial-gradient(120% 120% at 15% 10%,#FBF8F2,#F4EFE6 50%,#E8DFCF);font-family:B;position:relative}</style></head><body>
  <div style="position:absolute;left:72px;top:118px;width:520px">
    <div style="display:flex;align-items:center;gap:14px"><img src="/store-icon.png" style="width:64px;height:64px;border-radius:16px"/><span style="font-family:D;font-size:40px;color:#1D1A16">Saywell</span></div>
    <div style="font-family:D;font-size:56px;line-height:1.04;color:#1D1A16;margin-top:26px;letter-spacing:-1px">Just talk.<br/>Saywell writes it down.</div>
    <div style="font-size:22px;color:#4E473E;margin-top:16px">Big, clear voice typing. Copy, share or listen.</div>
  </div>
  <div style="position:absolute;right:86px;top:56px;width:250px;border-radius:30px;background:#1D1A16;padding:8px;transform:rotate(4deg);box-shadow:0 20px 50px rgba(58,42,24,.25)"><img src="data:image/png;base64,${phone}" style="width:100%;display:block;border-radius:23px"/></div>
</body></html>`);
await page.goto('http://localhost:8768/compose.html', { waitUntil: 'networkidle0' });
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: `${root}/store/google-play/feature-graphic-1024x500.png` });

// Website images: three phone shots and an Open Graph card.
const site = `${root}/landing/assets`;
fs.mkdirSync(site, { recursive: true });
for (const [i, id] of [[1, '1-home'], [2, '2-listening'], [3, '3-share']]) fs.copyFileSync(`${raw}/phone-${id}.png`, `${site}/shot-${i}.png`);
await page.setViewport({ width: 1200, height: 630, deviceScaleFactor: 1 });
fs.writeFileSync(`${dist}/compose.html`, fs.readFileSync(`${dist}/compose.html`, 'utf8').replace(/width:1024px;height:500px/, 'width:1200px;height:630px').replace('top:118px', 'top:170px').replace('top:56px', 'top:80px').replace('width:250px', 'width:300px'));
await page.goto('http://localhost:8768/compose.html', { waitUntil: 'networkidle0' });
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: `${site}/og.png` });
fs.copyFileSync(`${root}/assets/icon-512.png`, `${site}/icon.png`);
fs.rmSync(`${dist}/compose.html`); fs.rmSync(`${dist}/store-icon.png`);

await browser.close();
server.close();
console.log('store images written');
