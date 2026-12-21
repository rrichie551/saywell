/**
 * Turns the speech recognizer's events into note text.
 *
 * Both platforms send interim results that replace each other, and a final result for the
 * same stretch of speech. Android in continuous mode starts a fresh segment after each final
 * result; iOS keeps growing one transcript until it stops. Treating every result as "the
 * current segment" and committing it on isFinal handles both.
 */
export type Live = { committed: string; partial: string };

export const EMPTY_LIVE: Live = { committed: '', partial: '' };

export function onResult(live: Live, transcript: string, isFinal: boolean): Live {
  const t = transcript.trim();
  if (isFinal) return { committed: joinText(live.committed, t, false), partial: '' };
  return { committed: live.committed, partial: t };
}

/** Text spoken in this session so far, interim words included. */
export function liveText(live: Live): string {
  return joinText(live.committed, live.partial, false);
}

/** Commits whatever interim words are left when the recognizer ends without a final result. */
export function flush(live: Live): Live {
  return live.partial ? { committed: joinText(live.committed, live.partial, false), partial: '' } : live;
}

const SENTENCE_END = /[.!?]["')\]]?$/;

/** Joins two pieces of speech with sensible spacing and capitals. capStart: capitalize when there's nothing before. */
export function joinText(before: string, after: string, capStart = true): string {
  const a = before.replace(/[ \t]+$/, '');
  let b = applySpokenPunctuation(after.trim());
  if (!b) return a;
  if (!a) return capStart ? capitalize(b) : b;
  if (a.endsWith('\n')) return a + capitalize(b);
  if (/^[.,!?;:]/.test(b)) return a + b;
  if (SENTENCE_END.test(a)) b = capitalize(b);
  return `${a} ${b}`;
}

export function capitalize(s: string): string {
  const i = s.search(/\p{L}/u);
  if (i < 0) return s;
  return s.slice(0, i) + s.charAt(i).toUpperCase() + s.slice(i + 1);
}

// Spoken punctuation, for recognizers that don't add their own (most Android phones).
const SPOKEN: [RegExp, string][] = [
  [/\s*\bnew paragraph\b\s*/gi, '\n\n'],
  [/\s*\bnew line\b\s*/gi, '\n'],
  [/\s*\b(full stop|period)\b/gi, '.'],
  [/\s*\bquestion mark\b/gi, '?'],
  [/\s*\bexclamation (mark|point)\b/gi, '!'],
  [/\s*\bcomma\b/gi, ','],
];

export function applySpokenPunctuation(s: string): string {
  let out = s;
  for (const [re, rep] of SPOKEN) out = out.replace(re, rep);
  // Capital letter after a sentence end or a line break created above.
  out = out.replace(/([.!?]\s+|\n)(\p{Ll})/gu, (_m, p: string, c: string) => p + c.toUpperCase());
  // Space after punctuation that's directly followed by a word.
  out = out.replace(/([.,!?])(\p{L})/gu, '$1 $2');
  return out.replace(/[ \t]+\n/g, '\n');
}

export function wordCount(s: string): number {
  const m = s.trim().match(/\S+/g);
  return m ? m.length : 0;
}
