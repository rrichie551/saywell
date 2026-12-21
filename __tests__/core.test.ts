import {
  applySpokenPunctuation, canStartNote, countNote, ctaLabel, EMPTY_LIVE, exportText, FALLBACK_PLANS, flush, formatClock, freeLeft,
  friendlyDate, joinText, liveText, maxSeconds, onResult, orderPlans, perMonth, pickDefaultLang, searchNotes, secondsLeftInNote,
  termsLine, titleOf, wordCount, yearlySaving, FREE_NOTES_PER_DAY, type Note, type Plan,
} from '../src/core';
import { dayKey } from '../src/core/notes';

describe('transcript', () => {
  it('shows interim words and commits final ones (iOS style, cumulative)', () => {
    let l = onResult(EMPTY_LIVE, 'hello', false);
    l = onResult(l, 'hello there', false);
    expect(liveText(l)).toBe('hello there');
    l = onResult(l, 'hello there friend', true);
    expect(l).toEqual({ committed: 'hello there friend', partial: '' });
    expect(joinText('', liveText(l))).toBe('Hello there friend');
  });

  it('joins Android segments', () => {
    let l = onResult(EMPTY_LIVE, 'first part', true);
    l = onResult(l, 'second', false);
    expect(liveText(l)).toBe('first part second');
    l = onResult(l, 'second part', true);
    expect(l.committed).toBe('first part second part');
  });

  it('keeps interim words when the recognizer stops early', () => {
    const l = flush(onResult(EMPTY_LIVE, 'unfinished words', false));
    expect(l).toEqual({ committed: 'unfinished words', partial: '' });
  });

  it('capitalizes after a sentence end and after a new line', () => {
    expect(joinText('Hi there.', 'how are you')).toBe('Hi there. How are you');
    expect(joinText('Dear Ann,\n', 'see you soon')).toBe('Dear Ann,\nSee you soon');
    expect(joinText('Hello', ', friend')).toBe('Hello, friend');
    expect(joinText('', '')).toBe('');
  });

  it('turns spoken punctuation into marks', () => {
    expect(applySpokenPunctuation('milk comma bread period new line eggs')).toBe('milk, bread.\nEggs');
    expect(applySpokenPunctuation('are you coming question mark')).toBe('are you coming?');
    expect(applySpokenPunctuation('dear ann new paragraph thank you')).toBe('dear ann\n\nThank you');
    expect(applySpokenPunctuation('wow exclamation mark')).toBe('wow!');
  });

  it('counts words', () => {
    expect(wordCount('  one two\nthree ')).toBe(3);
    expect(wordCount('')).toBe(0);
  });
});

describe('notes', () => {
  const now = new Date(2026, 11, 21, 15, 0).getTime();
  const n = (id: string, text: string, h: number): Note => ({ id, text, createdAt: now - h * 3600_000, updatedAt: now - h * 3600_000 });

  it('makes short titles', () => {
    expect(titleOf('Short note')).toBe('Short note');
    const t = titleOf('This is a fairly long first line that goes on and on past the limit for a list', 40);
    expect(t.length).toBeLessThanOrEqual(41);
    expect(t.endsWith('…')).toBe(true);
  });

  it('searches every word and sorts newest first', () => {
    const notes = [n('a', 'Milk and bread', 5), n('b', 'Call the plumber about milk', 1), n('c', 'Birthday card', 2)];
    expect(searchNotes(notes, 'milk').map((x) => x.id)).toEqual(['b', 'a']);
    expect(searchNotes(notes, 'MILK plumber').map((x) => x.id)).toEqual(['b']);
    expect(searchNotes(notes, '').map((x) => x.id)).toEqual(['b', 'c', 'a']);
  });

  it('writes dates in words', () => {
    expect(friendlyDate(now - 3600_000, now, 'en-US')).toMatch(/^Today, 2:00\sPM$/);
    expect(friendlyDate(now - 24 * 3600_000, now, 'en-US')).toMatch(/^Yesterday/);
    expect(friendlyDate(now - 3 * 24 * 3600_000, now, 'en-US')).toMatch(/^Friday/);
    expect(friendlyDate(new Date(2025, 2, 3).getTime(), now, 'en-US')).toBe('March 3, 2025');
  });

  it('exports all notes', () => {
    const out = exportText([n('a', 'One', 30), n('b', 'Two', 1)], now);
    expect(out.indexOf('Two')).toBeLessThan(out.indexOf('One'));
  });
});

describe('free plan limits', () => {
  const now = new Date(2026, 11, 21, 10).getTime();
  it('allows five new notes a day and resets tomorrow', () => {
    let u = undefined as ReturnType<typeof countNote> | undefined;
    for (let i = 0; i < FREE_NOTES_PER_DAY; i++) { expect(canStartNote(false, u, now)).toBe(true); u = countNote(u, now); }
    expect(freeLeft(u, now)).toBe(0);
    expect(canStartNote(false, u, now)).toBe(false);
    expect(canStartNote(true, u, now)).toBe(true);
    const tomorrow = now + 24 * 3600_000;
    expect(freeLeft(u, tomorrow)).toBe(FREE_NOTES_PER_DAY);
    expect(u!.day).toBe(dayKey(now));
  });

  it('limits talking time per note', () => {
    expect(maxSeconds(false)).toBe(120);
    expect(maxSeconds(true)).toBe(1800);
    expect(secondsLeftInNote(false, 100.6)).toBe(20);
    expect(secondsLeftInNote(false, 500)).toBe(0);
    expect(formatClock(75)).toBe('1:15');
  });
});

describe('plans', () => {
  it('orders yearly first and computes savings honestly', () => {
    const plans = orderPlans([...FALLBACK_PLANS].reverse());
    expect(plans.map((p) => p.kind)).toEqual(['annual', 'lifetime', 'monthly']);
    expect(yearlySaving(plans)).toBe(52); // 39.99 vs 83.88
    expect(perMonth(plans[0]!, 'en-US')).toBe('$3.33');
  });

  it('names the button and terms by plan', () => {
    const [annual, lifetime, monthly] = FALLBACK_PLANS as [Plan, Plan, Plan];
    expect(ctaLabel(annual)).toBe('Start my free week');
    expect(ctaLabel({ ...annual, trialDays: 0 })).toBe('Subscribe for $39.99 a year');
    expect(ctaLabel(lifetime)).toBe('Buy once for $79.99');
    expect(ctaLabel(monthly)).toBe('Subscribe for $6.99 a month');
    const now = new Date(2026, 11, 21).getTime();
    expect(termsLine(annual, now, 'en-US')).toBe('Free until December 28, then $39.99 a year. Cancel before then and you pay nothing.');
    expect(termsLine(monthly, now)).toMatch(/Renews until you cancel/);
    expect(termsLine(lifetime, now)).toMatch(/No subscription/);
  });
});

describe('language', () => {
  it('matches the phone language', () => {
    expect(pickDefaultLang(['en-GB'])).toBe('en-GB');
    expect(pickDefaultLang(['fr-CA', 'en-US'])).toBe('en-US');
    expect(pickDefaultLang(['de-AT'])).toBe('de-DE');
    expect(pickDefaultLang(['sw-KE'])).toBe('en-US');
  });
});
