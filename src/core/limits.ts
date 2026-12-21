import { dayKey } from './notes';

/** Free plan: a few notes a day, each up to a couple of minutes. Reading, copying, sharing and every accessibility setting stay free. */
export const FREE_NOTES_PER_DAY = 5;
export const FREE_SECONDS = 120;
export const PRO_SECONDS = 30 * 60;
/** When to show a gentle "time almost up" line on the free plan. */
export const WARN_BEFORE_END = 15;

export type Usage = { day: string; started: number };

export function usageToday(u: Usage | undefined, now: number): Usage {
  const day = dayKey(now);
  return u && u.day === day ? u : { day, started: 0 };
}

export function freeLeft(u: Usage | undefined, now: number): number {
  return Math.max(0, FREE_NOTES_PER_DAY - usageToday(u, now).started);
}

/** Starting a new note counts; adding more talking to the same note doesn't. */
export function canStartNote(isPro: boolean, u: Usage | undefined, now: number): boolean {
  return isPro || freeLeft(u, now) > 0;
}

export function countNote(u: Usage | undefined, now: number): Usage {
  const t = usageToday(u, now);
  return { day: t.day, started: t.started + 1 };
}

export function maxSeconds(isPro: boolean): number {
  return isPro ? PRO_SECONDS : FREE_SECONDS;
}

export function formatClock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Talking time left in one note. Free notes hold up to two minutes of talking in total. */
export function secondsLeftInNote(isPro: boolean, talkSeconds: number | undefined): number {
  return Math.max(0, maxSeconds(isPro) - Math.floor(talkSeconds ?? 0));
}

export function greeting(now: number): string {
  const h = new Date(now).getHours();
  if (h < 5) return 'Hello there.';
  if (h < 12) return 'Good morning.';
  if (h < 17) return 'Good afternoon.';
  return 'Good evening.';
}
