// Web preview only: ?demo=welcome|talk|talk-empty|notes|note|settings|language|privacy|paywall&pro=1&size=large|larger|largest&contrast=1
// Seeds sample notes so screens can be previewed, tested and screenshotted. Never used in the apps.
import { parseData } from './state/data';
import type { DemoSetup, PaywallSource, Route } from './state/AppContext';
import type { TextSize } from './ui/theme';
import { dayKey } from './core';

const SAMPLES = [
  'Hi Margaret, thank you so much for the lovely flowers. They really brightened up the kitchen. Shall we have tea on Sunday?',
  'Shopping list.\nMilk, bread, eggs and the blood pressure tablets from the pharmacy.\nBirthday card for Sam.',
  'Dear Dr. Patel, I would like to move my appointment on Thursday the 14th to the following week if possible. Mornings are best for me. Thank you, Ruth.',
  'Remember to call the plumber about the kitchen tap before Friday.',
  'Happy anniversary, you two. Forty years! We are so proud of you and can’t wait to celebrate on Saturday.',
];

export async function loadDemo(): Promise<DemoSetup | null> {
  const q = new URLSearchParams(globalThis.location?.search ?? '');
  const mode = q.get('demo');
  if (!mode) return null;
  const data = parseData(null, 'en-US');
  data.prefs.onboarded = mode !== 'welcome';
  data.prefs.textSize = (q.get('size') as TextSize) || 'larger';
  data.prefs.contrast = q.get('contrast') === '1';
  data.prefs.delivered = Number(q.get('delivered') ?? '0');
  const now = Date.now();
  // Sample notes at friendly daytime hours, so screenshots never say 3 AM.
  const base = new Date(); base.setHours(10, 20, 0, 0);
  const t0 = base.getTime() <= now ? base.getTime() : base.getTime() - 24 * 3600_000;
  const empty = mode === 'talk-empty' || mode === 'notes-empty' || mode === 'welcome';
  if (!empty) {
    data.notes = SAMPLES.map((text, i) => ({ id: `n${i}`, text, createdAt: t0 - i * 26 * 3600_000, updatedAt: t0 - i * 26 * 3600_000, talkSeconds: 40 }));
  }
  const used = Number(q.get('used') ?? '1');
  data.usage = { day: dayKey(now), started: used };
  if (mode === 'talk') data.draftId = 'n0';
  const route: Route =
    mode === 'welcome' ? { name: 'welcome' }
    : mode === 'notes' || mode === 'notes-empty' ? { name: 'notes' }
    : mode === 'note' ? { name: 'note', id: 'n2' }
    : mode === 'settings' ? { name: 'settings' }
    : mode === 'language' ? { name: 'language' }
    : mode === 'privacy' ? { name: 'privacy' }
    : mode === 'paywall' ? { name: 'paywall', source: (q.get('source') as PaywallSource) || 'demo' }
    : { name: 'talk' };
  return { data, route, isPro: q.get('pro') === '1' };
}
