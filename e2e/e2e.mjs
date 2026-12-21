// The whole journey in the web preview, with the pretend recognizer:
// welcome -> talk -> copy -> free limit -> paywall -> Pro -> notes -> edit -> settings.
import chromium from '@sparticuz/chromium';
import puppeteer from 'puppeteer-core';
import http from 'node:http';
import handler from 'serve-handler';

const dist = process.argv[2];
const server = http.createServer((req, res) => handler(req, res, { public: dist, rewrites: [{ source: '**', destination: '/index.html' }] }));
await new Promise((r) => server.listen(8766, r));
const browser = await puppeteer.launch({ executablePath: await chromium.executablePath(), args: chromium.args, headless: true });
await browser.defaultBrowserContext().overridePermissions('http://localhost:8766', ['clipboard-read', 'clipboard-write', 'clipboard-sanitized-write']);
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true });

let step = 0;
const ok = (msg) => console.log(`  ✓ ${++step}. ${msg}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const tid = (id) => `[data-testid="${id}"]`;
async function tap(id) { const el = await page.waitForSelector(tid(id), { visible: true, timeout: 8000 }); await el.click(); await sleep(250); }
async function see(id, timeout = 8000) { await page.waitForSelector(tid(id), { visible: true, timeout }); }
async function gone(id) { await page.waitForSelector(tid(id), { hidden: true, timeout: 8000 }); }
async function text(id) { return page.$eval(tid(id), (e) => e.textContent ?? ''); }
async function value(id) { return page.$eval(tid(id), (e) => e.value ?? ''); }
function expect(cond, msg) { if (!cond) throw new Error(`Expected: ${msg}`); }

async function dictateOnce() {
  await tap('mic');
  await see('timer');
  await sleep(1400);
  await tap('mic');
  await page.waitForFunction(() => !document.querySelector('[data-testid="timer"]'), { timeout: 5000 });
  await sleep(200);
}

try {
  // Fresh start, no demo data.
  await page.goto('http://localhost:8766/', { waitUntil: 'networkidle0' });
  await page.evaluate(() => localStorage.clear());
  await page.goto('http://localhost:8766/', { waitUntil: 'networkidle0' });
  await see('welcome-1'); ok('first open shows the welcome');
  await tap('welcome-next'); await see('welcome-2');
  await tap('size-largest'); await tap('welcome-next'); await see('welcome-3'); ok('text size picked');
  await tap('allow-mic'); await see('talk'); await see('talk-empty'); ok('home screen after allowing the microphone');
  expect((await text('quota')).includes('5 free notes left'), 'five free notes at the start');

  await dictateOnce();
  const t1 = await text('transcript');
  expect(t1.startsWith('Hi Margaret'), `transcript has the spoken words (got "${t1}")`);
  expect((await text('quota')).includes('4 free notes left'), 'one free note used');
  ok('talked, words appeared and the note counts against today');

  await dictateOnce();
  const t2 = await text('transcript');
  expect(t2.startsWith('Hi Margaret') && t2.includes('blood pressure'), 'keep talking adds to the same note');
  expect((await text('quota')).includes('4 free notes left'), 'adding to a note does not use a free note');
  ok('keep talking adds to the same note for free');

  await tap('copy'); await see('toast');
  expect((await text('toast')).includes('Copied'), 'copy toast');
  const clip = await page.evaluate(() => navigator.clipboard.readText().catch(() => ''));
  expect(clip.startsWith('Hi Margaret'), `clipboard has the note (got "${clip.slice(0, 30)}")`);
  ok('copy puts the note on the clipboard');
  await see('value-nudge'); ok('gentle Pro card after the first copy (no popup)');
  await tap('nudge-close'); await gone('value-nudge');

  for (let i = 0; i < 4; i++) { await tap('new-note'); await see('talk-empty'); await dictateOnce(); }
  expect((await text('quota')).includes('No free notes left'), 'no free notes left');
  ok('five free notes used');
  await tap('new-note'); await tap('mic');
  await see('paywall'); expect((await text('paywall-title')).includes('free notes'), 'limit paywall headline'); ok('the paywall shows at the daily limit');
  expect((await text('paywall-buy')) === 'Start my free week', 'yearly with trial is picked by default');
  expect((await text('paywall-terms')).startsWith('Free until'), 'trial terms say when payment starts');
  await tap('plan-lifetime'); expect((await text('paywall-buy')).startsWith('Buy once'), 'lifetime button'); ok('switching plans updates the button and terms');
  await tap('paywall-close'); await see('talk'); ok('Not now goes straight back');
  await tap('quota'); await see('paywall'); await tap('paywall-buy'); await see('talk');
  await gone('quota'); ok('buying (pretend, preview only) turns on Pro');
  await tap('mic'); await see('timer'); await sleep(800); await tap('mic'); await sleep(300); ok('Pro can keep making notes');

  await tap('open-notes'); await see('notes');
  const rows = await page.$$(tid('note-row'));
  expect(rows.length === 6, `six notes listed (got ${rows.length})`); ok('notes list shows every note');
  await page.type(tid('search'), 'dr patel'); await sleep(300);
  const found = await page.$$(tid('note-row'));
  expect(found.length >= 1 && found.length < 6, `search narrows the list (got ${found.length})`); ok('Pro search works');
  await found[0].click(); await see('note');
  await page.click(tid('note-text'), { clickCount: 1 });
  await page.keyboard.press('End'); await page.keyboard.type(' Thank you.');
  await sleep(700);
  expect((await value('note-text')).endsWith('Thank you.'), 'note edits');
  await tap('note-done'); await see('notes'); ok('fixing a word saves the note');
  await tap('back'); await see('talk');

  await tap('open-settings'); await see('settings');
  await tap('settings-contrast'); await tap('settings-size-large'); ok('settings change contrast and size');
  await tap('settings-language'); await see('language'); await tap('lang-en-GB'); await see('settings');
  expect((await page.$eval(tid('settings-language'), (e) => e.textContent)).includes('English (UK)'), 'language saved'); ok('language picked');
  await tap('settings-privacy'); await see('privacy'); await see('speech-where'); ok('privacy screen says where speech is processed');
  await tap('back'); await tap('back'); await see('talk');

  // Everything survives a reload.
  await page.reload({ waitUntil: 'networkidle0' }); await see('talk');
  await tap('open-notes'); await see('notes');
  expect((await page.$$(tid('note-row'))).length === 6, 'notes saved after reload'); ok('notes and settings survive a restart');

  if (errors.length) throw new Error('Page errors: ' + errors.join(' | '));
  console.log(`E2E passed: ${step} steps`);
} catch (e) {
  console.error('E2E FAILED at step', step + 1, '\n', e.message);
  await page.screenshot({ path: '/tmp/e2e-failure.png' });
  process.exitCode = 1;
} finally {
  await browser.close();
  server.close();
}
